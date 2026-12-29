import { getDeckSummary } from '../data/cardsData.js';
import {
  createGame,
  destroyGame,
  handlePlayerLeaveGame,
  handlePlayerConnectionChange,
} from '../game/gameEngine.js';

// เก็บ State ของห้องทั้งหมดไว้ใน RAM ด้วย Map
export const rooms = new Map();

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 4;
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;
const STALE_ROOM_TTL_MS = 30 * 60 * 1000; // ล้างห้องร้างที่ไม่มีใครเชื่อมต่อเกิน 30 นาที

function generateRoomCode() {
  let code = '';
  do {
    code = '';
    for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
      const idx = Math.floor(Math.random() * ROOM_CODE_CHARS.length);
      code += ROOM_CODE_CHARS[idx];
    }
  } while (rooms.has(code));
  return code;
}

function sanitizeName(rawName) {
  return String(rawName || '').trim().slice(0, 20);
}

function sanitizeRoomCode(rawCode) {
  return String(rawCode || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}

function findNextAvailableSeat(players) {
  const takenSeats = new Set(players.map((p) => p.seatIndex));
  for (let seat = 0; seat < MAX_PLAYERS; seat += 1) {
    if (!takenSeats.has(seat)) {
      return seat;
    }
  }
  return -1;
}

function buildPublicGameSummary(room) {
  if (!room.game) return null;
  const g = room.game;
  const currentPlayer = g.players[g.turnIndex] || null;
  return {
    startedAt: g.startedAt,
    phase: g.phase,
    turnNumber: g.turnNumber,
    currentTurnPlayerId: currentPlayer?.playerId || null,
    currentTurnPlayerName: currentPlayer?.name || null,
    actionsLeft: g.actionsLeft,
    drawPileCount: g.drawPile.length,
    discardPileCount: g.discardPile.length,
    deckStats: getDeckSummary(),
    winner: g.winner,
  };
}

export function serializeRoom(room) {
  if (!room) return null;
  const sortedPlayers = [...room.players].sort((a, b) => a.seatIndex - b.seatIndex);
  const connectedCount = sortedPlayers.filter((p) => p.connected).length;

  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    minPlayers: room.minPlayers,
    maxPlayers: room.maxPlayers,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    connectedCount,
    players: sortedPlayers.map((p) => ({
      playerId: p.playerId,
      name: p.name,
      seatIndex: p.seatIndex,
      seatNumber: p.seatIndex + 1,
      connected: p.connected,
      isHost: p.playerId === room.hostId,
      joinedAt: p.joinedAt,
    })),
    gameSummary: buildPublicGameSummary(room),
  };
}

/**
 * หากผู้เล่นคนนี้เคยค้างอยู่ในห้องอื่นและกดสร้าง/เข้าห้องใหม่ ให้ถอนชื่อออกจากห้องเก่าอย่างปลอดภัย
 */
export function removePlayerFromOtherRooms(playerId, exceptRoomCode = null) {
  const affectedRooms = [];

  for (const [code, room] of rooms.entries()) {
    if (code === exceptRoomCode) continue;
    const idx = room.players.findIndex((p) => p.playerId === playerId);
    if (idx !== -1) {
      room.players.splice(idx, 1);
      room.updatedAt = Date.now();

      if (room.players.length === 0) {
        destroyGame(room.game);
        rooms.delete(code);
      } else {
        if (room.game) {
          handlePlayerLeaveGame(room.game, playerId);
        }
        if (room.hostId === playerId) {
          const nextHost = room.players.find((p) => p.connected) || room.players[0];
          room.hostId = nextHost.playerId;
        }
        affectedRooms.push(room);
      }
    }
  }

  return affectedRooms;
}

export function createRoom({ playerId, playerName, socketId }) {
  const cleanName = sanitizeName(playerName);
  if (!playerId) {
    return { ok: false, code: 'INVALID_PLAYER', message: 'ไม่พบรหัสผู้เล่น (playerId)' };
  }
  if (!cleanName) {
    return { ok: false, code: 'INVALID_NAME', message: 'กรุณากรอกชื่อเล่นก่อนสร้างห้อง' };
  }

  const affectedOldRooms = removePlayerFromOtherRooms(playerId);
  const code = generateRoomCode();
  const now = Date.now();

  const room = {
    code,
    hostId: playerId,
    status: 'WAITING',
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    createdAt: now,
    updatedAt: now,
    players: [
      {
        playerId,
        name: cleanName,
        seatIndex: 0,
        socketId,
        connected: true,
        joinedAt: now,
        disconnectedAt: null,
      },
    ],
    game: null,
  };

  rooms.set(code, room);
  return { ok: true, room, affectedOldRooms };
}

