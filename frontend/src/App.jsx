import { useState, useEffect, useCallback, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import PersonNode from './components/PersonNode';
import PersonModal from './components/PersonModal';
import LinkSpouseModal from './components/LinkSpouseModal';
import LinkParentModal from './components/LinkParentModal';
import SelectCoParentModal from './components/SelectCoParentModal';
import Sidebar from './components/Sidebar';
import RelativesModal from './components/RelativesModal';
import * as api from './api';

const NODE_W = 190;
const NODE_H = 90;
const H_GAP = 80;
const V_GAP = 130;

const nodeTypes = { person: PersonNode };

// Özel soy ağacı layout algoritması
function layoutGraph(persons, relationships) {
  if (persons.length === 0) return {};

  const parentEdges = relationships.filter(r => r.type === 'parent');
  const spouseEdges  = relationships.filter(r => r.type === 'spouse');

  // --- İlişki haritaları ---
  const childrenOf = {}, parentsOf = {}, spousesOf = {};
  persons.forEach(p => { childrenOf[p.id] = []; parentsOf[p.id] = []; spousesOf[p.id] = []; });
  parentEdges.forEach(r => {
    childrenOf[r.person1_id]?.push(r.person2_id);
    parentsOf[r.person2_id]?.push(r.person1_id);
  });
  spouseEdges.forEach(r => {
    spousesOf[r.person1_id]?.push(r.person2_id);
    spousesOf[r.person2_id]?.push(r.person1_id);
  });

  // --- Kuşak ata (BFS) ---
  const gen = {};
  persons.forEach(p => { if (parentsOf[p.id].length === 0) gen[p.id] = 0; });
  let changed = true;
  while (changed) {
    changed = false;
    parentEdges.forEach(r => {
      if (gen[r.person1_id] !== undefined && gen[r.person2_id] === undefined) {
        gen[r.person2_id] = gen[r.person1_id] + 1;
        changed = true;
      }
    });
  }
  // Eşleri aynı kuşağa çek; atanmamışları 0. kuşağa at
  spouseEdges.forEach(r => {
    const g1 = gen[r.person1_id] ?? 0, g2 = gen[r.person2_id] ?? 0;
    const m = Math.min(g1, g2);
    gen[r.person1_id] = m; gen[r.person2_id] = m;
  });
  persons.forEach(p => { if (gen[p.id] === undefined) gen[p.id] = 0; });

  // --- Kuşağa göre grupla ---
  const maxGen = Math.max(...Object.values(gen));
  const byGen = {};
  for (let g = 0; g <= maxGen; g++) byGen[g] = [];
  persons.forEach(p => byGen[gen[p.id]].push(p.id));

  const pos = {};
  const avgParentX = id =>
    parentsOf[id].length
      ? parentsOf[id].reduce((s, pid) => s + (pos[pid]?.x ?? 0), 0) / parentsOf[id].length
      : null;

  const personById = id => persons.find(p => p.id === id);

  for (let g = 0; g <= maxGen; g++) {
    // Önceki kuşakta ebeveyni olan = "aile çocuğu"; olmayanlar = "dışarıdan gelen eş"
    const hasParentAbove = id => parentsOf[id].some(pid => (gen[pid] ?? 999) < g);

    // --- Kardeş kümelerini oluştur ---
    // Aynı ebeveyn(ler)e sahip kişiler aynı kümededir
    const clusterMap = new Map(); // "ebeveynKey" -> [id, ...]
    byGen[g].forEach(id => {
      if (!hasParentAbove(id)) return;
      const key = parentsOf[id].filter(pid => (gen[pid] ?? 999) < g).sort().join(',');
      if (!clusterMap.has(key)) clusterMap.set(key, []);
      clusterMap.get(key).push(id);
    });

    // Dışarıdan gelen eşler (bu kuşakta ebeveyni olmayan)
    const outsiders = new Set(byGen[g].filter(id => !hasParentAbove(id)));

    // Kümeleri ebeveyn X'ine göre sırala
    const clusters = [...clusterMap.values()].sort((a, b) => {
      const ax = avgParentX(a[0]) ?? 0;
      const bx = avgParentX(b[0]) ?? 0;
      return ax - bx;
    });

    // Her küme içinde: eşi olan kardeşler sona git, eş yanına yapış
    const ordered = [];
    const usedOutsiders = new Set();

    for (const cluster of clusters) {
      // Doğum yılına göre sırala
      cluster.sort((a, b) => (personById(a)?.birth_year || 9999) - (personById(b)?.birth_year || 9999));

      // Eşi olan kardeşleri sona taşı (eş dışarıdan geliyorsa)
      const withOutsideSpouse = cluster.filter(id =>
        spousesOf[id].some(s => outsiders.has(s) && !usedOutsiders.has(s))
      );
      const withoutOutsideSpouse = cluster.filter(id => !withOutsideSpouse.includes(id));

      // Eşi olmayanlar önce, eşi olanlar sonda
      const reordered = [...withoutOutsideSpouse, ...withOutsideSpouse];

      for (const id of reordered) {
        ordered.push(id);
        // Bu kişinin dışarıdan gelen eşi var mı?
        const sp = spousesOf[id].find(s => outsiders.has(s) && !usedOutsiders.has(s));
        if (sp) {
          usedOutsiders.add(sp);
          const person = personById(id);
          const spPerson = personById(sp);
          // Erkek solda, kadın sağda
          if (person?.gender === 'female' && spPerson?.gender === 'male') {
            // Eşi (erkek) soluna ekle: son eklenen id'yi kaldır, önce eş koy
            ordered.pop();
            ordered.push(sp, id);
          } else {
            ordered.push(sp);
          }
        }
      }
    }

    // Hiç kümeye giremeyen outsider'lar (tamamen bağımsız kişiler)
    for (const id of outsiders) {
      if (!usedOutsiders.has(id)) ordered.push(id);
    }

    // --- X konumlarını ata ---
    const totalW = ordered.length * NODE_W + (ordered.length - 1) * H_GAP;
    const startX = -totalW / 2;
    ordered.forEach((id, i) => {
      pos[id] = { x: startX + i * (NODE_W + H_GAP), y: g * (NODE_H + V_GAP) };
    });
  }

  // --- Son geçiş: sadece tek çocuk varsa ebeveyn çiftinin ortasına hizala ---
  for (let g = 1; g <= maxGen; g++) {
    // Kardeş kümelerini bul
    const siblingGroups = new Map();
    byGen[g].forEach(id => {
      const ps = parentsOf[id].filter(pid => (gen[pid] ?? 999) < g);
      if (ps.length === 0) return;
      const key = [...ps].sort().join(',');
      if (!siblingGroups.has(key)) siblingGroups.set(key, []);
      siblingGroups.get(key).push(id);
    });

    // Sadece o ailenin TEK çocuğu varsa ortala
    siblingGroups.forEach((siblings, key) => {
      if (siblings.length !== 1) return; // Birden fazla kardeşse dokunma
      const id = siblings[0];
      const ps = parentsOf[id].filter(pid => (gen[pid] ?? 999) < g);
      if (ps.length < 2) return;
      const avgX = ps.reduce((s, pid) => s + (pos[pid]?.x ?? 0), 0) / ps.length;
      pos[id].x = avgX - NODE_W / 2 + (NODE_W - NODE_W) / 2; // ebeveyn ortasına
    });
  }

  return pos;
}

export default function App() {
  const [persons, setPersons] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [referenceId, setReferenceId] = useState(null);
  const [kinship, setKinship] = useState(null);
  const [kinshipPath, setKinshipPath] = useState({ nodes: [], edges: [] }); // vurgulanan yol
  const [modal, setModal] = useState(null); // { mode, anchorPerson }
  const [spouseModal, setSpouseModal] = useState(null);     // { person }
  const [parentModal, setParentModal] = useState(null);     // { person }
  const [coParentModal, setCoParentModal] = useState(null); // { person, spouses[] }
  const [relativesModal, setRelativesModal] = useState(null); // { person }
  const reactFlowRef = useRef(null);

  const selectedPerson = persons.find(p => p.id === selectedId) || null;

  async function load(pathData) {
    const [ps, rs] = await Promise.all([api.getPersons(), api.getRelationships()]);
    setPersons(ps);
    setRelationships(rs);
    buildGraph(ps, rs, selectedId, referenceId, pathData);
  }

  function buildGraph(ps, rs, selId, refId, pathData = { nodes: [], edges: [] }) {
    if (ps.length === 0) {
      setNodes([]);
      setEdges([]);
      return;
    }

    const positions = layoutGraph(ps, rs);
    const pathNodeSet = new Set(pathData.nodes.map(Number));
    // pathEdges: [{from, to}] — her iki yönü de kontrol et
    const isPathEdge = (a, b) =>
      pathData.edges.some(e =>
        (Number(e.from) === Number(a) && Number(e.to) === Number(b)) ||
        (Number(e.from) === Number(b) && Number(e.to) === Number(a))
      );

    const newNodes = ps.map(p => ({
      id: String(p.id),
      type: 'person',
      position: positions[p.id] || { x: Math.random() * 400, y: Math.random() * 300 },
      data: {
        person: p,
        selected: p.id === selId,
        referenceId: refId,
        onSelect: handleSelect,
        inPath: pathNodeSet.has(p.id),
      },
    }));

    const parentEdges = rs
      .filter(r => r.type === 'parent')
      .map(r => {
        const highlighted = isPathEdge(r.person1_id, r.person2_id);
        return {
          id: `e-${r.id}`,
          source: String(r.person1_id),
          target: String(r.person2_id),
          style: {
            stroke: highlighted ? '#f59e0b' : '#3b82f6',
            strokeWidth: highlighted ? 3 : 2,
          },
          markerEnd: { type: MarkerType.ArrowClosed, color: highlighted ? '#f59e0b' : '#3b82f6' },
          animated: highlighted,
        };
      });

    const spouseEdges = rs
      .filter(r => r.type === 'spouse')
      .map(r => {
        const highlighted = isPathEdge(r.person1_id, r.person2_id);
        return {
          id: `e-${r.id}`,
          source: String(r.person1_id),
          target: String(r.person2_id),
          style: {
            stroke: highlighted ? '#f59e0b' : '#a855f7',
            strokeWidth: highlighted ? 3 : 2,
            strokeDasharray: '6 3',
          },
          label: '♥',
          labelStyle: { fill: highlighted ? '#f59e0b' : '#a855f7', fontSize: 14 },
          type: 'straight',
          animated: highlighted,
        };
      });

    setNodes(newNodes);
    setEdges([...parentEdges, ...spouseEdges]);
  }

  async function handleSelect(id) {
    setSelectedId(id);
    if (referenceId && referenceId !== id) {
      const result = await api.getKinship(referenceId, id);
      setKinship(result.kinship);
      const newPath = { nodes: result.pathNodes || [], edges: result.pathEdges || [] };
      setKinshipPath(newPath);
      // Yolu vurgula — graph'ı path bilgisiyle yeniden çiz
      const [ps, rs] = await Promise.all([api.getPersons(), api.getRelationships()]);
      buildGraph(ps, rs, id, referenceId, newPath);
    } else {
      setKinship(null);
      setKinshipPath({ nodes: [], edges: [] });
      setNodes(prev => prev.map(n => ({
        ...n,
        data: { ...n.data, selected: n.data.person.id === id, referenceId, inPath: false }
      })));
      setEdges(prev => prev.map(e => ({
        ...e,
        animated: false,
        style: { ...e.style, stroke: e.id.includes('spouse') ? '#a855f7' : '#3b82f6', strokeWidth: 2 },
      })));
    }
  }

  useEffect(() => {
    load();
  }, []);

  // Graph'ı referans değişince yeniden çiz
  useEffect(() => {
    setNodes(prev => prev.map(n => ({
      ...n,
      data: { ...n.data, referenceId, selected: n.data.person.id === selectedId }
    })));
  }, [referenceId, selectedId]);

  async function handleModalSave(formData) {
    const { mode, anchorPerson } = modal;
    setModal(null);

    if (mode === 'edit') {
      await api.updatePerson(anchorPerson.id, formData);
      await load();
      return;
    }

    const newPerson = await api.createPerson(formData);

    if (mode === 'add-root') {
      // Kök kişi
    } else if (mode === 'add-child') {
      await api.createRelationship(anchorPerson.id, newPerson.id, 'parent');
      // İkinci ebeveyn varsa onu da bağla
      if (modal.coParentId) {
        await api.createRelationship(modal.coParentId, newPerson.id, 'parent');
      }
    } else if (mode === 'add-parent') {
      await api.createRelationship(newPerson.id, anchorPerson.id, 'parent');
    } else if (mode === 'add-spouse') {
      await api.createRelationship(anchorPerson.id, newPerson.id, 'spouse');
    }

    await load();
    setSelectedId(newPerson.id);
  }

  async function handleDelete() {
    if (!selectedPerson) return;
    if (!confirm(`"${selectedPerson.name}" silinsin mi?`)) return;
    await api.deletePerson(selectedPerson.id);
    setSelectedId(null);
    setKinship(null);
    if (referenceId === selectedPerson.id) setReferenceId(null);
    await load();
  }

  const backendDown = persons.length === 0 && !modal;

  return (
    <div style={{ display: 'flex', height: '100vh', flexDirection: 'column' }}>
      {/* Üst bar */}
      <div style={{
        height: 48,
        background: '#0d1620',
        borderBottom: '1px solid #1e3048',
        display: 'flex',
        alignItems: 'center',
        padding: '0 18px',
        gap: 12,
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 18, fontWeight: 700, color: '#7eb8f7' }}>🌳 Soy Ağacı</span>
        <span style={{ color: '#3a5068', fontSize: 13 }}>|</span>
        <span style={{ color: '#5a7a99', fontSize: 13 }}>
          {persons.length} kişi
          {referenceId && ` · Referans: ${persons.find(p => p.id === referenceId)?.name}`}
        </span>
        <div style={{ flex: 1 }} />
        <button
          className="btn btn-primary btn-sm"
          onClick={() => setModal({ mode: persons.length === 0 ? 'add-root' : 'add-root', anchorPerson: null })}
        >
          + Yeni Kişi
        </button>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Ağaç */}
        <div style={{ flex: 1, position: 'relative' }}>
          {persons.length === 0 ? (
            <div style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              color: '#3a5068', gap: 16,
            }}>
              <div style={{ fontSize: 48 }}>🌱</div>
              <div style={{ fontSize: 18, fontWeight: 600, color: '#5a7a99' }}>Soy ağacı boş</div>
              <div style={{ fontSize: 14, color: '#3a5068' }}>İlk kişiyi ekleyerek başla</div>
              <button
                className="btn btn-primary"
                onClick={() => setModal({ mode: 'add-root', anchorPerson: null })}
              >
                + İlk Kişiyi Ekle
              </button>
            </div>
          ) : (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={nodeTypes}
              fitView
              minZoom={0.05}
              maxZoom={2}
              style={{ background: '#0f1923' }}
            >
              <Background color="#1e3048" gap={20} />
              <Controls style={{ background: '#1a2535', border: '1px solid #2d4060' }} />
              <MiniMap
                style={{ background: '#0d1620', border: '1px solid #1e3048' }}
                nodeColor={n => n.data?.person?.gender === 'female' ? '#a855f7' : '#3b82f6'}
              />
            </ReactFlow>
          )}
        </div>

        {/* Sidebar */}
        <Sidebar
          selectedPerson={selectedPerson}
          referenceId={referenceId}
          kinship={kinship}
          allPersons={persons}
          onSetReference={() => {
            setReferenceId(selectedId);
            setKinship(null);
          }}
          onAddChild={() => {
            if (!selectedPerson) return;
            // Bu kişinin eşlerini bul
            const spouseIds = relationships
              .filter(r => r.type === 'spouse' &&
                (r.person1_id === selectedPerson.id || r.person2_id === selectedPerson.id))
              .map(r => r.person1_id === selectedPerson.id ? r.person2_id : r.person1_id);
            setCoParentModal({ person: selectedPerson, spouses: spouseIds });
          }}
          onAddParent={() => selectedPerson && setParentModal({ person: selectedPerson })}
          onAddSpouse={() => selectedPerson && setSpouseModal({ person: selectedPerson })}
          onEdit={() => selectedPerson && setModal({ mode: 'edit', anchorPerson: selectedPerson })}
          onDelete={handleDelete}
          onShowRelatives={() => selectedPerson && setRelativesModal({ person: selectedPerson })}
          onSearch={(id) => {
            setSelectedId(id);
            handleSelect(id);
            // Zoom to node
            setNodes(prev => {
              const node = prev.find(n => n.id === String(id));
              return prev;
            });
          }}
        />
      </div>

      {/* Kişi ekleme/düzenleme modali */}
      {modal && (
        <PersonModal
          mode={modal.mode}
          person={modal.mode === 'edit' ? modal.anchorPerson : null}
          anchorPerson={modal.anchorPerson}
          defaultGender={modal.defaultGender}
          onSave={handleModalSave}
          onClose={() => setModal(null)}
        />
      )}

      {/* İkinci ebeveyn seçimi */}
      {coParentModal && (
        <SelectCoParentModal
          person={coParentModal.person}
          spouses={coParentModal.spouses}
          allPersons={persons}
          onConfirm={(coParentId) => {
            const anchor = coParentModal.person;
            setCoParentModal(null);
            setModal({ mode: 'add-child', anchorPerson: anchor, coParentId });
          }}
          onClose={() => setCoParentModal(null)}
        />
      )}

      {/* Ebeveyn bağlama modali */}
      {parentModal && (
        <LinkParentModal
          person={parentModal.person}
          allPersons={persons}
          onLink={async (existingId, parentType) => {
            // Var olan kişiyi ebeveyn olarak bağla
            // Cinsiyeti de güncelle (anne/baba seçimine göre)
            const existingPerson = persons.find(p => p.id === existingId);
            if (existingPerson) {
              const correctGender = parentType === 'anne' ? 'female' : 'male';
              if (existingPerson.gender !== correctGender) {
                await api.updatePerson(existingId, { ...existingPerson, gender: correctGender });
              }
            }
            await api.createRelationship(existingId, parentModal.person.id, 'parent');
            setParentModal(null);
            await load();
          }}
          onCreateNew={(parentType) => {
            const anchor = parentModal.person;
            setParentModal(null);
            setModal({
              mode: 'add-parent',
              anchorPerson: anchor,
              defaultGender: parentType === 'anne' ? 'female' : 'male',
            });
          }}
          onClose={() => setParentModal(null)}
        />
      )}

      {/* Eş bağlama modali */}
      {spouseModal && (
        <LinkSpouseModal
          person={spouseModal.person}
          allPersons={persons}
          onLink={async (existingId) => {
            await api.createRelationship(spouseModal.person.id, existingId, 'spouse');
            setSpouseModal(null);
            await load();
          }}
          onCreateNew={() => {
            const anchor = spouseModal.person;
            setSpouseModal(null);
            setModal({ mode: 'add-spouse', anchorPerson: anchor });
          }}
          onClose={() => setSpouseModal(null)}
        />
      )}

      {/* Tüm akrabalar modali */}
      {relativesModal && (
        <RelativesModal
          person={relativesModal.person}
          onHighlight={(relative) => {
            // Close modal, set kinship path highlighting
            setRelativesModal(null);
            setKinship(relative.kinship);
            setKinshipPath({ nodes: relative.pathNodes, edges: relative.pathEdges });
            setSelectedId(relative.person.id);
            // Rebuild graph with path
            buildGraph(persons, relationships, relative.person.id, relativesModal.person.id,
              { nodes: relative.pathNodes, edges: relative.pathEdges });
            setReferenceId(relativesModal.person.id);
          }}
          onClose={() => setRelativesModal(null)}
        />
      )}
    </div>
  );
}
