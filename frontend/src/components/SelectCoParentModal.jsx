import { useState, useMemo } from 'react';

export default function SelectCoParentModal({ person, spouses, allPersons, onConfirm, onClose }) {
  // spouses: bu kişinin eşlerinin id listesi
  // onConfirm(coParentId | null) → null = tek ebeveyn olarak ekle
  const [showManual, setShowManual] = useState(spouses.length === 0);
  const [search, setSearch] = useState('');

  const spousePersons = spouses.map(id => allPersons.find(p => p.id === id)).filter(Boolean);

  const filtered = useMemo(() => {
    return allPersons
      .filter(p => p.id !== person.id && !spouses.includes(p.id))
      .filter(p => search.length < 1 || p.name.toLowerCase().includes(search.toLowerCase()))
      .slice(0, 50);
  }, [search, allPersons, person.id, spouses]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>↓ Çocuk Ekle — Diğer Ebeveyn?</h2>
        <p style={{ fontSize: 13, color: '#8a9bb0', marginBottom: 16 }}>
          Bu çocuğun ikinci ebeveyni kim olacak?
        </p>

        {/* Otomatik tespit edilen eşler */}
        {spousePersons.length > 0 && !showManual && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: '#5a7a99', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Kayıtlı Eş{spousePersons.length > 1 ? 'ler' : ''}
            </div>
            {spousePersons.map(sp => (
              <div
                key={sp.id}
                onClick={() => onConfirm(sp.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '12px 14px', borderRadius: 8, cursor: 'pointer',
                  background: '#1a2535', border: '2px solid #2d4060',
                  marginBottom: 8, transition: 'all 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#a855f7'; e.currentTarget.style.background = '#2a1a4f'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#2d4060'; e.currentTarget.style.background = '#1a2535'; }}
              >
                <span style={{ fontSize: 20 }}>{sp.gender === 'female' ? '♀' : '♂'}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: '#e8e8e8' }}>{sp.name}</div>
                  {sp.birth_year && <div style={{ fontSize: 11, color: '#5a7a99' }}>{sp.birth_year}</div>}
                </div>
                <span style={{ fontSize: 12, color: '#a855f7', fontWeight: 600 }}>Seç →</span>
              </div>
            ))}
            <button
              className="btn btn-secondary btn-sm"
              style={{ width: '100%', marginTop: 4 }}
              onClick={() => setShowManual(true)}
            >
              Başka biri seç...
            </button>
          </div>
        )}

        {/* Manuel seçim */}
        {showManual && (
          <>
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
              maxHeight: 180, overflow: 'auto',
              background: '#0f1923', border: '1px solid #2d4060',
              borderRadius: 8, marginBottom: 14,
            }}>
              {filtered.length === 0 ? (
                <div style={{ padding: 14, color: '#5a7a99', fontSize: 13, textAlign: 'center' }}>
                  Kişi bulunamadı
                </div>
              ) : (
                filtered.map(p => (
                  <div
                    key={p.id}
                    onClick={() => onConfirm(p.id)}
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
            {spousePersons.length > 0 && (
              <button
                className="btn btn-secondary btn-sm"
                style={{ width: '100%', marginBottom: 10 }}
                onClick={() => setShowManual(false)}
              >
                ← Kayıtlı eşlere dön
              </button>
            )}
          </>
        )}

        <div className="modal-buttons">
          <button className="btn btn-secondary" onClick={onClose}>İptal</button>
          <button
            className="btn btn-secondary"
            style={{ background: '#1e3a5f' }}
            onClick={() => onConfirm(null)}
          >
            Tek ebeveyn olarak ekle
          </button>
        </div>
      </div>
    </div>
  );
}
