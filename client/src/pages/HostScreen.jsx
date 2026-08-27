import { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { getSocket } from '../socket.js';
import TrackCanvas from '../components/TrackCanvas.jsx';
import SpeedGauge from '../components/SpeedGauge.jsx';
import Leaderboard from '../components/Leaderboard.jsx';
import { colorForIndex, MATCH_DURATION_SEC } from '../constants.js';

// Present only when this tab was opened by gamepoolhub's party-vote handoff
// (window.open(gameUrl + '?hubOrigin=...')). Used to report the created
// room's join URL back to the hub so voters can be auto-redirected without
// scanning a new QR code. Absent on a normal, direct visit.
const hubOrigin = new URLSearchParams(window.location.search).get('hubOrigin');

export default function HostScreen() {
  const [roomCode, setRoomCode] = useState(null);
  const [phase, setPhase] = useState('connecting'); // connecting | lobby | active | ended
  const [players, setPlayers] = useState([]);
  const [gameState, setGameState] = useState(null);
  const [results, setResults] = useState(null);
  const [crashFlash, setCrashFlash] = useState(false);
  const playerOrderRef = useRef([]);

  useEffect(() => {
    const socket = getSocket();

    function requestRoom() {
      socket.emit('host_create_room', {}, (res) => {
        if (res?.ok) {
          setRoomCode(res.roomCode);
          setPhase('lobby');
          if (hubOrigin) {
            window.opener?.postMessage(
              {
                type: 'GAMEPOOLHUB_ROOM_CREATED',
                roomCode: res.roomCode,
                joinUrl: `${window.location.origin}/controller?room=${res.roomCode}`,
              },
              hubOrigin
            );
          }
        }
      });
    }

    if (socket.connected) requestRoom();
    socket.on('connect', requestRoom);

    socket.on('player_joined', ({ players: list }) => {
      setPlayers(list);
      for (const p of list) {
        if (!playerOrderRef.current.includes(p.id)) playerOrderRef.current.push(p.id);
      }
    });

    socket.on('game_started', () => setPhase('active'));

    socket.on('update_game_state', (state) => {
      setGameState(state);
    });

    socket.on('player_crashed', () => {
      setCrashFlash(true);
      setTimeout(() => setCrashFlash(false), 250);
    });

    socket.on('game_over', (finalResults) => {
      setResults(finalResults);
      setPhase('ended');
    });

    return () => {
      socket.off('connect', requestRoom);
      socket.off('player_joined');
      socket.off('game_started');
      socket.off('update_game_state');
      socket.off('player_crashed');
      socket.off('game_over');
    };
  }, []);

  function startGame() {
    getSocket().emit('start_game', {}, (res) => {
      if (!res?.ok) alert(res?.error || 'Could not start game');
    });
  }

  function playAgain() {
    playerOrderRef.current = [];
    setResults(null);
    setGameState(null);
    setPhase('lobby');
  }

  const joinUrl = roomCode
    ? `${window.location.origin}/controller?room=${roomCode}`
    : '';

  return (
    <div style={{ minHeight: '100vh', padding: 24, display: 'flex', flexDirection: 'column' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: 1 }}>
          🏁 SPEEDFALL <span style={{ color: 'var(--accent)' }}>RALLY</span>
        </h1>
        {phase === 'active' && gameState && (
          <div style={{ fontSize: 22, fontWeight: 700 }}>
            {Math.max(0, gameState.timeRemaining)}s
          </div>
        )}
      </header>

      {phase === 'connecting' && <Centered>Connecting to server…</Centered>}

      {phase === 'lobby' && (
        <LobbyView roomCode={roomCode} joinUrl={joinUrl} players={players} onStart={startGame} />
      )}

      {phase === 'active' && (
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20 }}>
          <div
            style={{
              position: 'relative',
              background: '#0e1220',
              borderRadius: 12,
              boxShadow: crashFlash ? '0 0 0 6px rgba(255,61,90,0.6) inset' : 'none',
              transition: 'box-shadow 0.1s',
            }}
          >
            <TrackCanvas gameState={gameState} playerOrder={playerOrderRef.current} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <div style={{ background: 'var(--bg-panel)', padding: 16, borderRadius: 12 }}>
              <SpeedGauge speedLevel={gameState?.speedLevel || 1} />
            </div>
            <div style={{ background: 'var(--bg-panel)', padding: 16, borderRadius: 12, flex: 1, overflowY: 'auto' }}>
              <Leaderboard players={gameState?.players || []} playerOrder={playerOrderRef.current} />
            </div>
          </div>
        </div>
      )}

      {phase === 'ended' && results && (
        <GameOverView results={results} playerOrder={playerOrderRef.current} onPlayAgain={playAgain} />
      )}
    </div>
  );
}

