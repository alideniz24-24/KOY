import { useState, useEffect } from 'react';

export default function PersonModal({ mode, person, anchorPerson, defaultGender, onSave, onClose }) {
  const [form, setForm] = useState({
    name: '',
    birth_year: '',
    death_year: '',
    gender: defaultGender || 'male',
    notes: ''
  });

  useEffect(() => {
    if (mode === 'edit' && person) {
      setForm({
        name: person.name || '',
        birth_year: person.birth_year || '',
        death_year: person.death_year || '',
        gender: person.gender || 'male',
        notes: person.notes || ''
      });
    }
  }, [mode, person]);

  const isParentMode = mode === 'add-parent';
  const isSpouseMode = mode === 'add-spouse';

  const titles = {
    'add-child': `"${anchorPerson?.name}" — Çocuk Ekle`,
    'add-parent': `"${anchorPerson?.name}" — Ebeveyn Ekle`,
    'add-spouse': `"${anchorPerson?.name}" — Eş Ekle`,
    'add-root': 'İlk Kişiyi Ekle',
    'edit': 'Kişiyi Düzenle',
  };

  function setParentType(type) {
    setForm(f => ({ ...f, gender: type === 'anne' ? 'female' : 'male' }));
  }

  const parentType = form.gender === 'female' ? 'anne' : 'baba';

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>{titles[mode] || 'Kişi Ekle'}</h2>

        {/* Ebeveyn modunda Anne/Baba seçimi */}
        {isParentMode && (
          <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
            <button
              type="button"
              onClick={() => setParentType('baba')}
              style={{
                flex: 1,
                padding: '12px',
                borderRadius: 8,
                border: `2px solid ${parentType === 'baba' ? '#3b82f6' : '#2d4060'}`,
                background: parentType === 'baba' ? '#1e3a5f' : '#0f1923',
                color: parentType === 'baba' ? '#7eb8f7' : '#5a7a99',
                cursor: 'pointer',
                fontSize: 15,
                fontWeight: 600,
                transition: 'all 0.15s',
              }}
            >
              ♂ Baba
            </button>
            <button
              type="button"
              onClick={() => setParentType('anne')}
              style={{
                flex: 1,
                padding: '12px',
                borderRadius: 8,
                border: `2px solid ${parentType === 'anne' ? '#a855f7' : '#2d4060'}`,
                background: parentType === 'anne' ? '#3a1a5f' : '#0f1923',
                color: parentType === 'anne' ? '#c084fc' : '#5a7a99',
                cursor: 'pointer',
                fontSize: 15,
                fontWeight: 600,
                transition: 'all 0.15s',
              }}
            >
              ♀ Anne
            </button>
          </div>
        )}

        <div className="form-group">
          <label>Ad Soyad *</label>
          <input
            autoFocus
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            placeholder={isParentMode ? (parentType === 'anne' ? 'Annenin adı...' : 'Babanın adı...') : 'Örn: Ahmet Yılmaz'}
            onKeyDown={e => e.key === 'Enter' && form.name && onSave(form)}
          />
        </div>

        {/* Ebeveyn modunda cinsiyet seçici gizli (zaten üstte seçildi) */}
        {!isParentMode && (
          <div className="form-group">
            <label>Cinsiyet</label>
            <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
              <option value="male">♂ Erkek</option>
              <option value="female">♀ Kadın</option>
            </select>
          </div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Doğum Yılı</label>
            <input
              type="number"
              value={form.birth_year}
              onChange={e => setForm({ ...form, birth_year: e.target.value })}
              placeholder="1950"
            />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label>Ölüm Yılı</label>
            <input
              type="number"
              value={form.death_year}
              onChange={e => setForm({ ...form, death_year: e.target.value })}
              placeholder="(boş bırak)"
            />
          </div>
        </div>
        <div className="form-group">
          <label>Not</label>
          <textarea
            value={form.notes}
            onChange={e => setForm({ ...form, notes: e.target.value })}
            placeholder="İsteğe bağlı not..."
          />
        </div>
        <div className="modal-buttons">
          <button className="btn btn-secondary" onClick={onClose}>İptal</button>
          <button className="btn btn-primary" onClick={() => form.name && onSave(form)} disabled={!form.name}>
            Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}
