import { Room, generateUniqueRoomCode } from './room.js';

const rooms = new Map(); // code -> Room

export function createRoom(hostSocketId) {
  const code = generateUniqueRoomCode(new Set(rooms.keys()));
  const room = new Room(code, hostSocketId);
  rooms.set(code, room);
  return room;
}

export function getRoom(code) {
  return rooms.get((code || '').toUpperCase());
}

export function deleteRoom(code) {
  const room = rooms.get(code);
  if (room) {
    room.stopLoop();
    rooms.delete(code);
  }
}

export function allRooms() {
  return rooms;
}