function Centered({ children }) {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)', fontSize: 20 }}>
      {children}
    </div>
  );
}

function LobbyView({ roomCode, joinUrl, players, onStart }) {
  return (
    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32, alignItems: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 15, color: 'var(--text-dim)', marginBottom: 8 }}>ROOM CODE</div>
        <div style={{ fontSize: 72, fontWeight: 800, letterSpacing: 8, color: 'var(--accent2)' }}>
          {roomCode || '----'}
        </div>
        <div style={{ marginTop: 24, background: '#fff', padding: 16, borderRadius: 16, display: 'inline-block' }}>
          {joinUrl && <QRCodeCanvas value={joinUrl} size={220} />}
        </div>
        <div style={{ marginTop: 16, color: 'var(--text-dim)', fontSize: 14 }}>
          Scan to join, or open the controller and enter the code.
        </div>
      </div>

      <div style={{ background: 'var(--bg-panel)', borderRadius: 16, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 18 }}>Players ({players.length})</h2>
          <button
            onClick={onStart}
            disabled={players.length === 0}
            style={{
              padding: '10px 22px',
              fontSize: 16,
              fontWeight: 700,
              borderRadius: 10,
              border: 'none',
              background: players.length === 0 ? '#3a3f55' : 'var(--accent)',
              color: '#fff',
              cursor: players.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            Start Race
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 400, overflowY: 'auto' }}>
          {players.length === 0 && <div style={{ color: 'var(--text-dim)' }}>Waiting for racers to join…</div>}
          {players.map((p, i) => (
            <div
              key={p.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 14px',
                background: 'rgba(255,255,255,0.05)',
                borderRadius: 10,
              }}
            >
              <span style={{ width: 12, height: 12, borderRadius: '50%', background: p.color || colorForIndex(i) }} />
              <span style={{ fontWeight: 600 }}>{p.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function GameOverView({ results, playerOrder, onPlayAgain }) {
  const podium = results.leaderboard.slice(0, 3);
  const rest = results.leaderboard.slice(3);
  const medalColor = ['var(--gold)', 'var(--silver)', 'var(--bronze)'];

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 32 }}>
      <h2 style={{ fontSize: 36, margin: 0 }}>
        🏆 {results.winner ? `${results.winner.name} Wins!` : 'Race Complete'}
      </h2>

      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-end' }}>
        {podium.map((p, i) => {
          const idx = playerOrder.indexOf(p.id);
          return (
            <div key={p.id} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 15, color: p.color || colorForIndex(idx < 0 ? i : idx), fontWeight: 700, marginBottom: 6 }}>
                {p.name}
              </div>
              <div
                style={{
                  width: 130,
                  height: 90 + (2 - i) * 40,
                  background: 'var(--bg-panel)',
                  border: `3px solid ${medalColor[i]}`,
                  borderRadius: '10px 10px 0 0',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 4,
                }}
              >
                <div style={{ fontSize: 28 }}>{['🥇', '🥈', '🥉'][i]}</div>
                <div style={{ fontWeight: 700 }}>{p.score}</div>
              </div>
            </div>
          );
        })}
      </div>

      {rest.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, color: 'var(--text-dim)' }}>
          {rest.map((p, i) => (
            <div key={p.id}>
              {i + 4}. {p.name} — {p.score}
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 24 }}>
        {results.awards.mostCrashes && (
          <AwardCard emoji="💥" title="Most Crashes" name={results.awards.mostCrashes.name} detail={`${results.awards.mostCrashes.crashes} crashes`} />
        )}
        {results.awards.shieldMaster && (
          <AwardCard emoji="🛡️" title="Shield Master" name={results.awards.shieldMaster.name} detail={`${(results.awards.shieldMaster.shieldTimeMs / 1000).toFixed(1)}s shielded`} />
        )}
      </div>

      <button
        onClick={onPlayAgain}
        style={{
          padding: '12px 28px',
          fontSize: 16,
          fontWeight: 700,
          borderRadius: 10,
          border: 'none',
          background: 'var(--accent2)',
          color: '#031018',
          cursor: 'pointer',
        }}
      >
        Play Again
      </button>
    </div>
  );
}

function AwardCard({ emoji, title, name, detail }) {
  return (
    <div style={{ background: 'var(--bg-panel)', padding: '16px 24px', borderRadius: 12, textAlign: 'center', minWidth: 160 }}>
      <div style={{ fontSize: 28 }}>{emoji}</div>
      <div style={{ fontSize: 13, color: 'var(--text-dim)', marginTop: 4 }}>{title}</div>
      <div style={{ fontWeight: 700, marginTop: 2 }}>{name}</div>
      <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>{detail}</div>
    </div>
  );
}
