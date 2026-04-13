import { useState, useMemo } from 'react';

export default function LinkParentModal({ person, allPersons, onLink, onCreateNew, onClose }) {
  const [search, setSearch] = useState('');
  const [parentType, setParentType] = useState('baba'); // 'anne' | 'baba'

  const filtered = useMemo(() => {
    return allPersons
      .filter(p => p.id !== person.id)
      .filter(p => search.length < 1 || p.name.toLowerCase().includes(search.toLowerCase()))
      .slice(0, 50);
  }, [search, allPersons, person.id]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>↑ Ebeveyn Bağla — {person.name}</h2>
        <p style={{ fontSize: 13, color: '#8a9bb0', marginBottom: 14 }}>
          Mevcut kişilerden seç veya yeni kişi oluştur.
        </p>

        {/* Anne / Baba seçimi */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button
            type="button"
            onClick={() => setParentType('baba')}
            style={{
              flex: 1, padding: '10px', borderRadius: 8,
              border: `2px solid ${parentType === 'baba' ? '#3b82f6' : '#2d4060'}`,
              background: parentType === 'baba' ? '#1e3a5f' : '#0f1923',
              color: parentType === 'baba' ? '#7eb8f7' : '#5a7a99',
              cursor: 'pointer', fontSize: 14, fontWeight: 600, transition: 'all 0.15s',
            }}
          >
            ♂ Baba
          </button>
          <button
            type="button"
            onClick={() => setParentType('anne')}
            style={{
              flex: 1, padding: '10px', borderRadius: 8,
              border: `2px solid ${parentType === 'anne' ? '#a855f7' : '#2d4060'}`,
              background: parentType === 'anne' ? '#3a1a5f' : '#0f1923',
              color: parentType === 'anne' ? '#c084fc' : '#5a7a99',
              cursor: 'pointer', fontSize: 14, fontWeight: 600, transition: 'all 0.15s',
            }}
          >
            ♀ Anne
          </button>
        </div>

        <div className="form-group">
          <label>Kişi Ara</label>
          <input
            autoFocus
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="İsim ile ara..."
          />
        </div>

        <div style={{
          maxHeight: 200,
          overflow: 'auto',
          background: '#0f1923',
          border: '1px solid #2d4060',
          borderRadius: 8,
          marginBottom: 14,
        }}>
          {filtered.length === 0 ? (
            <div style={{ padding: 16, color: '#5a7a99', fontSize: 13, textAlign: 'center' }}>
              Kişi bulunamadı
            </div>
          ) : (
            filtered.map(p => (
              <div
                key={p.id}
                onClick={() => onLink(p.id, parentType)}
                style={{
                  padding: '10px 14px', cursor: 'pointer',
                  borderBottom: '1px solid #1e3048',
                  display: 'flex', alignItems: 'center', gap: 10, fontSize: 14,
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#1a2535'}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                <span style={{ fontSize: 16 }}>{p.gender === 'female' ? '♀' : '♂'}</span>
                <span style={{ flex: 1, color: '#e8e8e8' }}>{p.name}</span>
                {p.birth_year && <span style={{ fontSize: 11, color: '#5a7a99' }}>{p.birth_year}</span>}
              </div>
            ))
          )}
        </div>

        <div className="modal-buttons">
          <button className="btn btn-secondary" onClick={onClose}>İptal</button>
          <button className="btn btn-primary" onClick={() => onCreateNew(parentType)}>
            + Yeni {parentType === 'anne' ? 'Anne' : 'Baba'} Oluştur
          </button>
        </div>
      </div>
    </div>
  );
}
