import { useEffect, useRef, useState } from 'react';
import { getSocket } from '../socket.js';
import CarTrackCanvas from '../components/CarTrackCanvas.jsx';
import CarPreview from '../components/CarPreview.jsx';
import { PLAYER_COLORS } from '../constants.js';
import { CAR_MODELS, CAR_MODEL_IDS } from '../three/carModels.js';

function vibrate(pattern) {
  if (navigator.vibrate) navigator.vibrate(pattern);
}

export default function Controller() {
  const params = new URLSearchParams(window.location.search);
  const [roomCode, setRoomCode] = useState((params.get('room') || '').toUpperCase());
  const [name, setName] = useState('');
  const [carModel, setCarModel] = useState(CAR_MODEL_IDS[0]);
  const [color, setColor] = useState(PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)]);
  const [phase, setPhase] = useState('join'); // join | waiting | active | crashed | ended
  const [error, setError] = useState('');
  const [me, setMe] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [finalResults, setFinalResults] = useState(null);
  const playerIdRef = useRef(null);
  const lastSpeedLevelRef = useRef(1);
  const pressIntervalRef = useRef(null);

  useEffect(() => {
    const socket = getSocket();

    socket.on('game_started', () => setPhase('active'));

    socket.on('update_game_state', (state) => {
      setGameState(state);
      const mine = state.players.find((p) => p.id === playerIdRef.current);
      if (mine) {
        setMe(mine);
        setPhase((prev) => (prev === 'active' || prev === 'crashed' ? (mine.crashed ? 'crashed' : 'active') : prev));
      }
      if (state.speedLevel > lastSpeedLevelRef.current) {
        vibrate(60);
      }
      lastSpeedLevelRef.current = state.speedLevel;
    });

    socket.on('player_crashed', ({ playerId }) => {
      if (playerId === playerIdRef.current) vibrate(200);
    });

    socket.on('game_over', (results) => {
      setFinalResults(results);
      setPhase('ended');
    });

    return () => {
      socket.off('game_started');
      socket.off('update_game_state');
      socket.off('player_crashed');
      socket.off('game_over');
    };
  }, []);

  function join(e) {
    e.preventDefault();
    setError('');
    if (!roomCode || roomCode.length !== 4) {
      setError('Enter the 4-character room code.');
      return;
    }
    if (!name.trim()) {
      setError('Enter your name.');
      return;
    }
    getSocket().emit('join_room', { roomCode: roomCode.toUpperCase(), playerName: name.trim(), carModel, color }, (res) => {
      if (!res?.ok) {
        setError(res?.error || 'Could not join room.');
        return;
      }
      playerIdRef.current = res.playerId;
      setPhase('waiting');
    });
  }

  function sendDirection(direction) {
    getSocket().emit('player_input', { direction });
  }

  function startPress(direction) {
    sendDirection(direction);
    clearInterval(pressIntervalRef.current);
    pressIntervalRef.current = setInterval(() => sendDirection(direction), 200);
  }

  function endPress() {
    clearInterval(pressIntervalRef.current);
    pressIntervalRef.current = null;
  }

  function useBoost() {
    getSocket().emit('player_input', { action: 'use_item' });
    vibrate(30);
  }

  function useJump() {
    getSocket().emit('player_input', { action: 'jump' });
    vibrate(20);
  }

  if (phase === 'join') {
    return (
      <Screen>
        <form onSubmit={join} style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', maxWidth: 320 }}>
          <h1 style={{ textAlign: 'center', margin: '0 0 8px' }}>🏁 Speedfall Rally</h1>
          <label style={labelStyle}>
            Room Code
            <input
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 4))}
              placeholder="XK9L"
              style={inputStyle}
              maxLength={4}
              autoCapitalize="characters"
            />
          </label>
          <label style={labelStyle}>
            Your Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 16))}
              placeholder="Alex"
              style={inputStyle}
              maxLength={16}
            />
          </label>

          <CarPreview model={carModel} color={color} />

          <div style={labelStyle}>
            Car Model
            <div style={{ display: 'flex', gap: 8 }}>
              {CAR_MODEL_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCarModel(id)}
                  style={{
                    flex: 1,
                    padding: '8px 4px',
                    fontSize: 12,
                    fontWeight: 700,
                    borderRadius: 8,
                    border: carModel === id ? '2px solid var(--accent2)' : '2px solid transparent',
                    background: 'var(--bg-panel)',
                    color: carModel === id ? 'var(--accent2)' : 'var(--text)',
                    cursor: 'pointer',
                  }}
                >
                  {CAR_MODELS[id].label}
                </button>
              ))}
            </div>
          </div>

          <div style={labelStyle}>
            Car Color
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Choose color ${c}`}
                  onClick={() => setColor(c)}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    background: c,
                    border: color === c ? '3px solid #fff' : '3px solid transparent',
                    boxShadow: color === c ? '0 0 0 2px ' + c : 'none',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          </div>

          {error && <div style={{ color: 'var(--accent)', fontSize: 14 }}>{error}</div>}
          <button type="submit" style={primaryButtonStyle}>Join Race</button>
        </form>
      </Screen>
    );
  }

  if (phase === 'waiting') {
    return (
      <Screen>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>You're in, {name}! 🎉</div>
          <div style={{ color: 'var(--text-dim)' }}>Waiting for the host to start the race…</div>
        </div>
      </Screen>
    );
  }

  if (phase === 'active' || phase === 'crashed') {
    const crashed = phase === 'crashed';
    return (
      <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', padding: 16, gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}>
          <span>Score: <strong>{me?.score ?? 0}</strong></span>
          <span>Speed Lv. {gameState?.speedLevel ?? 1}</span>
        </div>

        <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
          <CarTrackCanvas gameState={gameState} me={me} />
          {crashed && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent)',
                fontWeight: 700,
                fontSize: 20,
                textShadow: '0 2px 8px rgba(0,0,0,0.8)',
              }}
            >
              💥 SPINNING OUT…
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={useBoost}
            disabled={crashed || !(me?.boostReadyInMs === 0)}
            style={{
              ...primaryButtonStyle,
              flex: 1,
              background: me?.boostActive ? '#ffffff' : 'var(--accent2)',
              color: '#031018',
              opacity: crashed || !(me?.boostReadyInMs === 0) ? 0.4 : 1,
            }}
          >
            {me?.boostActive ? '⚡ BOOSTING' : me?.boostReadyInMs > 0 ? `⚡ Boost (${Math.ceil(me.boostReadyInMs / 1000)}s)` : '⚡ BOOST'}
          </button>

          <button
            onClick={useJump}
            disabled={crashed || !(me?.jumpReadyInMs === 0)}
            style={{
              ...primaryButtonStyle,
              flex: 1,
              background: me?.jumping ? '#ffffff' : 'var(--gold)',
              color: '#031018',
              opacity: crashed || !(me?.jumpReadyInMs === 0) ? 0.4 : 1,
            }}
          >
            {me?.jumping ? '⤴ JUMPING' : me?.jumpReadyInMs > 0 ? `⤴ Jump (${Math.ceil(me.jumpReadyInMs / 1000)}s)` : '⤴ JUMP'}
          </button>
        </div>

        <div style={{ height: 140, flexShrink: 0, display: 'flex', gap: 16 }}>
          <TouchButton label="◀" disabled={crashed} onDown={() => startPress(-1)} onUp={endPress} />
          <TouchButton label="▶" disabled={crashed} onDown={() => startPress(1)} onUp={endPress} />
        </div>
      </div>
    );
  }

  if (phase === 'ended') {
    const mine = finalResults?.leaderboard.find((p) => p.id === playerIdRef.current);
    const rank = finalResults?.leaderboard.findIndex((p) => p.id === playerIdRef.current) + 1;
    return (
      <Screen>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 26, marginBottom: 12 }}>🏁 Race Over!</div>
          <div style={{ fontSize: 18 }}>You finished #{rank || '-'} with {mine?.score ?? 0} points</div>
          <div style={{ color: 'var(--text-dim)', marginTop: 12 }}>Check the host screen for the podium.</div>
        </div>
      </Screen>
    );
  }

  return null;
}

function Screen({ children }) {
  return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      {children}
    </div>
  );
}

function TouchButton({ label, onDown, onUp, disabled }) {
  return (
    <button
      disabled={disabled}
      onPointerDown={(e) => { e.preventDefault(); onDown(); }}
      onPointerUp={onUp}
      onPointerLeave={onUp}
      onPointerCancel={onUp}
      style={{
        flex: 1,
        fontSize: 48,
        borderRadius: 16,
        border: 'none',
        background: disabled ? '#2a2f45' : 'var(--bg-panel)',
        color: disabled ? 'var(--text-dim)' : 'var(--text)',
        touchAction: 'none',
        userSelect: 'none',
      }}
    >
      {label}
    </button>
  );
}

const labelStyle = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, color: 'var(--text-dim)' };
const inputStyle = {
  padding: '12px 14px',
  fontSize: 20,
  borderRadius: 10,
  border: '1px solid rgba(255,255,255,0.15)',
  background: 'var(--bg-panel)',
  color: 'var(--text)',
  textAlign: 'center',
  letterSpacing: 2,
};
const primaryButtonStyle = {
  padding: '14px 22px',
  fontSize: 18,
  fontWeight: 700,
  borderRadius: 12,
  border: 'none',
  background: 'var(--accent)',
  color: '#fff',
  cursor: 'pointer',
};
