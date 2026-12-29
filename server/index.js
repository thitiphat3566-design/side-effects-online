import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { CARDS_DATA, DISORDERS_META, CARD_TYPES, getDeckSummary } from './data/cardsData.js';
import {
  rooms,
  serializeRoom,
  createRoom,
  joinRoom,
  reconnectPlayer,
  leaveRoom,
  handleSocketDisconnect,
  startGame,
  returnToLobby,
  cleanupStaleRooms,
} from './rooms/roomManager.js';
import {
  drawCard,
  discardAndDraw,
  playDrug,
  playTherapy,
  playEpisode,
  playRelapse,
  playMisdiagnosis,
  endTurn,
  discardExcessCards,
  slapSideEffect,
  passSideEffect,
  getPlayerView,
} from './game/gameEngine.js';

const PORT = Number(process.env.PORT) || 3001;
const REACTION_COOLDOWN_MS = 2500;
const VALID_REACTION_IDS = new Set([
  'rx_med',
  'rx_laugh',
  'rx_beg',
  'rx_quack',
  'rx_rip',
  'rx_need',
  'rx_threat',
  'rx_flex',
]);

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json());

// REST Endpoints สำหรับตรวจสอบสถานะเซิร์ฟเวอร์ (ยิง Ping กันเซิร์ฟเวอร์หลับ) และข้อมูลการ์ดทั้ง 88 ใบ
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    ok: true,
    service: 'side-effects-server',
    activeRooms: rooms.size,
    deck: getDeckSummary(),
    timestamp: Date.now(),
  });
});

app.get('/api/cards', (_req, res) => {
  res.json({
    ok: true,
    summary: getDeckSummary(),
    types: CARD_TYPES,
    disordersMeta: DISORDERS_META,
    cards: CARDS_DATA,
  });
});

// เสิร์ฟไฟล์ Static ของฝั่ง Client (/client/dist) สำหรับโหมด Production / Render Single Web Service
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../client/dist');
const clientIndexHtml = path.join(clientDistPath, 'index.html');
const isProductionMode = process.env.NODE_ENV === 'production';

if (
  (isProductionMode || fs.existsSync(clientIndexHtml)) &&
  process.env.SERVE_CLIENT_STATIC !== 'false'
) {
  app.use(
    express.static(clientDistPath, {
      setHeaders(res, filePath) {
        const base = path.basename(filePath);
        // ป้องกันการแคชไฟล์หลักของ PWA เพื่อให้ autoUpdate โหลดเวอร์ชันใหม่ทันทีเมื่ออัปเดตเกม
        if (
          base === 'index.html' ||
          base === 'sw.js' ||
          base === 'registerSW.js' ||
          base === 'manifest.webmanifest'
        ) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    })
  );

  // SPA Fallback: ส่ง index.html สำหรับทุก route ที่ไม่ใช่ /socket.io หรือ /api
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/socket.io') || req.path.startsWith('/api')) {
      return next();
    }
    if (!fs.existsSync(clientIndexHtml)) {
      return res
        .status(503)
        .json({ ok: false, message: 'Client build not found. Run npm run build first.' });
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    return res.sendFile(clientIndexHtml);
  });
}

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingTimeout: 20000,
  pingInterval: 10000,
});

/**
 * ส่งข้อมูลห้องสาธารณะให้ทุกคน และส่งข้อมูลเกมแบบ Server-Authoritative แยกเฉพาะเจ้าของ Socket
 * (ผู้เล่นแต่ละคนจะเห็น myHand เฉพาะของตัวเองเท่านั้น ป้องกันการแอบดูไพ่ 100%)
 */
function broadcastRoomAndGameState(room) {
  if (!room) return;
  const serializedRoom = serializeRoom(room);
  io.to(room.code).emit('room:updated', {
    room: serializedRoom,
  });

  if (room.game) {
    const prevBroadcastFlightSeq = room.game.lastBroadcastFlightSeq || 0;
    const currentFlightSeq = room.game.flightSeq || 0;

    for (const player of room.players) {
      if (player.connected && player.socketId) {
        const personalView = getPlayerView(room.game, player.playerId, room);
        io.to(player.socketId).emit('game:state', {
          game: personalView,
        });

        // ส่ง event "cardFlight" แยกเฉพาะมุมมองของผู้เล่นแต่ละคนแบบเรียลไทม์ (ป้องกันไพ่ลับรั่วไหล 100%)
        if (currentFlightSeq > prevBroadcastFlightSeq && Array.isArray(personalView.flightEvents)) {
          const freshFlights = personalView.flightEvents.filter(
            (flt) => (flt.seq || 0) > prevBroadcastFlightSeq
          );
          if (freshFlights.length > 0) {
            io.to(player.socketId).emit('cardFlight', {
              startedAt: room.game.startedAt,
              flights: freshFlights,
            });
          }
        }
      }
    }

    room.game.lastBroadcastFlightSeq = currentFlightSeq;
  }
}

