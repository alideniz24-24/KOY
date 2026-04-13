import { useState } from 'react';

export default function Sidebar({
  selectedPerson,
  referenceId,
  kinship,
  onSetReference,
  onAddChild,
  onAddParent,
  onAddSpouse,
  onEdit,
  onDelete,
  onShowRelatives,
  allPersons,
  onSearch,
}) {
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = searchTerm.length > 1
    ? allPersons.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    : [];

  return (
    <div style={{
      width: 280,
      background: '#111c2a',
      borderLeft: '1px solid #1e3048',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      {/* Başlık */}
      <div style={{
        padding: '16px 18px',
        borderBottom: '1px solid #1e3048',
        background: '#0d1620',
      }}>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#7eb8f7' }}>🌳 Soy Ağacı</div>
        <div style={{ fontSize: 11, color: '#5a7a99', marginTop: 2 }}>
          {allPersons.length} kişi kayıtlı
        </div>
      </div>

      {/* Arama */}
      <div style={{ padding: '12px 14px', borderBottom: '1px solid #1e3048' }}>
        <input
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          placeholder="Kişi ara..."
          style={{
            width: '100%',
            background: '#0f1923',
            border: '1px solid #2d4060',
            borderRadius: 8,
            padding: '8px 12px',
            color: '#e8e8e8',
            fontSize: 13,
            outline: 'none',
          }}
        />
        {filtered.length > 0 && (
          <div style={{
            background: '#1a2535',
            border: '1px solid #2d4060',
            borderRadius: 8,
            marginTop: 6,
            maxHeight: 180,
            overflow: 'auto',
          }}>
            {filtered.map(p => (
              <div
                key={p.id}
                onClick={() => { onSearch(p.id); setSearchTerm(''); }}
                style={{
                  padding: '8px 12px',
                  fontSize: 13,
                  cursor: 'pointer',
                  borderBottom: '1px solid #1e3048',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#243550'}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                <span>{p.gender === 'female' ? '♀' : '♂'}</span>
                <span>{p.name}</span>
                {p.birth_year && <span style={{ color: '#5a7a99', fontSize: 11 }}>{p.birth_year}</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Seçili kişi */}
      <div style={{ flex: 1, overflow: 'auto', padding: '14px' }}>
        {!selectedPerson ? (
          <div style={{ color: '#5a7a99', fontSize: 13, textAlign: 'center', marginTop: 20 }}>
            Ağaçtan bir kişiye tıkla
          </div>
        ) : (
          <div>
            {/* Kişi bilgisi */}
            <div style={{
              background: '#1a2535',
              border: '1px solid #2d4060',
              borderRadius: 10,
              padding: 14,
              marginBottom: 12,
            }}>
              <div style={{ fontSize: 20, textAlign: 'center', marginBottom: 6 }}>
                {selectedPerson.gender === 'female' ? '♀' : '♂'}
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#e8e8e8', textAlign: 'center' }}>
                {selectedPerson.name}
                {selectedPerson.death_year ? ' †' : ''}
              </div>
              {(selectedPerson.birth_year || selectedPerson.death_year) && (
                <div style={{ fontSize: 12, color: '#8a9bb0', textAlign: 'center', marginTop: 4 }}>
                  {selectedPerson.birth_year || '?'}
                  {selectedPerson.death_year ? ` – ${selectedPerson.death_year}` : ''}
                </div>
              )}
              {selectedPerson.notes && (
                <div style={{ fontSize: 12, color: '#6a8aaa', marginTop: 8, fontStyle: 'italic' }}>
                  {selectedPerson.notes}
                </div>
              )}
              {/* Akrabalık */}
              {kinship && referenceId && selectedPerson.id !== referenceId && (
                <div style={{
                  marginTop: 10,
                  padding: '8px 10px',
                  background: '#0f1923',
                  borderRadius: 6,
                  fontSize: 12,
                  color: '#fbbf24',
                  textAlign: 'center',
                  fontWeight: 500,
                }}>
                  {kinship}
                </div>
              )}
              {selectedPerson.id === referenceId && (
                <div style={{
                  marginTop: 10,
                  padding: '6px',
                  background: '#2d2000',
                  borderRadius: 6,
                  fontSize: 11,
                  color: '#fbbf24',
                  textAlign: 'center',
                }}>
                  Referans kişi
                </div>
              )}
            </div>

            {/* Aksiyon butonları */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              <button className="btn btn-secondary btn-sm" style={{ width: '100%', background: '#2d3a10', color: '#fbbf24', marginBottom: 7 }} onClick={onShowRelatives}>
                👨‍👩‍👧‍👦 Akrabalarını Göster
              </button>
              <button className="btn btn-success btn-sm" style={{ width: '100%' }} onClick={onAddChild}>
                ↓ Çocuk Ekle
              </button>
              <button className="btn btn-secondary btn-sm" style={{ width: '100%', background: '#1e3a5f' }} onClick={onAddParent}>
                ↑ Ebeveyn Ekle
              </button>
              <button className="btn btn-secondary btn-sm" style={{ width: '100%', background: '#3a1a5f' }} onClick={onAddSpouse}>
                ♥ Eş Ekle
              </button>
              <div style={{ borderTop: '1px solid #1e3048', paddingTop: 7, display: 'flex', gap: 6 }}>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1, background: '#2d2000', color: '#fbbf24' }}
                  onClick={onSetReference}
                >
                  ★ Referans Yap
                </button>
                <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={onEdit}>
                  ✎ Düzenle
                </button>
                <button className="btn btn-danger btn-sm" style={{ flex: 1 }} onClick={onDelete}>
                  ✕ Sil
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Yardım */}
      <div style={{
        padding: '10px 14px',
        borderTop: '1px solid #1e3048',
        fontSize: 11,
        color: '#3a5068',
        lineHeight: 1.6,
      }}>
        <div>★ Referans: Akrabalık hesaplama için seç</div>
        <div>Scroll: Zoom | Sürükle: Pan</div>
      </div>
    </div>
  );
}
