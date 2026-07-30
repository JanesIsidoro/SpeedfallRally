import { colorForIndex } from '../constants.js';

export default function Leaderboard({ players, playerOrder }) {
  const ranked = [...(players || [])].sort((a, b) => b.score - a.score);
  const maxScore = Math.max(1, ...ranked.map((p) => p.score));
  const order = playerOrder && playerOrder.length ? playerOrder : ranked.map((p) => p.id);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ fontSize: 13, color: 'var(--text-dim)' }}>LEADERBOARD</div>
      {ranked.map((player, i) => {
        const idx = Math.max(0, order.indexOf(player.id));
        const color = player.color || colorForIndex(idx);
        const pct = Math.max(4, (player.score / maxScore) * 100);
        return (
          <div key={player.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 18, fontWeight: 700, color: 'var(--text-dim)' }}>{i + 1}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 3 }}>
                <span style={{ color, fontWeight: 600 }}>
                  {player.name} {player.crashed ? '💥' : ''}
                </span>
                <span>{player.score}</span>
              </div>
              <div style={{ height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 4 }}>
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: color,
                    borderRadius: 4,
                    transition: 'width 0.15s linear',
                  }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