export function joinRoom({ roomCode, playerId, playerName, socketId }) {
  const code = sanitizeRoomCode(roomCode);
  const cleanName = sanitizeName(playerName);

  if (!playerId) {
    return { ok: false, code: 'INVALID_PLAYER', message: 'ไม่พบรหัสผู้เล่น (playerId)' };
  }
  if (code.length !== ROOM_CODE_LENGTH) {
    return { ok: false, code: 'INVALID_ROOM_CODE', message: 'กรุณากรอกรหัสห้อง 4 ตัวอักษรให้ครบถ้วน' };
  }

  const room = rooms.get(code);
  if (!room) {
    return { ok: false, code: 'ROOM_NOT_FOUND', message: `ไม่พบห้องรหัส "${code}" กรุณาตรวจสอบรหัสอีกครั้ง` };
  }

  // กรณีผู้เล่นเดิมในห้องนี้กดเข้าซ้ำหรือ Reconnect กลับมาที่นั่งเดิม
  const existingPlayer = room.players.find((p) => p.playerId === playerId);
  if (existingPlayer) {
    existingPlayer.socketId = socketId;
    existingPlayer.connected = true;
    existingPlayer.disconnectedAt = null;
    if (cleanName && room.status === 'WAITING') {
      existingPlayer.name = cleanName;
    }
    if (room.game) {
      handlePlayerConnectionChange(room.game, playerId, true);
    }
    room.updatedAt = Date.now();
    return { ok: true, room, reconnected: true, affectedOldRooms: [] };
  }

  if (!cleanName) {
    return { ok: false, code: 'INVALID_NAME', message: 'กรุณากรอกชื่อเล่นก่อนเข้าห้อง' };
  }

  if (room.status !== 'WAITING') {
    return { ok: false, code: 'GAME_ALREADY_STARTED', message: 'ห้องนี้เริ่มเกมไปแล้ว ไม่สามารถเข้าร่วมเพิ่มได้' };
  }

  if (room.players.length >= MAX_PLAYERS) {
    return { ok: false, code: 'ROOM_FULL', message: `ห้อง "${code}" เต็มแล้ว (สูงสุด ${MAX_PLAYERS} คน)` };
  }

  const seatIndex = findNextAvailableSeat(room.players);
  if (seatIndex === -1) {
    return { ok: false, code: 'ROOM_FULL', message: `ห้อง "${code}" เต็มแล้ว` };
  }

  const affectedOldRooms = removePlayerFromOtherRooms(playerId, code);
  const now = Date.now();

  room.players.push({
    playerId,
    name: cleanName,
    seatIndex,
    socketId,
    connected: true,
    joinedAt: now,
    disconnectedAt: null,
  });
  room.players.sort((a, b) => a.seatIndex - b.seatIndex);
  room.updatedAt = now;

  return { ok: true, room, reconnected: false, affectedOldRooms };
}

export function reconnectPlayer({ roomCode, playerId, socketId }) {
  const code = sanitizeRoomCode(roomCode);
  if (!code || !playerId) {
    return { ok: false, code: 'INVALID_SESSION', message: 'ข้อมูลการเชื่อมต่อเดิมไม่ครบถ้วน' };
  }

  const room = rooms.get(code);
  if (!room) {
    return { ok: false, code: 'ROOM_NOT_FOUND', message: 'ห้องเดิมถูกปิดหรือหมดอายุไปแล้ว' };
  }

  const existingPlayer = room.players.find((p) => p.playerId === playerId);
  if (!existingPlayer) {
    return { ok: false, code: 'PLAYER_NOT_IN_ROOM', message: 'ไม่พบที่นั่งเดิมของคุณในห้องนี้' };
  }

  existingPlayer.socketId = socketId;
  existingPlayer.connected = true;
  existingPlayer.disconnectedAt = null;
  if (room.game) {
    handlePlayerConnectionChange(room.game, playerId, true);
  }
  room.updatedAt = Date.now();

  return {
    ok: true,
    room,
    seatIndex: existingPlayer.seatIndex,
    playerName: existingPlayer.name,
  };
}