/**
 * ตรวจสอบสิทธิ์ผู้เล่นจาก Socket ปัจจุบัน (ป้องกันการปลอมแปลง playerId ของคนอื่น)
 */
function resolveAuthenticatedGameContext(socket, payload = {}) {
  const roomCode = String(socket.data.roomCode || payload.roomCode || '')
    .trim()
    .toUpperCase();
  const room = rooms.get(roomCode);
  if (!room) {
    return { ok: false, code: 'ROOM_NOT_FOUND', message: 'ไม่พบห้องนี้ในระบบ' };
  }
  if (!room.game || room.status !== 'PLAYING') {
    return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'ห้องนี้ยังไม่ได้เริ่มเกม' };
  }

  // ยึดผู้เล่นที่เป็นเจ้าของ socket.id นี้เป็นหลักเสมอ
  const seatOwner = room.players.find((p) => p.socketId === socket.id);
  const playerId = seatOwner?.playerId || socket.data.playerId;

  if (!playerId || !room.players.some((p) => p.playerId === playerId && p.socketId === socket.id)) {
    return {
      ok: false,
      code: 'UNAUTHORIZED_SOCKET',
      message: 'ไม่พบสิทธิ์การเชื่อมต่อของผู้เล่นในห้องนี้ กรุณารีเฟรชหน้าเว็บ',
    };
  }

  return { ok: true, room, game: room.game, playerId };
}

/**
 * ตัวช่วยผูก Event เกมให้รองรับทั้งชื่อมี prefix 'game:...' และชื่อตรงตามสเปก (เช่น 'playDrug')
 */
function registerGameEvent(socket, eventNames, handlerFn) {
  const names = Array.isArray(eventNames) ? eventNames : [eventNames];
  for (const name of names) {
    socket.on(name, (payload = {}, ack) => {
      const ctx = resolveAuthenticatedGameContext(socket, payload);
      if (!ctx.ok) {
        if (typeof ack === 'function') ack(ctx);
        return;
      }

      // ป้องกันการยิงคำสั่งเดิมซ้ำรัวๆ ระดับมิลลิวินาที (Double-Click / Packet Burst Guard)
      const now = Date.now();
      const dedupeSignature = `${name}:${JSON.stringify(payload || {})}`;
      if (
        socket.data.lastActionSig === dedupeSignature &&
        now - (socket.data.lastActionAt || 0) < 120
      ) {
        if (typeof ack === 'function') {
          ack({
            ok: false,
            code: 'DUPLICATE_RAPID_ACTION',
            message: 'กำลังประมวลผลคำสั่งก่อนหน้า กรุณารอสักครู่',
          });
        }
        return;
      }
      socket.data.lastActionSig = dedupeSignature;
      socket.data.lastActionAt = now;

      const result = handlerFn(ctx, payload || {});
      if (!result.ok) {
        // กรณีเช่น endTurn ติดเงื่อนไขไพ่เกิน 6 ใบ หรือหมดเวลาช่วง Side Effect พอดี ให้ซิงค์ state ล่าสุดให้ทุกคนทันที
        if (result.code === 'HAND_LIMIT_EXCEEDED' || result.stateChanged) {
          ctx.room.updatedAt = Date.now();
          broadcastRoomAndGameState(ctx.room);
        }
        if (typeof ack === 'function') ack(result);
        return;
      }

      ctx.room.updatedAt = Date.now();
      broadcastRoomAndGameState(ctx.room);

      if (typeof ack === 'function') {
        ack({
          ok: true,
          game: getPlayerView(ctx.game, ctx.playerId, ctx.room),
        });
      }
    });
  }
}

