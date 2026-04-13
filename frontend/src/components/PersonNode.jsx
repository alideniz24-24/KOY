import { Handle, Position } from '@xyflow/react';

export default function PersonNode({ data }) {
  const { person, selected, referenceId, onSelect, inPath } = data;
  const isSelected = selected;
  const isReference = person.id === referenceId;
  const isDead = person.death_year;

  const maleColor   = isDead ? '#374151' : inPath ? '#1c3a20' : '#1e3a5f';
  const femaleColor = isDead ? '#3d2a3a' : inPath ? '#3a2a10' : '#4a1a4a';
  const bg = person.gender === 'female' ? femaleColor : maleColor;

  const border = isReference
    ? '#fbbf24'
    : isSelected
    ? '#60a5fa'
    : inPath
    ? '#f59e0b'
    : person.gender === 'female' ? '#a855f7' : '#3b82f6';

  const shadow = isReference || isSelected
    ? `0 0 14px ${border}88`
    : inPath
    ? `0 0 12px #f59e0b66`
    : '0 2px 8px rgba(0,0,0,0.4)';

  return (
    <div
      onClick={() => onSelect(person.id)}
      style={{
        background: bg,
        border: `2px solid ${border}`,
        borderRadius: 10,
        padding: '10px 14px',
        width: 190,
        cursor: 'pointer',
        boxShadow: shadow,
        transition: 'all 0.15s',
        position: 'relative',
        textAlign: 'center',
      }}
    >
      <Handle type="target" position={Position.Top} style={{ background: '#555', width: 8, height: 8 }} />

      <div style={{ fontSize: 18, marginBottom: 2 }}>
        {person.gender === 'female' ? '♀' : '♂'}
      </div>
      <div style={{
        fontSize: 12,
        fontWeight: 600,
        color: isReference ? '#fbbf24' : inPath ? '#fcd34d' : '#e8e8e8',
        lineHeight: 1.3,
        wordBreak: 'break-word',
        overflowWrap: 'anywhere',
        whiteSpace: 'normal',
        width: '100%',
      }}>
        {person.name}
        {isDead ? ' †' : ''}
      </div>
      {(person.birth_year || person.death_year) && (
        <div style={{ fontSize: 10, color: '#8a9bb0', marginTop: 3 }}>
          {person.birth_year || '?'}{person.death_year ? ` – ${person.death_year}` : ''}
        </div>
      )}
      {isReference && (
        <div style={{ fontSize: 9, color: '#fbbf24', marginTop: 2, fontWeight: 600 }}>
          REFERANS
        </div>
      )}
      {inPath && !isReference && (
        <div style={{ fontSize: 9, color: '#f59e0b', marginTop: 2, fontWeight: 600 }}>
          ── YOL ──
        </div>
      )}

      <Handle type="source" position={Position.Bottom} style={{ background: '#555', width: 8, height: 8 }} />
    </div>
  );
}