export function leaveRoom({ roomCode, playerId }) {
  const code = sanitizeRoomCode(roomCode);
  const room = rooms.get(code);
  if (!room) {
    return { ok: true, roomDeleted: true, room: null };
  }

  const idx = room.players.findIndex((p) => p.playerId === playerId);
  if (idx === -1) {
    return { ok: true, roomDeleted: false, room };
  }

  const [leavingPlayer] = room.players.splice(idx, 1);
  room.updatedAt = Date.now();

  if (room.players.length === 0) {
    destroyGame(room.game);
    rooms.delete(code);
    return { ok: true, roomDeleted: true, room: null, leavingPlayer };
  }

  if (room.game) {
    handlePlayerLeaveGame(room.game, playerId);
  }

  let newHost = null;
  if (room.hostId === playerId) {
    const sorted = [...room.players].sort((a, b) => a.seatIndex - b.seatIndex);
    newHost = sorted.find((p) => p.connected) || sorted[0];
    room.hostId = newHost.playerId;
  }

  return { ok: true, roomDeleted: false, room, leavingPlayer, newHost };
}

export function handleSocketDisconnect(socketId) {
  const updatedRooms = [];

  for (const room of rooms.values()) {
    const player = room.players.find((p) => p.socketId === socketId);
    if (player) {
      player.connected = false;
      player.socketId = null;
      player.disconnectedAt = Date.now();
      room.updatedAt = Date.now();

      // หาก Host หลุดการเชื่อมต่อ ให้โอนสิทธิ์ Host ไปให้ผู้เล่นที่ยังออนไลน์คนถัดไปอัตโนมัติ
      let newHost = null;
      if (room.hostId === player.playerId) {
        const sorted = [...room.players].sort((a, b) => a.seatIndex - b.seatIndex);
        const nextOnlineHost = sorted.find(
          (p) => p.connected && p.playerId !== player.playerId
        );
        if (nextOnlineHost) {
          room.hostId = nextOnlineHost.playerId;
          newHost = nextOnlineHost;
        }
      }

      // ซิงค์สถานะออฟไลน์เข้า Game Engine เพื่อไม่ให้ช่วง SIDE_EFFECT_WINDOW ค้างรอคนหลุดกดผ่าน
      if (room.game) {
        handlePlayerConnectionChange(room.game, player.playerId, false);
      }

      updatedRooms.push({ room, player, newHost });
    }
  }

  return updatedRooms;
}

export function startGame({ roomCode, playerId, onAutoStateChange, gameOptions = {} }) {
  const code = sanitizeRoomCode(roomCode);
  const room = rooms.get(code);

  if (!room) {
    return { ok: false, code: 'ROOM_NOT_FOUND', message: 'ไม่พบห้องนี้ในระบบ' };
  }
  if (room.hostId !== playerId) {
    return { ok: false, code: 'NOT_HOST', message: 'เฉพาะหัวหน้าห้อง (Host) เท่านั้นที่กดเริ่มเกมได้' };
  }
  if (room.players.length < MIN_PLAYERS) {
    return { ok: false, code: 'NOT_ENOUGH_PLAYERS', message: `ต้องมีผู้เล่นอย่างน้อย ${MIN_PLAYERS} คนจึงจะเริ่มเกมได้` };
  }

  destroyGame(room.game);

  room.game = createGame(room.players, {
    ...gameOptions,
    onAutoStateChange: () => {
      room.updatedAt = Date.now();
      if (typeof onAutoStateChange === 'function') {
        onAutoStateChange(room);
      }
    },
  });

  room.status = 'PLAYING';
  room.updatedAt = Date.now();

  return { ok: true, room };
}

export function returnToLobby({ roomCode, playerId }) {
  const code = sanitizeRoomCode(roomCode);
  const room = rooms.get(code);

  if (!room) {
    return { ok: false, code: 'ROOM_NOT_FOUND', message: 'ไม่พบห้องนี้ในระบบ' };
  }
  if (room.hostId !== playerId) {
    return { ok: false, code: 'NOT_HOST', message: 'เฉพาะหัวหน้าห้องเท่านั้นที่พากลับหน้า Lobby ได้' };
  }

  destroyGame(room.game);
  room.game = null;
  room.status = 'WAITING';
  room.updatedAt = Date.now();
  return { ok: true, room };
}

export function cleanupStaleRooms() {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const someoneConnected = room.players.some((p) => p.connected);
    if (!someoneConnected && now - room.updatedAt > STALE_ROOM_TTL_MS) {
      destroyGame(room.game);
      rooms.delete(code);
    }
  }
}
