import { useState, useEffect } from 'react';
import { getAllRelatives } from '../api';

export default function RelativesModal({ person, onHighlight, onClose }) {
  const [relatives, setRelatives] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllRelatives(person.id).then(data => {
      setRelatives(data);
      setLoading(false);
    });
  }, [person.id]);

  const groups = [
    { label: '1. Derece', items: relatives.filter(r => r.pathNodes.length === 2) },
    { label: '2. Derece', items: relatives.filter(r => r.pathNodes.length === 3) },
    { label: '3. Derece', items: relatives.filter(r => r.pathNodes.length === 4) },
    { label: 'Uzak Akraba', items: relatives.filter(r => r.pathNodes.length >= 5) },
  ].filter(g => g.items.length > 0);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 520, width: '95%' }} onClick={e => e.stopPropagation()}>
        <h2>👨‍👩‍👧‍👦 {person.name} — Akrabalar</h2>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 30, color: '#5a7a99' }}>Hesaplanıyor...</div>
        ) : (
          <>
            <div style={{ fontSize: 12, color: '#5a7a99', marginBottom: 14 }}>
              Toplam {relatives.length} akraba bulundu
            </div>
            <div style={{ maxHeight: 450, overflow: 'auto' }}>
              {groups.map(group => (
                <div key={group.label} style={{ marginBottom: 16 }}>
                  <div style={{
                    fontSize: 11, fontWeight: 700, color: '#f59e0b',
                    textTransform: 'uppercase', letterSpacing: 1,
                    marginBottom: 6, paddingBottom: 4,
                    borderBottom: '1px solid #2d4060'
                  }}>
                    {group.label} ({group.items.length} kişi)
                  </div>
                  {group.items.map(r => (
                    <div
                      key={r.person.id}
                      onClick={() => onHighlight(r)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '8px 10px', borderRadius: 7, cursor: 'pointer',
                        borderBottom: '1px solid #1e3048', transition: 'background 0.1s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = '#243550'}
                      onMouseLeave={e => e.currentTarget.style.background = ''}
                    >
                      <span style={{ fontSize: 16 }}>{r.person.gender === 'female' ? '♀' : '♂'}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#e8e8e8' }}>{r.person.name}</div>
                        {r.person.birth_year && <div style={{ fontSize: 11, color: '#5a7a99' }}>{r.person.birth_year}</div>}
                      </div>
                      <div style={{ fontSize: 12, color: '#fbbf24', fontWeight: 500, textAlign: 'right' }}>
                        {r.kinship}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </>
        )}
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Kapat</button>
        </div>
      </div>
    </div>
  );
}