io.on('connection', (socket) => {
  // 1. สร้างห้องใหม่
  socket.on('room:create', (payload = {}, ack) => {
    const result = createRoom({
      playerId: payload.playerId,
      playerName: payload.playerName,
      socketId: socket.id,
    });

    if (!result.ok) {
      if (typeof ack === 'function') ack(result);
      return;
    }

    for (const oldRoom of result.affectedOldRooms) {
      socket.leave(oldRoom.code);
      broadcastRoomAndGameState(oldRoom);
    }

    socket.data.playerId = payload.playerId;
    socket.data.roomCode = result.room.code;
    socket.join(result.room.code);

    const serialized = serializeRoom(result.room);
    if (typeof ack === 'function') {
      ack({ ok: true, room: serialized });
    }
    broadcastRoomAndGameState(result.room);
  });

  // 2. เข้าร่วมห้องด้วยรหัส 4 ตัวอักษร + ชื่อเล่น (รองรับ 2-8 คน)
  socket.on('room:join', (payload = {}, ack) => {
    const result = joinRoom({
      roomCode: payload.roomCode,
      playerId: payload.playerId,
      playerName: payload.playerName,
      socketId: socket.id,
    });

    if (!result.ok) {
      if (typeof ack === 'function') ack(result);
      return;
    }

    for (const oldRoom of result.affectedOldRooms) {
      socket.leave(oldRoom.code);
      broadcastRoomAndGameState(oldRoom);
    }

    socket.data.playerId = payload.playerId;
    socket.data.roomCode = result.room.code;
    socket.join(result.room.code);

    const serialized = serializeRoom(result.room);
    const personalGame = result.room.game
      ? getPlayerView(result.room.game, payload.playerId, result.room)
      : null;

    if (typeof ack === 'function') {
      ack({
        ok: true,
        room: serialized,
        game: personalGame,
        reconnected: Boolean(result.reconnected),
      });
    }

    broadcastRoomAndGameState(result.room);
    if (!result.reconnected) {
      socket.to(result.room.code).emit('room:toast', {
        type: 'info',
        message: `${payload.playerName?.trim()} เข้าร่วมห้องทดลองแล้ว`,
      });
    }
  });

  // 3. Reconnect กลับเข้าที่นั่งเดิมอัตโนมัติ (ส่งไพ่ในมือของที่นั่งเดิมกลับให้ทันทีหากอยู่ในเกม)
  socket.on('room:reconnect', (payload = {}, ack) => {
    const result = reconnectPlayer({
      roomCode: payload.roomCode,
      playerId: payload.playerId,
      socketId: socket.id,
    });

    if (!result.ok) {
      if (typeof ack === 'function') ack(result);
      return;
    }

    socket.data.playerId = payload.playerId;
    socket.data.roomCode = result.room.code;
    socket.join(result.room.code);

    const serialized = serializeRoom(result.room);
    const personalGame = result.room.game
      ? getPlayerView(result.room.game, payload.playerId, result.room)
      : null;

    if (typeof ack === 'function') {
      ack({
        ok: true,
        room: serialized,
        game: personalGame,
        seatIndex: result.seatIndex,
        playerName: result.playerName,
      });
    }

    broadcastRoomAndGameState(result.room);
    socket.to(result.room.code).emit('room:toast', {
      type: 'mint',
      message: `${result.playerName} กลับเข้าสู่ที่นั่งเดิมแล้ว`,
    });
  });

  // 4. ออกจากห้องโดยตั้งใจ
  socket.on('room:leave', (payload = {}, ack) => {
    const targetRoomCode = String(payload.roomCode || socket.data.roomCode || '')
      .trim()
      .toUpperCase();
    const targetPlayerId = socket.data.playerId || payload.playerId;

    const result = leaveRoom({
      roomCode: targetRoomCode,
      playerId: targetPlayerId,
    });

    if (targetRoomCode) {
      socket.leave(targetRoomCode);
    }
    socket.data.roomCode = null;

    if (!result.roomDeleted && result.room) {
      broadcastRoomAndGameState(result.room);
      if (result.leavingPlayer) {
        io.to(result.room.code).emit('room:toast', {
          type: 'warning',
          message: `${result.leavingPlayer.name} ออกจากห้องแล้ว`,
        });
      }
      if (result.newHost) {
        io.to(result.room.code).emit('room:toast', {
          type: 'mint',
          message: `สิทธิ์หัวหน้าห้องถูกโอนให้ ${result.newHost.name}`,
        });
      }
    }

    if (typeof ack === 'function') {
      ack({ ok: true });
    }
  });

  // 5. เริ่มเกม (เฉพาะ Host และต้องมีผู้เล่นอย่างน้อย 2 คน)
  socket.on('room:start', (payload = {}, ack) => {
    const actorPlayerId = socket.data.playerId || payload.playerId;
    const targetRoomCode = payload.roomCode || socket.data.roomCode;

    const result = startGame({
      roomCode: targetRoomCode,
      playerId: actorPlayerId,
      onAutoStateChange: (updatedRoom) => {
        broadcastRoomAndGameState(updatedRoom);
      },
    });

    if (!result.ok) {
      if (typeof ack === 'function') ack(result);
      return;
    }

    const serialized = serializeRoom(result.room);
    const personalGame = getPlayerView(result.room.game, actorPlayerId, result.room);

    if (typeof ack === 'function') {
      ack({
        ok: true,
        room: serialized,
        game: personalGame,
      });
    }

    io.to(result.room.code).emit('game:started', {
      room: serialized,
    });
    broadcastRoomAndGameState(result.room);
  });

  // 6. กลับสู่หน้า Lobby (สำหรับ Host)
  socket.on('room:back_to_lobby', (payload = {}, ack) => {
    const actorPlayerId = socket.data.playerId || payload.playerId;
    const targetRoomCode = payload.roomCode || socket.data.roomCode;

    const result = returnToLobby({
      roomCode: targetRoomCode,
      playerId: actorPlayerId,
    });

    if (!result.ok) {
      if (typeof ack === 'function') ack(result);
      return;
    }

    const serialized = serializeRoom(result.room);
    if (typeof ack === 'function') {
      ack({ ok: true, room: serialized });
    }

    io.to(result.room.code).emit('game:state', { game: null });
    broadcastRoomAndGameState(result.room);
    io.to(result.room.code).emit('room:toast', {
      type: 'info',
      message: 'หัวหน้าห้องพาผู้เล่นกลับสู่หน้า Lobby',
    });
  });

  // 7. ขอข้อมูล Game State ส่วนตัวล่าสุดของตัวเอง
  socket.on('game:getState', (payload = {}, ack) => {
    const ctx = resolveAuthenticatedGameContext(socket, payload);
    if (!ctx.ok) {
      if (typeof ack === 'function') ack(ctx);
      return;
    }
    const personalView = getPlayerView(ctx.game, ctx.playerId, ctx.room);
    if (typeof ack === 'function') {
      ack({ ok: true, game: personalView });
    } else {
      socket.emit('game:state', { game: personalView });
    }
  });

  // ==========================================================
  // 8. Game Engine Actions (Server-Authoritative)
  // ==========================================================

  registerGameEvent(socket, ['game:drawCard', 'drawCard'], ({ game, playerId }) =>
    drawCard(game, playerId)
  );

  registerGameEvent(
    socket,
    ['game:discardAndDraw', 'discardAndDraw'],
    ({ game, playerId }, { cardIds, cardId }) =>
      discardAndDraw(game, playerId, cardIds ?? cardId)
  );

  registerGameEvent(
    socket,
    ['game:playDrug', 'playDrug'],
    ({ game, playerId }, { cardId, targetDisorderInstanceId }) =>
      playDrug(game, playerId, cardId, targetDisorderInstanceId)
  );

  registerGameEvent(
    socket,
    ['game:playTherapy', 'playTherapy'],
    ({ game, playerId }, { cardId, targetDisorderInstanceId }) =>
      playTherapy(game, playerId, cardId, targetDisorderInstanceId)
  );

  registerGameEvent(
    socket,
    ['game:playEpisode', 'playEpisode'],
    ({ game, playerId }, { cardId, targetPlayerId }) =>
      playEpisode(game, playerId, cardId, targetPlayerId)
  );

  registerGameEvent(
    socket,
    ['game:playRelapse', 'playRelapse'],
    ({ game, playerId }, { cardId, targetPlayerId, targetDisorderInstanceId }) =>
      playRelapse(game, playerId, cardId, targetPlayerId, targetDisorderInstanceId)
  );

  registerGameEvent(
    socket,
    ['game:playMisdiagnosis', 'playMisdiagnosis'],
    (
      { game, playerId },
      { cardId, myDisorderInstanceId, targetPlayerId, targetDisorderInstanceId }
    ) =>
      playMisdiagnosis(
        game,
        playerId,
        cardId,
        myDisorderInstanceId,
        targetPlayerId,
        targetDisorderInstanceId
      )
  );

  registerGameEvent(
    socket,
    ['game:discardExcess', 'discardExcess'],
    ({ game, playerId }, { cardId, cardIds }) =>
      discardExcessCards(game, playerId, cardIds || cardId)
  );

  registerGameEvent(
    socket,
    ['game:endTurn', 'endTurn'],
    ({ game, playerId }, { discardCardIds, expectedTurnNumber }) =>
      endTurn(game, playerId, discardCardIds, expectedTurnNumber)
  );

  registerGameEvent(
    socket,
    ['game:slapSideEffect', 'slapSideEffect'],
    ({ game, playerId }, { cardId }) => slapSideEffect(game, playerId, cardId)
  );

  registerGameEvent(
    socket,
    ['game:passSideEffect', 'passSideEffect'],
    ({ game, playerId }) => passSideEffect(game, playerId)
  );

  // ==========================================================
  // 9. Taunt & Reaction System (Cooldown 2.5s ต่อผู้เล่น 1 คน)
  // ==========================================================
  const handleSendReaction = (payload = {}, ack) => {
    const code = String(payload.roomCode || socket.data.roomCode || '')
      .trim()
      .toUpperCase();
    const reactionId = String(payload.reactionId || '').trim();

    const room = rooms.get(code);
    if (!room) {
      if (typeof ack === 'function') {
        ack({ ok: false, code: 'ROOM_NOT_FOUND', message: 'ไม่พบห้องนี้ในระบบ' });
      }
      return;
    }

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) {
      if (typeof ack === 'function') {
        ack({ ok: false, code: 'UNAUTHORIZED_SOCKET', message: 'ไม่พบผู้เล่นในห้องนี้' });
      }
      return;
    }

    if (!VALID_REACTION_IDS.has(reactionId)) {
      if (typeof ack === 'function') {
        ack({ ok: false, code: 'INVALID_REACTION', message: 'ไม่พบสติกเกอร์ที่เลือก' });
      }
      return;
    }

    const now = Date.now();
    const elapsed = now - (player.lastReactionAt || 0);
    if (elapsed < REACTION_COOLDOWN_MS) {
      const remainingMs = REACTION_COOLDOWN_MS - elapsed;
      if (typeof ack === 'function') {
        ack({
          ok: false,
          code: 'REACTION_COOLDOWN',
          remainingMs,
          message: `รอคูลดาวน์อีก ${(remainingMs / 1000).toFixed(1)} วินาที`,
        });
      }
      return;
    }

    player.lastReactionAt = now;

    const reactionEvent = {
      playerId: player.playerId,
      playerName: player.name,
      reactionId,
      timestamp: now,
    };

    io.to(room.code).emit('receiveReaction', reactionEvent);

    if (typeof ack === 'function') {
      ack({
        ok: true,
        cooldownMs: REACTION_COOLDOWN_MS,
        ...reactionEvent,
      });
    }
  };

  socket.on('sendReaction', handleSendReaction);
  socket.on('game:sendReaction', handleSendReaction);

  // 10. กรณีเน็ตหลุดหรือรีเฟรชหน้าเว็บ
  socket.on('disconnect', () => {
    const affected = handleSocketDisconnect(socket.id);
    for (const { room, player, newHost } of affected) {
      broadcastRoomAndGameState(room);
      io.to(room.code).emit('room:toast', {
        type: 'warning',
        message: `สัญญาณของ ${player.name} ขาดหาย รอการเชื่อมต่อกลับ...`,
      });
      if (newHost) {
        io.to(room.code).emit('room:toast', {
          type: 'mint',
          message: `สิทธิ์หัวหน้าห้องถูกโอนให้ ${newHost.name} อัตโนมัติ`,
        });
      }
    }
  });
});

// ล้างห้องร้างอัตโนมัติทุก 5 นาที
setInterval(cleanupStaleRooms, 5 * 60 * 1000).unref();

httpServer.listen(PORT, '0.0.0.0', () => {
  const summary = getDeckSummary();
  console.log(`====================================================`);
  console.log(`🧪 Side Effects Server running on http://localhost:${PORT}`);
  console.log(`🃏 Loaded ${summary.total} cards:`, summary.counts);
  console.log(`====================================================`);
});
