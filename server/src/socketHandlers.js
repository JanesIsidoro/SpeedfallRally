import { createRoom, getRoom, deleteRoom } from './registry.js';
import { TICK_MS } from './constants.js';

const HOST_GRACE_MS = 20000;
const hostDisconnectTimers = new Map(); // roomCode -> timeout

function startGameLoop(io, room) {
  room.stopLoop();
  room.loop = setInterval(() => {
    const result = room.tick();
    if (!result) return;

    io.to(room.code).emit('update_game_state', room.serializeState());

    if (result.crashedPlayerIds?.length) {
      for (const playerId of result.crashedPlayerIds) {
        io.to(room.code).emit('player_crashed', { playerId });
      }
    }

    if (result.ended) {
      const results = room.computeResults();
      io.to(room.code).emit('game_over', results);
    }
  }, TICK_MS);
}

export function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    socket.on('host_create_room', (_payload, ack) => {
      const room = createRoom(socket.id);
      socket.join(room.code);
      socket.data.role = 'host';
      socket.data.roomCode = room.code;
      const existingTimer = hostDisconnectTimers.get(room.code);
      if (existingTimer) clearTimeout(existingTimer);
      ack?.({ ok: true, roomCode: room.code });
    });

    socket.on('join_room', ({ roomCode, playerName, carModel, color } = {}, ack) => {
      const room = getRoom(roomCode);
      if (!room) {
        ack?.({ ok: false, error: 'Room not found' });
        return;
      }
      if (room.state === 'active') {
        ack?.({ ok: false, error: 'Game already in progress' });
        return;
      }
      const player = room.addPlayer(socket.id, playerName, { carModel, color });
      socket.join(room.code);
      socket.data.role = 'player';
      socket.data.roomCode = room.code;
      socket.data.playerId = player.id;

      ack?.({ ok: true, playerId: player.id, roomCode: room.code });
      io.to(room.code).emit('player_joined', {
        players: room.playerList.map((p) => ({ id: p.id, name: p.name, carModel: p.carModel, color: p.color })),
      });
    });

    socket.on('start_game', (_payload, ack) => {
      const roomCode = socket.data.roomCode;
      const room = getRoom(roomCode);
      if (!room || socket.data.role !== 'host') {
        ack?.({ ok: false, error: 'Not authorized' });
        return;
      }
      if (room.playerList.length === 0) {
        ack?.({ ok: false, error: 'Need at least one player' });
        return;
      }
      room.start();
      startGameLoop(io, room);
      io.to(room.code).emit('game_started', { roomCode: room.code });
      ack?.({ ok: true });
    });

    socket.on('player_input', (payload = {}) => {
      const room = getRoom(socket.data.roomCode);
      if (!room || socket.data.role !== 'player') return;
      room.handleInput(socket.data.playerId, payload);
    });

    socket.on('disconnect', () => {
      const room = getRoom(socket.data.roomCode);
      if (!room) return;

      if (socket.data.role === 'player') {
        room.removePlayerBySocket(socket.id);
        io.to(room.code).emit('player_joined', {
          players: room.playerList
            .filter((p) => p.connected)
            .map((p) => ({ id: p.id, name: p.name, carModel: p.carModel, color: p.color })),
        });
      }

      if (socket.data.role === 'host') {
        const timer = setTimeout(() => {
          deleteRoom(room.code);
          hostDisconnectTimers.delete(room.code);
        }, HOST_GRACE_MS);
        hostDisconnectTimers.set(room.code, timer);
        io.to(room.code).emit('host_disconnected');
      }
    });
  });
}
