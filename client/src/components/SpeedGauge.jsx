export default function SpeedGauge({ speedLevel, maxLevel = 10 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--text-dim)' }}>
        <span>SPEED</span>
        <span>Lv. {speedLevel}</span>
      </div>
      <div style={{ display: 'flex', gap: 4 }}>
        {Array.from({ length: maxLevel }, (_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: 14,
              borderRadius: 3,
              background: i < speedLevel
                ? `hsl(${8 + (i / maxLevel) * 40}, 90%, 55%)`
                : 'rgba(255,255,255,0.08)',
              transition: 'background 0.2s',
            }}
          />
        ))}
      </div>
    </div>
  );
}
