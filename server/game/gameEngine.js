import { CARDS_DATA, CARD_TYPES, DISORDERS_META } from '../data/cardsData.js';

export const GAME_PHASES = {
  ACTION_PHASE: 'ACTION_PHASE',
  SIDE_EFFECT_WINDOW: 'SIDE_EFFECT_WINDOW',
  DISCARD_LIMIT: 'DISCARD_LIMIT',
  GAME_OVER: 'GAME_OVER',
};

export const STATUS_EFFECTS = {
  SKIP_TURN: 'skip_turn',
  NO_DRAW_NEXT: 'no_draw_next',
  NO_DRUG_NEXT: 'no_drug_next',
  REDUCE_ACTION_NEXT: 'reduce_action_next',
};

const MAX_HAND_SIZE = 6;
const INITIAL_HAND_SIZE = 4;
const MAX_ACTION_LOGS = 15;
const MAX_EFFECT_EVENTS = 15;
const MAX_FLIGHT_EVENTS = 30;
const MAX_EVENT_HISTORY = 80;
const DEFAULT_SIDE_EFFECT_MS = 10000;

/**
 * สับอาร์เรย์แบบ Fisher-Yates (คืนค่าอาร์เรย์ใหม่โดยไม่แก้ต้นฉบับ)
 */
function shuffleArray(items) {
  const arr = items.map((item) => ({ ...item }));
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function stripDisorderInstance(disorderSlot) {
  const { instanceId, treatedBy, ...cleanCard } = disorderSlot;
  return { ...cleanCard };
}

function addActionLog(game, message, type = 'info', meta = null) {
  game.logSeq += 1;
  const entry = {
    id: `log_${game.logSeq}`,
    timestamp: Date.now(),
    turnNumber: game.turnNumber || 1,
    type,
    message,
    ...(meta ? { ...meta } : {}),
  };
  game.actionLog.push(entry);
  if (game.actionLog.length > MAX_ACTION_LOGS) {
    game.actionLog = game.actionLog.slice(-MAX_ACTION_LOGS);
  }
  if (Array.isArray(game.eventHistory)) {
    game.eventHistory.push(entry);
    if (game.eventHistory.length > MAX_EVENT_HISTORY) {
      game.eventHistory = game.eventHistory.slice(-MAX_EVENT_HISTORY);
    }
  }
  return entry;
}

/**
 * บันทึกเหตุการณ์สำคัญแบบมีโครงสร้าง (Structured Event Payload) สำหรับระบบคิว Cut-in ฝั่ง Client
 */
function recordShowcaseEvent(
  game,
  {
    type,
    actorId = null,
    actorName = '',
    targetId = null,
    targetName = '',
    card = null,
    headline = '',
    impactText = '',
  }
) {
  game.eventSeq = (game.eventSeq || 0) + 1;
  const eventObj = {
    id: `evt_${game.startedAt || 0}_${game.eventSeq}`,
    timestamp: Date.now(),
    turnNumber: game.turnNumber || 1,
    type,
    actorId,
    actorName,
    targetId,
    targetName,
    card: card ? { ...card } : null,
    headline,
    impactText,
  };
  if (!Array.isArray(game.effectEvents)) {
    game.effectEvents = [];
  }
  game.effectEvents.push(eventObj);
  if (game.effectEvents.length > MAX_EFFECT_EVENTS) {
    game.effectEvents = game.effectEvents.slice(-MAX_EFFECT_EVENTS);
  }
  return eventObj;
}

/**
 * บันทึกข้อมูลแอนิเมชันการ์ดบินข้ามกระดาน (Flying Card Animation)
 * แยกเก็บ publicCards (เปิดเผยสาธารณะ) ออกจาก ownerRevealCards (เปิดเผยเฉพาะเจ้าของมือ) เพื่อกันไพ่รั่วไหล 100%
 */
function recordCardFlight(
  game,
  {
    actionType,
    fromAnchorType,
    fromPlayerId = null,
    fromDisorderInstanceId = null,
    toAnchorType,
    toPlayerId = null,
    toDisorderInstanceId = null,
    count = 1,
    publicCards = null,
    ownerRevealCards = null,
    revealToPlayerId = null,
    delayMs = 0,
    staggerMs = 85,
    durationMs = 450,
    arcSign = 1,
    highArc = false,
    impactEffect = null,
  }
) {
  if (!game) return null;
  const actualCount =
    Array.isArray(publicCards) && publicCards.length > 0
      ? publicCards.length
      : Array.isArray(ownerRevealCards) && ownerRevealCards.length > 0
        ? ownerRevealCards.length
        : Math.max(0, Number(count) || 0);
  if (actualCount <= 0) return null;

  game.flightSeq = (game.flightSeq || 0) + 1;
  const flightObj = {
    id: `flt_${game.startedAt || 0}_${game.flightSeq}`,
    seq: game.flightSeq,
    timestamp: Date.now(),
    actionType,
    fromAnchorType,
    fromPlayerId,
    fromDisorderInstanceId,
    toAnchorType,
    toPlayerId,
    toDisorderInstanceId,
    count: actualCount,
    publicCards: Array.isArray(publicCards)
      ? publicCards.map((c) => stripDisorderInstance(c))
      : null,
    ownerRevealCards: Array.isArray(ownerRevealCards)
      ? ownerRevealCards.map((c) => stripDisorderInstance(c))
      : null,
    revealToPlayerId,
    delayMs,
    staggerMs,
    durationMs,
    arcSign,
    highArc,
    impactEffect,
  };

  if (!Array.isArray(game.flightEvents)) {
    game.flightEvents = [];
  }
  game.flightEvents.push(flightObj);
  if (game.flightEvents.length > MAX_FLIGHT_EVENTS) {
    game.flightEvents = game.flightEvents.slice(-MAX_FLIGHT_EVENTS);
  }
  return flightObj;
}

/**
 * แปลงข้อมูลการ์ดบินเฉพาะมุมมองของผู้เล่นแต่ละคน (Server-Authoritative Privacy):
 * - หากเป็นการ์ดสาธารณะ (เช่น ทิ้งลงกองทิ้ง / กินยา / ยัดโรค / สลับโรค) ส่งหน้าการ์ดจริงให้ทุกคนเห็น
 * - หากเป็นการจั่วไพ่เข้ามือตัวเอง ส่งหน้าการ์ดพร้อม flipFromBack: true ให้เฉพาะเจ้าของมือนั้น
 * - หากเป็นไพ่ลับของคนอื่น (เช่น เพื่อนจั่วไพ่ / ขโมยไพ่ / แจกไพ่เริ่มเกม) ส่งเฉพาะ { faceDown: true } เท่านั้น!
 */
function serializeFlightForViewer(flight, viewerPlayerId) {
  let cards;
  if (Array.isArray(flight.publicCards) && flight.publicCards.length > 0) {
    cards = flight.publicCards.map((c) => ({
      ...c,
      faceDown: false,
    }));
  } else if (
    flight.revealToPlayerId &&
    flight.revealToPlayerId === viewerPlayerId &&
    Array.isArray(flight.ownerRevealCards) &&
    flight.ownerRevealCards.length > 0
  ) {
    cards = flight.ownerRevealCards.map((c) => ({
      ...c,
      faceDown: false,
      flipFromBack: true,
    }));
  } else {
    cards = Array.from({ length: flight.count }, () => ({
      faceDown: true,
    }));
  }

  const {
    publicCards: _pub,
    ownerRevealCards: _priv,
    revealToPlayerId: _rev,
    ...safeFlightMeta
  } = flight;

  return {
    ...safeFlightMeta,
    cards,
  };
}

function clearSideEffectTimer(game) {
  if (game?.sideEffectTimer) {
    clearTimeout(game.sideEffectTimer);
    game.sideEffectTimer = null;
  }
}

export function destroyGame(game) {
  if (!game) return;
  game.destroyed = true;
  clearSideEffectTimer(game);
  game.sideEffectWindow = null;
  game.onAutoStateChange = null;
}

/**
 * จั่วไพ่ 1 ใบจาก drawPile หากหมดให้นำ discardPile มาสับเป็น drawPile ใหม่อัตโนมัติ
 * กรณีหมดเกลี้ยงทั้งสองกอง จะไม่ throw error แต่แจ้งเตือนใน log และคืนค่า null อย่างปลอดภัย
 */
function drawOneCard(game, { logWhenEmpty = true } = {}) {
  if (game.drawPile.length === 0) {
    if (game.discardPile.length === 0) {
      if (logWhenEmpty) {
        addActionLog(
          game,
          '⚠️ กองจั่วและกองทิ้งหมดเกลี้ยง! ข้ามการจั่วไพ่โดยอัตโนมัติ',
          'warning'
        );
      }
      return null;
    }
    game.drawPile = shuffleArray(game.discardPile);
    game.discardPile = [];
    addActionLog(game, 'กองจั่วหมด! นำกองทิ้งมาสับเป็นกองจั่วใหม่', 'system');
  }
  return game.drawPile.pop() || null;
}

/**
 * เช็กเงื่อนไขชนะ: ผู้เล่นไม่เหลือโรคที่ treatedBy === null เลยแม้แต่ใบเดียว
 */
function checkAndHandleWin(game, player) {
  const hasUntreatedDisorder = player.disorders.some((d) => d.treatedBy === null);
  if (!hasUntreatedDisorder) {
    clearSideEffectTimer(game);
    game.sideEffectWindow = null;
    game.phase = GAME_PHASES.GAME_OVER;
    game.actionsLeft = 0;
    game.winner = {
      playerId: player.playerId,
      name: player.name,
      seatNumber: player.seatNumber,
    };
    addActionLog(
      game,
      `🏆 ${player.name} รักษาโรคครบทุกใบแล้ว ชนะเกมทันที!`,
      'win',
      {
        eventCategory: 'WIN',
        actorId: player.playerId,
        actorName: player.name,
        headline: 'ชนะเกม!',
        impactText: 'รักษาโรคครบทุกใบแล้ว!',
      }
    );
    return true;
  }
  return false;
}

/**
 * เริ่มเทิร์นของผู้เล่นตาม turnIndex พร้อมเช็ก statusEffects ก่อนเริ่มเทิร์น
 * หากติด skip_turn ให้ข้ามเทิร์นทันที ล้างสถานะ และเลื่อนไปยังคนถัดไป
 */
function startTurnForCurrentIndex(game) {
  const totalPlayers = game.players.length;

  for (let attempt = 0; attempt < totalPlayers; attempt += 1) {
    const currentPlayer = game.players[game.turnIndex];

    if (currentPlayer.statusEffects.includes(STATUS_EFFECTS.SKIP_TURN)) {
      // ล้างสถานะ skip_turn (และสถานะติดค้างของเทิร์นนั้น) แล้วข้ามเทิร์นทันที
      const inflictor = currentPlayer.skipTurnInflictedBy || null;
      currentPlayer.statusEffects = [];
      currentPlayer.skipTurnInflictedBy = null;

      const skipCardTemplate =
        CARDS_DATA.find((c) => c.id === 'episode_depression') ||
        CARDS_DATA.find((c) => c.disorderKey === 'depression') ||
        null;

      const skipEvt = recordShowcaseEvent(game, {
        type: 'SKIP_TURN',
        actorId: inflictor?.playerId || currentPlayer.playerId,
        actorName: inflictor?.name || 'พิษซึมเศร้า',
        targetId: currentPlayer.playerId,
        targetName: currentPlayer.name,
        card: skipCardTemplate,
        headline: 'ซึมเศร้ากำเริบ! อดเล่น!',
        impactText: 'โดนข้ามเทิร์นนี้ทันที!',
      });

      addActionLog(
        game,
        `⏭️ ${currentPlayer.name} ติดสถานะซึมเศร้า ต้องข้ามเทิร์นนี้!`,
        'warning',
        {
          eventCategory: 'SKIP_TURN',
          actorId: skipEvt.actorId,
          actorName: skipEvt.actorName,
          targetId: currentPlayer.playerId,
          targetName: currentPlayer.name,
          cardName: 'อาการกำเริบ: ซึมเศร้า',
          headline: skipEvt.headline,
          impactText: skipEvt.impactText,
        }
      );
      game.turnIndex = (game.turnIndex + 1) % totalPlayers;
      continue;
    }

    const hasReduceAction = currentPlayer.statusEffects.includes(
      STATUS_EFFECTS.REDUCE_ACTION_NEXT
    );
    if (hasReduceAction) {
      currentPlayer.statusEffects = currentPlayer.statusEffects.filter(
        (eff) => eff !== STATUS_EFFECTS.REDUCE_ACTION_NEXT
      );
    }

    const maxActionsThisTurn = hasReduceAction ? 1 : 2;
    game.phase = GAME_PHASES.ACTION_PHASE;
    game.turnMaxActions = maxActionsThisTurn;
    game.actionsLeft = maxActionsThisTurn;
    game.turnNumber += 1;

    const activeRestrictions = [];
    if (hasReduceAction) {
      activeRestrictions.push('หมดแรง เหลือ 1 Action');
    }
    if (currentPlayer.statusEffects.includes(STATUS_EFFECTS.NO_DRAW_NEXT)) {
      activeRestrictions.push('ห้ามจั่วไพ่');
    }
    if (currentPlayer.statusEffects.includes(STATUS_EFFECTS.NO_DRUG_NEXT)) {
      activeRestrictions.push('ห้ามกินยา');
    }

    const suffix =
      activeRestrictions.length > 0 ? ` [ติดสถานะ: ${activeRestrictions.join(', ')}]` : '';
    addActionLog(game, `ถึงเทิร์นของ ${currentPlayer.name}${suffix}`, 'turn');
    return;
  }

  // กรณีพิเศษหากทุกคนติด skip_turn พร้อมกันหมดแล้วถูกล้างครบ ให้คนปัจจุบันเริ่มเล่นปกติ
  game.phase = GAME_PHASES.ACTION_PHASE;
  game.turnMaxActions = 2;
  game.actionsLeft = 2;
  game.turnNumber += 1;
}

/**
 * จบเทิร์นของผู้เล่นปัจจุบัน ล้างสถานะห้ามจั่ว/ห้ามกินยาของเทิร์นนี้ และเลื่อนไปยังคนถัดไป
 */
function advanceToNextTurn(game) {
  const finishingPlayer = game.players[game.turnIndex];
  if (finishingPlayer) {
    finishingPlayer.statusEffects = finishingPlayer.statusEffects.filter(
      (effect) =>
        effect !== STATUS_EFFECTS.NO_DRAW_NEXT && effect !== STATUS_EFFECTS.NO_DRUG_NEXT
    );
  }

  game.turnIndex = (game.turnIndex + 1) % game.players.length;
  startTurnForCurrentIndex(game);
}

/**
 * ตรวจสอบหลังจบแต่ละ Action ว่าแอ็กชันหมดหรือยัง และไพ่ในมือเกิน 6 ใบหรือไม่
 */
function handlePostActionFlow(game) {
  if (game.phase === GAME_PHASES.GAME_OVER || game.phase === GAME_PHASES.SIDE_EFFECT_WINDOW) {
    return;
  }

  const currentPlayer = game.players[game.turnIndex];
  if (game.actionsLeft > 0) {
    game.phase = GAME_PHASES.ACTION_PHASE;
    return;
  }

  // เมื่อ actionsLeft === 0 ถ้าไพ่ในมือเกิน 6 ใบ ต้องบังคับเลือกทิ้งก่อนจบเทิร์น
  if (currentPlayer.hand.length > MAX_HAND_SIZE) {
    const excess = currentPlayer.hand.length - MAX_HAND_SIZE;
    game.phase = GAME_PHASES.DISCARD_LIMIT;
    addActionLog(
      game,
      `${currentPlayer.name} มีไพ่ในมือ ${currentPlayer.hand.length} ใบ ต้องเลือกทิ้ง ${excess} ใบก่อนจบเทิร์น`,
      'warning'
    );
    return;
  }

  advanceToNextTurn(game);
}

function getCurrentTurnPlayer(game) {
  return game.players[game.turnIndex] || null;
}

function findPlayer(game, playerId) {
  return game.players.find((p) => p.playerId === playerId) || null;
}

function findDisorderOnPlayer(player, disorderInstanceOrCardId) {
  if (!player || !disorderInstanceOrCardId) return null;
  return (
    player.disorders.find(
      (d) => d.instanceId === disorderInstanceOrCardId || d.id === disorderInstanceOrCardId
    ) || null
  );
}

function validateTurnActor(game, playerId) {
  if (!game) {
    return { ok: false, code: 'GAME_NOT_FOUND', message: 'ไม่พบข้อมูลเกมในห้องนี้' };
  }
  if (game.phase === GAME_PHASES.GAME_OVER) {
    return { ok: false, code: 'GAME_OVER', message: 'เกมจบลงแล้ว' };
  }
  if (game.phase === GAME_PHASES.SIDE_EFFECT_WINDOW) {
    return {
      ok: false,
      code: 'IN_SIDE_EFFECT_WINDOW',
      message: 'กำลังอยู่ในช่วงผลข้างเคียง (10 วินาที) ยังทำแอ็กชันอื่นไม่ได้',
    };
  }
  const currentPlayer = getCurrentTurnPlayer(game);
  if (!currentPlayer || currentPlayer.playerId !== playerId) {
    return { ok: false, code: 'NOT_YOUR_TURN', message: 'ยังไม่ถึงเทิร์นของคุณ' };
  }
  return { ok: true, player: currentPlayer };
}

/**
 * 1. การเริ่มเกม (createGame)
 * - 2-5 คน แจกโรคไม่ซ้ำกันคนละ 4 ใบ / 6-8 คน แจกคนละ 3 ใบ (treatedBy: null)
 * - นำโรคที่เหลือไปสับรวมกับการ์ดอื่นเป็น drawPile
 * - แจกไพ่ขึ้นมือคนละ 4 ใบ และสุ่มผู้เล่นคนแรก
 */
export function createGame(roomPlayers, options = {}) {
  if (!Array.isArray(roomPlayers) || roomPlayers.length < 2 || roomPlayers.length > 8) {
    throw new Error('จำนวนผู้เล่นต้องอยู่ระหว่าง 2 ถึง 8 คน');
  }

  const sideEffectDurationMs = Number(options.sideEffectDurationMs) || DEFAULT_SIDE_EFFECT_MS;
  const onAutoStateChange =
    typeof options.onAutoStateChange === 'function' ? options.onAutoStateChange : null;

  const sortedRoomPlayers = [...roomPlayers].sort((a, b) => a.seatIndex - b.seatIndex);
  const disordersPerPlayer = sortedRoomPlayers.length <= 5 ? 4 : 3;

  // แยกการ์ดโรค 32 ใบตาม disorderKey (8 กอง กองละ 4 ใบ) เพื่อแจกโรคไม่ซ้ำกันให้แต่ละคนอย่างยุติธรรม
  const disorderBuckets = new Map();
  for (const key of Object.keys(DISORDERS_META)) {
    const cardsOfType = CARDS_DATA.filter(
      (c) => c.type === CARD_TYPES.DISORDER && c.disorderKey === key
    );
    disorderBuckets.set(key, shuffleArray(cardsOfType));
  }

  let instanceSeq = 0;

  const players = sortedRoomPlayers.map((rp) => {
    // สุ่มเลือกโรคที่ไม่ซ้ำกันจำนวน disordersPerPlayer ใบ จากกองที่ยังมีไพ่เหลือ
    const availableKeys = [...disorderBuckets.entries()]
      .filter(([, bucket]) => bucket.length > 0)
      .map(([key]) => key);

    // สับลำดับ key แบบสุ่มก่อนเรียงตามจำนวนคงเหลือเผื่อกรณีผู้เล่น 8 คน
    for (let i = availableKeys.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [availableKeys[i], availableKeys[j]] = [availableKeys[j], availableKeys[i]];
    }
    availableKeys.sort(
      (a, b) => disorderBuckets.get(b).length - disorderBuckets.get(a).length
    );

    const chosenKeys = availableKeys.slice(0, disordersPerPlayer);
    const dealtDisorders = chosenKeys.map((key) => {
      const card = disorderBuckets.get(key).pop();
      instanceSeq += 1;
      return {
        ...card,
        instanceId: `disorder_inst_${instanceSeq}`,
        treatedBy: null,
      };
    });

    return {
      playerId: rp.playerId,
      name: rp.name,
      seatIndex: rp.seatIndex,
      seatNumber: rp.seatIndex + 1,
      connected: rp.connected !== false,
      disorders: dealtDisorders,
      hand: [],
      statusEffects: [],
    };
  });

  // =========================================================================
  // Dynamic Deck Scaling (Game Balance Patch v2) ปรับสัดส่วนกองจั่วตามจำนวนผู้เล่น
  // =========================================================================
  const playerCount = sortedRoomPlayers.length;
  let leftoverDisorders = [];

  if (playerCount <= 3) {
    // กรณี 2-3 คน: สุ่มตัดการ์ดโรคที่เหลือค้างไว้ก่อนเข้า drawPile ออกครึ่งหนึ่งแบบคละโรค (เหลือ 10-12 ใบ)
    let totalLeftoverCount = 0;
    for (const bucket of disorderBuckets.values()) {
      totalLeftoverCount += bucket.length;
    }
    const targetKeepDisorders = Math.ceil(totalLeftoverCount / 2);

    while (leftoverDisorders.length < targetKeepDisorders) {
      const nonEmptyKeys = shuffleArray(
        [...disorderBuckets.entries()]
          .filter(([, bucket]) => bucket.length > 0)
          .map(([key]) => ({ key }))
      ).map((item) => item.key);

      if (nonEmptyKeys.length === 0) break;

      for (const key of nonEmptyKeys) {
        if (leftoverDisorders.length >= targetKeepDisorders) break;
        const card = disorderBuckets.get(key).pop();
        if (card) leftoverDisorders.push(card);
      }
    }
  } else {
    // กรณี 4-8 คน: นำการ์ดโรคที่เหลือทั้งหมดใส่เตรียมเข้ากองจั่ว
    for (const bucket of disorderBuckets.values()) {
      leftoverDisorders.push(...bucket);
    }

    // กรณี 6-8 คน: เพิ่มการ์ดโรคเข้าไปใน drawPile อีกโรคละ 1 ใบ (+8 ใบ)
    if (playerCount >= 6) {
      for (const disorder of Object.values(DISORDERS_META)) {
        leftoverDisorders.push({
          id: `disorder_${disorder.key}_5`,
          type: CARD_TYPES.DISORDER,
          disorderKey: disorder.key,
          name: disorder.name,
          nameEn: disorder.nameEn,
          description: disorder.description,
          icon: disorder.icon,
          color: disorder.color,
          canTherapy: disorder.canTherapy,
          hasDrug: disorder.hasDrug,
        });
      }
    }
  }

  let nonDisorderCards = CARDS_DATA.filter((c) => c.type !== CARD_TYPES.DISORDER).map(
    (c) => ({ ...c })
  );

  if (playerCount <= 3) {
    // กรณี 2-3 คน: ลดการ์ด RELAPSE ในกองจาก 4 ใบ เหลือ 3 ใบ
    let relapseKept = 0;
    nonDisorderCards = nonDisorderCards.filter((c) => {
      if (c.type !== CARD_TYPES.RELAPSE) return true;
      relapseKept += 1;
      return relapseKept <= 3;
    });
  } else if (playerCount >= 6) {
    // กรณี 6-8 คน: เพิ่มการ์ด THERAPY จาก 8 ใบ เป็น 10 ใบ (+2 ใบ)
    const therapyTemplate = CARDS_DATA.find((c) => c.type === CARD_TYPES.THERAPY);
    if (therapyTemplate) {
      nonDisorderCards.push(
        { ...therapyTemplate, id: 'therapy_9' },
        { ...therapyTemplate, id: 'therapy_10' }
      );
    }
  }

  const drawPile = shuffleArray([...leftoverDisorders, ...nonDisorderCards]);

  // แจกไพ่ใส่มือผู้เล่นคนละ 4 ใบ
  for (let round = 0; round < INITIAL_HAND_SIZE; round += 1) {
    for (const player of players) {
      const card = drawPile.pop();
      if (card) player.hand.push(card);
    }
  }

  // สุ่มผู้เล่นคนแรก (รองรับ fixedFirstTurnIndex สำหรับการเขียน Unit Test ถ้าระบุ)
  const turnIndex =
    typeof options.fixedFirstTurnIndex === 'number'
      ? options.fixedFirstTurnIndex % players.length
      : Math.floor(Math.random() * players.length);

  const game = {
    seq: instanceSeq,
    logSeq: 0,
    eventSeq: 0,
    flightSeq: 0,
    lastBroadcastFlightSeq: 0,
    windowSeq: 0,
    destroyed: false,
    phase: GAME_PHASES.ACTION_PHASE,
    turnNumber: 1,
    turnIndex,
    turnMaxActions: 2,
    actionsLeft: 2,
    players,
    drawPile,
    discardPile: [],
    sideEffectWindow: null,
    sideEffectTimer: null,
    sideEffectDurationMs,
    onAutoStateChange,
    winner: null,
    actionLog: [],
    effectEvents: [],
    flightEvents: [],
    eventHistory: [],
    startedAt: Date.now(),
  };

  // แอนิเมชันแจกไพ่คว่ำเริ่มเกมจากกองจั่วไปหาผู้เล่นทุกคนคนละ 4 ใบแบบ Stagger
  players.forEach((gp, pIdx) => {
    recordCardFlight(game, {
      actionType: 'START_GAME',
      fromAnchorType: 'draw-pile',
      toAnchorType: 'hand',
      toPlayerId: gp.playerId,
      count: INITIAL_HAND_SIZE,
      delayMs: pIdx * 70,
      staggerMs: Math.max(45, Math.min(95, Math.floor(260 / players.length))),
      durationMs: 420,
    });
  });

  const firstPlayer = game.players[game.turnIndex];
  const deckTierLabel =
    playerCount <= 3
      ? 'โหมด 2–3 คน: ปรับลดโรคค้างกอง & ดื้อยา 3 ใบ'
      : playerCount >= 6
        ? 'โหมด 6–8 คน: เสริมการ์ดโรค +8 & บำบัด 10 ใบ'
        : 'โหมด 4–5 คน: สำรับมาตรฐาน 84 ใบ';
  addActionLog(
    game,
    `เริ่มการทดลอง (${deckTierLabel})! แจกโรคคนละ ${disordersPerPlayer} ใบ และไพ่ในมือ 4 ใบ`,
    'system'
  );
  addActionLog(game, `${firstPlayer.name} ได้เริ่มเทิร์นเป็นคนแรก!`, 'turn');

  return game;
}

/**
 * ปิดช่วง SIDE_EFFECT_WINDOW แล้วเช็กเงื่อนไขชนะของคนกินยา และดำเนินการเทิร์นต่อ
 */
export function closeSideEffectWindow(game, resolution = { reason: 'CLOSED' }) {
  if (!game || game.phase !== GAME_PHASES.SIDE_EFFECT_WINDOW || !game.sideEffectWindow) {
    return { ok: false, code: 'NOT_IN_WINDOW', message: 'ไม่ได้อยู่ในช่วงผลข้างเคียง' };
  }

  const windowInfo = game.sideEffectWindow;
  clearSideEffectTimer(game);
  game.sideEffectWindow = null;

  const drugPlayer = findPlayer(game, windowInfo.drugPlayerId);

  if (resolution.reason === 'TIMEOUT') {
    addActionLog(
      game,
      `⏱️ ครบ 10 วินาที ไม่มีใครยัดผลข้างเคียงใส่ ${drugPlayer?.name || 'ผู้เล่น'}`,
      'info'
    );
  } else if (resolution.reason === 'ALL_PASSED') {
    addActionLog(
      game,
      `เพื่อนทุกคนกดผ่าน! ${drugPlayer?.name || 'ผู้เล่น'} ไม่โดนผลข้างเคียง`,
      'info'
    );
  }

  // เช็กเงื่อนไขชนะของคนกินยาทันทีหลังปิดช่วง Side Effect
  if (drugPlayer && checkAndHandleWin(game, drugPlayer)) {
    return { ok: true, won: true };
  }

  // หากยังไม่ชนะ ให้กลับไปเช็กแอ็กชันคงเหลือของเทิร์นปัจจุบัน
  game.phase = GAME_PHASES.ACTION_PHASE;
  handlePostActionFlow(game);
  return { ok: true, won: false };
}

/**
 * Action: drawCard - จั่วไพ่ 1 ใบ (เสีย 1 action)
 */
export function drawCard(game, playerId) {
  const check = validateTurnActor(game, playerId);
  if (!check.ok) return check;
  if (game.phase !== GAME_PHASES.ACTION_PHASE || game.actionsLeft <= 0) {
    return { ok: false, code: 'NO_ACTIONS_LEFT', message: 'คุณใช้แอ็กชันครบแล้วในเทิร์นนี้' };
  }

  const { player } = check;
  if (player.statusEffects.includes(STATUS_EFFECTS.NO_DRAW_NEXT)) {
    return {
      ok: false,
      code: 'NO_DRAW_EFFECT',
      message: 'เทิร์นนี้คุณติดสถานะคลั่งผอม (ห้ามจั่วไพ่)',
    };
  }

  const card = drawOneCard(game, { logWhenEmpty: false });
  if (!card) {
    addActionLog(
      game,
      `⚠️ ${player.name} พยายามจั่วไพ่ แต่กองจั่วและกองทิ้งหมดเกลี้ยงแล้ว`,
      'warning'
    );
    return {
      ok: false,
      stateChanged: true,
      code: 'EMPTY_DECK',
      message: 'ไม่มีไพ่เหลือในกองจั่วและกองทิ้งแล้ว (ไม่เสีย Action)',
    };
  }

  player.hand.push(card);
  game.actionsLeft -= 1;

  recordCardFlight(game, {
    actionType: 'DRAW_CARD',
    fromAnchorType: 'draw-pile',
    toAnchorType: 'hand',
    toPlayerId: player.playerId,
    count: 1,
    ownerRevealCards: [card],
    revealToPlayerId: player.playerId,
    durationMs: 470,
  });

  addActionLog(game, `${player.name} จั่วไพ่ 1 ใบ`, 'action', {
    eventCategory: 'DRAW',
    actorId: player.playerId,
    actorName: player.name,
    impactText: 'จั่วไพ่เข้ามือ 1 ใบ',
  });

  handlePostActionFlow(game);
  return { ok: true, drawnCard: card };
}

/**
 * Action: discardAndDraw - ทิ้งไพ่ในมือ 1 ถึง 2 ใบ แล้วจั่วใหม่เท่าจำนวนที่ทิ้ง (เสีย 1 action)
 */
export function discardAndDraw(game, playerId, cardIdsInput) {
  const check = validateTurnActor(game, playerId);
  if (!check.ok) return check;
  if (game.phase !== GAME_PHASES.ACTION_PHASE || game.actionsLeft <= 0) {
    return { ok: false, code: 'NO_ACTIONS_LEFT', message: 'คุณใช้แอ็กชันครบแล้วในเทิร์นนี้' };
  }

  const { player } = check;
  if (player.statusEffects.includes(STATUS_EFFECTS.NO_DRAW_NEXT)) {
    return {
      ok: false,
      code: 'NO_DRAW_EFFECT',
      message: 'เทิร์นนี้คุณติดสถานะห้ามจั่วไพ่ใหม่',
    };
  }

  const requestedIds = Array.isArray(cardIdsInput)
    ? cardIdsInput.filter(Boolean)
    : typeof cardIdsInput === 'string' && cardIdsInput
      ? [cardIdsInput]
      : [];

  if (requestedIds.length < 1 || requestedIds.length > 2) {
    return {
      ok: false,
      code: 'INVALID_DISCARD_COUNT',
      message: 'กรุณาเลือกไพ่ในมือ 1 ถึง 2 ใบเพื่อทิ้งแล้วจั่วใหม่',
    };
  }

  const uniqueIds = [...new Set(requestedIds)];
  if (uniqueIds.length !== requestedIds.length) {
    return {
      ok: false,
      code: 'DUPLICATE_CARD_IDS',
      message: 'ไม่สามารถเลือกทิ้งไพ่ซ้ำใบเดิมได้',
    };
  }

  for (const id of uniqueIds) {
    if (!player.hand.some((c) => c.id === id)) {
      return { ok: false, code: 'CARD_NOT_IN_HAND', message: 'ไม่พบการ์ดที่เลือกในมือของคุณ' };
    }
  }

  // หากกองจั่วมีไพ่ไม่พอจำนวนที่จะจั่วใหม่ และมีกองทิ้งเดิมอยู่ ให้สับกองทิ้งเดิมเติมไว้ใต้กองจั่วก่อน
  // เพื่อไม่ให้ผู้เล่นจั่วได้ไพ่ใบที่เพิ่งทิ้งลงไปในตานั้นทันที
  if (game.drawPile.length < uniqueIds.length && game.discardPile.length > 0) {
    const reshuffledOldDiscard = shuffleArray(game.discardPile);
    game.discardPile = [];
    game.drawPile = [...reshuffledOldDiscard, ...game.drawPile];
    addActionLog(game, 'กองจั่วใกล้หมด! นำกองทิ้งมาสับเติมเป็นกองจั่วใหม่', 'system');
  }

  const discardedCards = [];
  for (const id of uniqueIds) {
    const idx = player.hand.findIndex((c) => c.id === id);
    if (idx !== -1) {
      const [removed] = player.hand.splice(idx, 1);
      game.discardPile.push(removed);
      discardedCards.push(removed);
    }
  }

  const drawnCards = [];
  for (let i = 0; i < discardedCards.length; i += 1) {
    const drawn = drawOneCard(game);
    if (drawn) {
      player.hand.push(drawn);
      drawnCards.push(drawn);
    }
  }

  game.actionsLeft -= 1;
  const discardCount = discardedCards.length;
  const drawnCount = drawnCards.length;
  const discardedNames = discardedCards.map((c) => c.name).join(', ');

  // จังหวะที่ 1: ไพ่หงายพุ่งหมุนจากมือไปลงกองทิ้ง (stagger 0.1s)
  recordCardFlight(game, {
    actionType: 'DISCARD_AND_DRAW',
    fromAnchorType: 'hand',
    fromPlayerId: player.playerId,
    toAnchorType: 'discard-pile',
    count: discardCount,
    publicCards: discardedCards,
    delayMs: 0,
    staggerMs: 100,
    durationMs: 410,
  });

  // จังหวะที่ 2: ไพ่คว่ำพุ่งจากกองจั่วกลับเข้ามือเท่าจำนวนที่ทิ้ง (พลิกหงายถ้าเป็นเรา)
  if (drawnCount > 0) {
    recordCardFlight(game, {
      actionType: 'DISCARD_AND_DRAW',
      fromAnchorType: 'draw-pile',
      toAnchorType: 'hand',
      toPlayerId: player.playerId,
      count: drawnCount,
      ownerRevealCards: drawnCards,
      revealToPlayerId: player.playerId,
      delayMs: 250 + (discardCount - 1) * 90,
      staggerMs: 100,
      durationMs: 450,
    });
  }

  addActionLog(
    game,
    `🔄 ${player.name} ทิ้งไพ่ ${discardCount} ใบ (${discardedNames}) แล้วจั่วใหม่ ${drawnCount} ใบ`,
    'action',
    {
      eventCategory: 'DISCARD_DRAW',
      actorId: player.playerId,
      actorName: player.name,
      cardName: discardedNames,
      impactText: `ทิ้งไพ่ ${discardCount} ใบ แล้วจั่วใหม่ ${drawnCount} ใบ`,
    }
  );

  handlePostActionFlow(game);
  return {
    ok: true,
    discardedCards,
    drawnCards,
    discardedCard: discardedCards[0] || null,
    drawnCard: drawnCards[0] || null,
  };
}

/**
 * Action: playDrug(cardId, targetDisorderInstanceId)
 * กินยารักษาโรคของตัวเอง -> แปะยาไว้ใน treatedBy และเปิด SIDE_EFFECT_WINDOW 10 วินาทีทันที
 */
export function playDrug(game, playerId, cardId, targetDisorderInstanceId) {
  const check = validateTurnActor(game, playerId);
  if (!check.ok) return check;
  if (game.phase !== GAME_PHASES.ACTION_PHASE || game.actionsLeft <= 0) {
    return { ok: false, code: 'NO_ACTIONS_LEFT', message: 'คุณใช้แอ็กชันครบแล้วในเทิร์นนี้' };
  }

  const { player } = check;
  if (player.statusEffects.includes(STATUS_EFFECTS.NO_DRUG_NEXT)) {
    return {
      ok: false,
      code: 'NO_DRUG_EFFECT',
      message: 'เทิร์นนี้คุณติดสถานะห้ามกินยา!',
    };
  }

  const handIdx = player.hand.findIndex((c) => c.id === cardId);
  if (handIdx === -1) {
    return { ok: false, code: 'CARD_NOT_IN_HAND', message: 'ไม่พบการ์ดยาใบนี้ในมือของคุณ' };
  }

  const drugCard = player.hand[handIdx];
  if (drugCard.type !== CARD_TYPES.DRUG) {
    return { ok: false, code: 'INVALID_CARD_TYPE', message: 'การ์ดที่เลือกไม่ใช่การ์ดยา' };
  }

  const targetDisorder = findDisorderOnPlayer(player, targetDisorderInstanceId);
  if (!targetDisorder) {
    return {
      ok: false,
      code: 'DISORDER_NOT_FOUND',
      message: 'ไม่พบการ์ดโรคเป้าหมายบนหน้าตักของคุณ',
    };
  }

  if (targetDisorder.disorderKey !== drugCard.treats) {
    return {
      ok: false,
      code: 'DRUG_MISMATCH',
      message: `${drugCard.name} ใช้รักษาโรค${targetDisorder.name}ไม่ได้`,
    };
  }

  if (targetDisorder.treatedBy !== null) {
    return {
      ok: false,
      code: 'ALREADY_TREATED',
      message: 'โรคนี้มียาแปะรักษาอยู่แล้ว',
    };
  }

  // ถอดการ์ดยาจากมือมาแปะบนโรค (เก็บ object การ์ดยาไว้ใน treatedBy)
  player.hand.splice(handIdx, 1);
  targetDisorder.treatedBy = { ...drugCard };
  game.actionsLeft -= 1;

  recordCardFlight(game, {
    actionType: 'PLAY_DRUG',
    fromAnchorType: 'hand',
    fromPlayerId: player.playerId,
    toAnchorType: 'disorder',
    toPlayerId: player.playerId,
    toDisorderInstanceId: targetDisorder.instanceId,
    count: 1,
    publicCards: [drugCard],
    durationMs: 430,
    impactEffect: 'mint-pulse',
  });

  const now = Date.now();
  const endsAt = now + game.sideEffectDurationMs;
  game.windowSeq = (game.windowSeq || 0) + 1;
  const activeWindowId = `se_win_${game.startedAt}_${game.windowSeq}`;

  clearSideEffectTimer(game);
  game.phase = GAME_PHASES.SIDE_EFFECT_WINDOW;
  game.sideEffectWindow = {
    windowId: activeWindowId,
    drugPlayerId: player.playerId,
    drugPlayerName: player.name,
    drugCard: { ...drugCard },
    targetDisorderInstanceId: targetDisorder.instanceId,
    targetDisorderName: targetDisorder.name,
    targetDisorderKey: targetDisorder.disorderKey,
    startedAt: now,
    endsAt,
    durationMs: game.sideEffectDurationMs,
    passedPlayerIds: [],
  };

  addActionLog(
    game,
    `💊 ${player.name} กิน${drugCard.name} รักษาโรค${targetDisorder.name}!`,
    'drug',
    {
      eventCategory: 'DRUG',
      actorId: player.playerId,
      actorName: player.name,
      targetId: player.playerId,
      targetName: player.name,
      cardName: drugCard.name,
      headline: `กิน${drugCard.name}!`,
      impactText: `แปะยารักษาโรค${targetDisorder.name}!`,
    }
  );

  // ตั้งเวลานับถอยหลัง 10 วินาทีบน Server พร้อมตรวจ windowId และ destroyed ป้องกัน Timer เก่าข้ามเทิร์น
  game.sideEffectTimer = setTimeout(() => {
    if (
      game.destroyed ||
      game.phase !== GAME_PHASES.SIDE_EFFECT_WINDOW ||
      game.sideEffectWindow?.windowId !== activeWindowId
    ) {
      return;
    }
    const res = closeSideEffectWindow(game, { reason: 'TIMEOUT' });
    if (res.ok && typeof game.onAutoStateChange === 'function') {
      game.onAutoStateChange(game);
    }
  }, game.sideEffectDurationMs);

  if (typeof game.sideEffectTimer.unref === 'function') {
    game.sideEffectTimer.unref();
  }

  return { ok: true, endsAt };
}

/**
 * Event ในช่วง SIDE_EFFECT_WINDOW: slapSideEffect(cardId)
 * เพื่อนที่มีการ์ดโรคตรงกับ sideEffects ของยา และคนกินยายังไม่มีโรคนั้นอยู่ตรงหน้า กดยัดโรคได้ทันที
 */
export function slapSideEffect(game, slapperPlayerId, cardId) {
  if (!game || game.phase !== GAME_PHASES.SIDE_EFFECT_WINDOW || !game.sideEffectWindow) {
    return {
      ok: false,
      code: 'WINDOW_CLOSED',
      message: 'ไม่อยู่ในช่วงยัดผลข้างเคียง หรือมีคนยัดตัดหน้าไปแล้ว!',
    };
  }

  const windowInfo = game.sideEffectWindow;
  if (Date.now() > windowInfo.endsAt) {
    closeSideEffectWindow(game, { reason: 'TIMEOUT' });
    return {
      ok: false,
      stateChanged: true,
      code: 'WINDOW_EXPIRED',
      message: 'หมดเวลาช่วงผลข้างเคียงพอดี!',
    };
  }

  if (slapperPlayerId === windowInfo.drugPlayerId) {
    return {
      ok: false,
      code: 'CANNOT_SLAP_SELF',
      message: 'ผู้ที่กินยาไม่สามารถยัดผลข้างเคียงใส่ตัวเองได้',
    };
  }

  const slapper = findPlayer(game, slapperPlayerId);
  const drugPlayer = findPlayer(game, windowInfo.drugPlayerId);
  if (!slapper || !drugPlayer) {
    return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'ไม่พบข้อมูลผู้เล่นในเกม' };
  }

  const handIdx = slapper.hand.findIndex((c) => c.id === cardId);
  if (handIdx === -1) {
    return { ok: false, code: 'CARD_NOT_IN_HAND', message: 'ไม่พบการ์ดโรคใบนี้ในมือของคุณ' };
  }

  const disorderCard = slapper.hand[handIdx];
  if (disorderCard.type !== CARD_TYPES.DISORDER) {
    return {
      ok: false,
      code: 'NOT_A_DISORDER',
      message: 'สามารถยัดได้เฉพาะการ์ดโรค (DISORDER) เท่านั้น',
    };
  }

  if (!windowInfo.drugCard.sideEffects.includes(disorderCard.disorderKey)) {
    return {
      ok: false,
      code: 'INVALID_SIDE_EFFECT',
      message: `โรค${disorderCard.name} ไม่ใช่ผลข้างเคียงของ${windowInfo.drugCard.name}`,
    };
  }

  const alreadyHasDisorder = drugPlayer.disorders.some(
    (d) => d.disorderKey === disorderCard.disorderKey
  );
  if (alreadyHasDisorder) {
    return {
      ok: false,
      code: 'DUPLICATE_DISORDER',
      message: `${drugPlayer.name} มีโรค${disorderCard.name}อยู่ตรงหน้าแล้ว ยัดซ้ำไม่ได้!`,
    };
  }

  // ย้ายการ์ดโรคจากมือคนยัด ไปวางหงายหน้าคนกินยาทันที
  slapper.hand.splice(handIdx, 1);
  game.seq += 1;
  const newDisorderSlot = {
    ...disorderCard,
    instanceId: `disorder_inst_${game.seq}`,
    treatedBy: null,
  };
  drugPlayer.disorders.push(newDisorderSlot);

  recordCardFlight(game, {
    actionType: 'SLAP_SIDE_EFFECT',
    fromAnchorType: 'hand',
    fromPlayerId: slapper.playerId,
    toAnchorType: 'disorder',
    toPlayerId: drugPlayer.playerId,
    toDisorderInstanceId: newDisorderSlot.instanceId,
    count: 1,
    publicCards: [disorderCard],
    durationMs: 380,
    impactEffect: 'crimson-slam',
  });

  const slapEvt = recordShowcaseEvent(game, {
    type: 'SLAP_SIDE_EFFECT',
    actorId: slapper.playerId,
    actorName: slapper.name,
    targetId: drugPlayer.playerId,
    targetName: drugPlayer.name,
    card: stripDisorderInstance(newDisorderSlot),
    headline: 'โดนยัดผลข้างเคียง!',
    impactText: `โดนยัดโรค${disorderCard.name} เพิ่ม!`,
  });

  addActionLog(
    game,
    `⚡ ${slapper.name} ยัดโรค${disorderCard.name} ใส่ ${drugPlayer.name}!`,
    'attack',
    {
      eventCategory: 'SLAP_SIDE_EFFECT',
      actorId: slapper.playerId,
      actorName: slapper.name,
      targetId: drugPlayer.playerId,
      targetName: drugPlayer.name,
      cardName: `โรค${disorderCard.name}`,
      headline: slapEvt.headline,
      impactText: slapEvt.impactText,
    }
  );

  // ปิดช่วง Side Effect ทันที (1 โรคต่อยา 1 เม็ด)
  closeSideEffectWindow(game, {
    reason: 'SLAPPED',
    slapperId: slapper.playerId,
    disorderKey: disorderCard.disorderKey,
  });

  return { ok: true, slappedDisorder: newDisorderSlot };
}

/**
 * Event ในช่วง SIDE_EFFECT_WINDOW: passSideEffect
 * หากเพื่อนทุกคนกดผ่านครบ ให้ปิดช่วง Side Effect ทันที
 */
export function passSideEffect(game, passerPlayerId) {
  if (!game || game.phase !== GAME_PHASES.SIDE_EFFECT_WINDOW || !game.sideEffectWindow) {
    return { ok: false, code: 'WINDOW_CLOSED', message: 'ช่วงผลข้างเคียงปิดไปแล้ว' };
  }

  const windowInfo = game.sideEffectWindow;
  if (Date.now() > windowInfo.endsAt) {
    closeSideEffectWindow(game, { reason: 'TIMEOUT' });
    return { ok: true, windowClosed: true };
  }

  if (passerPlayerId === windowInfo.drugPlayerId) {
    return { ok: false, code: 'DRUG_PLAYER_CANNOT_PASS', message: 'คนกินยาไม่ต้องกดผ่าน' };
  }

  const passer = findPlayer(game, passerPlayerId);
  if (!passer) {
    return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'ไม่พบผู้เล่นในเกม' };
  }

  if (!windowInfo.passedPlayerIds.includes(passerPlayerId)) {
    windowInfo.passedPlayerIds.push(passerPlayerId);
  }

  // นับเฉพาะเพื่อนที่ออนไลน์อยู่ เพื่อไม่ให้เกมค้างรอผู้เล่นที่เน็ตหลุดกดผ่าน
  const onlineOpponents = game.players.filter(
    (p) => p.playerId !== windowInfo.drugPlayerId && p.connected !== false
  );
  const allOnlineOpponentsPassed =
    onlineOpponents.length > 0 &&
    onlineOpponents.every((p) => windowInfo.passedPlayerIds.includes(p.playerId));

  if (allOnlineOpponentsPassed) {
    closeSideEffectWindow(game, { reason: 'ALL_PASSED' });
    return { ok: true, windowClosed: true };
  }

  return { ok: true, windowClosed: false };
}

/**
 * Action: playTherapy(cardId, targetDisorderInstanceId)
 * ใช้จิตบำบัดลบโรคของตัวเองทิ้งถาวรลง discardPile (ห้ามใช้กับ tremors) -> เช็กชนะทันที
 */
export function playTherapy(game, playerId, cardId, targetDisorderInstanceId) {
  const check = validateTurnActor(game, playerId);
  if (!check.ok) return check;
  if (game.phase !== GAME_PHASES.ACTION_PHASE || game.actionsLeft <= 0) {
    return { ok: false, code: 'NO_ACTIONS_LEFT', message: 'คุณใช้แอ็กชันครบแล้วในเทิร์นนี้' };
  }

  const { player } = check;
  const handIdx = player.hand.findIndex((c) => c.id === cardId);
  if (handIdx === -1) {
    return { ok: false, code: 'CARD_NOT_IN_HAND', message: 'ไม่พบการ์ดจิตบำบัดในมือของคุณ' };
  }

  const therapyCard = player.hand[handIdx];
  if (therapyCard.type !== CARD_TYPES.THERAPY) {
    return { ok: false, code: 'INVALID_CARD_TYPE', message: 'การ์ดที่เลือกไม่ใช่การ์ดจิตบำบัด' };
  }

  const disorderIdx = player.disorders.findIndex(
    (d) => d.instanceId === targetDisorderInstanceId || d.id === targetDisorderInstanceId
  );
  if (disorderIdx === -1) {
    return {
      ok: false,
      code: 'DISORDER_NOT_FOUND',
      message: 'ไม่พบการ์ดโรคเป้าหมายบนหน้าตักของคุณ',
    };
  }

  const targetDisorder = player.disorders[disorderIdx];
  if (targetDisorder.disorderKey === 'tremors' || targetDisorder.canTherapy === false) {
    return {
      ok: false,
      code: 'CANNOT_THERAPY_TREMORS',
      message: 'โรคตัวสั่น (Tremors) ห้ามใช้การ์ดจิตบำบัดรักษา!',
    };
  }

  // ทิ้งการ์ดบำบัดและลบการ์ดโรคลง discardPile ถาวร (รวมถึงยาที่เคยแปะอยู่ถ้ามี)
  player.hand.splice(handIdx, 1);
  const [removedDisorder] = player.disorders.splice(disorderIdx, 1);

  game.discardPile.push(therapyCard);
  if (removedDisorder.treatedBy) {
    game.discardPile.push(removedDisorder.treatedBy);
  }
  const cleanRemovedDisorder = stripDisorderInstance(removedDisorder);
  game.discardPile.push(cleanRemovedDisorder);

  game.actionsLeft -= 1;

  // จังหวะที่ 1: การ์ดจิตบำบัดพุ่งจากมือไปหาโรคพร้อมประกายสีทอง
  recordCardFlight(game, {
    actionType: 'PLAY_THERAPY',
    fromAnchorType: 'hand',
    fromPlayerId: player.playerId,
    toAnchorType: 'disorder',
    toPlayerId: player.playerId,
    toDisorderInstanceId: removedDisorder.instanceId,
    count: 1,
    publicCards: [therapyCard],
    delayMs: 0,
    durationMs: 380,
    impactEffect: 'gold-sparkle',
  });

  // จังหวะที่ 2: การ์ดโรคใบนั้นลอยขึ้นแล้วหมุนปลิวไปลงกองทิ้ง
  recordCardFlight(game, {
    actionType: 'PLAY_THERAPY',
    fromAnchorType: 'disorder',
    fromPlayerId: player.playerId,
    fromDisorderInstanceId: removedDisorder.instanceId,
    toAnchorType: 'discard-pile',
    count: 1,
    publicCards: [cleanRemovedDisorder],
    delayMs: 250,
    durationMs: 500,
    highArc: true,
  });

  const therapyEvt = recordShowcaseEvent(game, {
    type: 'THERAPY',
    actorId: player.playerId,
    actorName: player.name,
    targetId: player.playerId,
    targetName: player.name,
    card: therapyCard,
    headline: 'จิตบำบัดสำเร็จ!',
    impactText: `รักษาโรค${removedDisorder.name} หายขาดถาวร!`,
  });

  addActionLog(
    game,
    `💚 ${player.name} ใช้จิตบำบัดรักษาโรค${removedDisorder.name} หายขาดถาวร!`,
    'therapy',
    {
      eventCategory: 'THERAPY',
      actorId: player.playerId,
      actorName: player.name,
      targetId: player.playerId,
      targetName: player.name,
      cardName: therapyCard.name,
      headline: therapyEvt.headline,
      impactText: therapyEvt.impactText,
    }
  );

  // เช็กชนะทันที
  if (checkAndHandleWin(game, player)) {
    return { ok: true, won: true };
  }

  handlePostActionFlow(game);
  return { ok: true, won: false };
}

/**
 * Action: playEpisode(cardId, targetPlayerId)
 * ใช้ได้เมื่อเพื่อนมีโรคตรง targetDisorder ที่ยังไม่ถูกแปะยา -> ทำงานตาม effectKey ทันที
 */
export function playEpisode(game, playerId, cardId, targetPlayerId) {
  const check = validateTurnActor(game, playerId);
  if (!check.ok) return check;
  if (game.phase !== GAME_PHASES.ACTION_PHASE || game.actionsLeft <= 0) {
    return { ok: false, code: 'NO_ACTIONS_LEFT', message: 'คุณใช้แอ็กชันครบแล้วในเทิร์นนี้' };
  }

  const { player } = check;
  if (!targetPlayerId || targetPlayerId === playerId) {
    return { ok: false, code: 'INVALID_TARGET', message: 'ต้องเลือกโจมตีผู้เล่นคนอื่นเท่านั้น' };
  }

  const targetPlayer = findPlayer(game, targetPlayerId);
  if (!targetPlayer) {
    return { ok: false, code: 'TARGET_NOT_FOUND', message: 'ไม่พบผู้เล่นเป้าหมายในห้อง' };
  }

  const handIdx = player.hand.findIndex((c) => c.id === cardId);
  if (handIdx === -1) {
    return { ok: false, code: 'CARD_NOT_IN_HAND', message: 'ไม่พบการ์ดอาการกำเริบในมือของคุณ' };
  }

  const episodeCard = player.hand[handIdx];
  if (episodeCard.type !== CARD_TYPES.EPISODE) {
    return {
      ok: false,
      code: 'INVALID_CARD_TYPE',
      message: 'การ์ดที่เลือกไม่ใช่การ์ดอาการกำเริบ (EPISODE)',
    };
  }

  const matchingActiveDisorder = targetPlayer.disorders.find(
    (d) => d.disorderKey === episodeCard.targetDisorder && d.treatedBy === null
  );
  if (!matchingActiveDisorder) {
    const disorderName =
      DISORDERS_META[episodeCard.targetDisorder]?.name || episodeCard.targetDisorder;
    return {
      ok: false,
      code: 'TARGET_DISORDER_NOT_ACTIVE',
      message: `${targetPlayer.name} ไม่มีโรค${disorderName}ที่ยังไม่ได้รักษา`,
    };
  }

  // ทิ้งการ์ด Episode ลงกองทิ้งก่อนประมวลผลเอฟเฟกต์ (สำคัญมากสำหรับ swap_hands / steal_1_random)
  player.hand.splice(handIdx, 1);
  game.discardPile.push(episodeCard);
  game.actionsLeft -= 1;

  // การ์ดอาการกำเริบพุ่งจากมือผู้ฟาดไปยังเป้าหมาย/กองทิ้ง
  recordCardFlight(game, {
    actionType: 'PLAY_EPISODE_CAST',
    fromAnchorType: 'hand',
    fromPlayerId: player.playerId,
    toAnchorType: 'discard-pile',
    count: 1,
    publicCards: [episodeCard],
    delayMs: 0,
    durationMs: 360,
  });

  const disorderLabel =
    DISORDERS_META[episodeCard.targetDisorder]?.name || episodeCard.name;
  const episodeHeadline = `${disorderLabel}กำเริบ!`;
  let effectSummary = '';
  let impactText = '';

  switch (episodeCard.effectKey) {
    // 1. ซึมเศร้ากำเริบ (Patch v2): ข้ามเทิร์นหน้า + จั่วไพ่ปลอบใจฟรี 1 ใบ
    case 'skip_turn_draw_1': {
      if (!targetPlayer.statusEffects.includes(STATUS_EFFECTS.SKIP_TURN)) {
        targetPlayer.statusEffects.push(STATUS_EFFECTS.SKIP_TURN);
      }
      targetPlayer.skipTurnInflictedBy = {
        playerId: player.playerId,
        name: player.name,
      };
      const consolationCard = drawOneCard(game);
      if (consolationCard) {
        targetPlayer.hand.push(consolationCard);
        recordCardFlight(game, {
          actionType: 'PLAY_EPISODE',
          fromAnchorType: 'draw-pile',
          toAnchorType: 'hand',
          toPlayerId: targetPlayer.playerId,
          count: 1,
          ownerRevealCards: [consolationCard],
          revealToPlayerId: targetPlayer.playerId,
          delayMs: 180,
          durationMs: 460,
        });
        effectSummary = `${targetPlayer.name} ต้องข้ามเทิร์นหน้า แต่ได้จั่วไพ่ปลอบใจฟรี 1 ใบ!`;
        impactText = 'ข้ามเทิร์นหน้า! (ได้จั่วไพ่ปลอบใจฟรี 1 ใบ)';
      } else {
        effectSummary = `${targetPlayer.name} ต้องข้ามเทิร์นหน้า! (ไม่มีไพ่เหลือในกองให้จั่วปลอบใจ)`;
        impactText = 'ข้ามเทิร์นหน้า! (กองจั่วหมด)';
      }
      break;
    }

    case 'skip_turn': {
      if (!targetPlayer.statusEffects.includes(STATUS_EFFECTS.SKIP_TURN)) {
        targetPlayer.statusEffects.push(STATUS_EFFECTS.SKIP_TURN);
      }
      targetPlayer.skipTurnInflictedBy = {
        playerId: player.playerId,
        name: player.name,
      };
      effectSummary = `${targetPlayer.name} ต้องข้ามเทิร์นหน้า!`;
      impactText = 'ข้ามเทิร์นหน้า!';
      break;
    }

    // 2. ติดพนันกำเริบ (คงเดิม): สุ่มทิ้งไพ่ในมือ 2 ใบ
    case 'discard_2_random': {
      const count = Math.min(2, targetPlayer.hand.length);
      const droppedCards = [];
      for (let i = 0; i < count; i += 1) {
        const randIdx = Math.floor(Math.random() * targetPlayer.hand.length);
        const [dropped] = targetPlayer.hand.splice(randIdx, 1);
        game.discardPile.push(dropped);
        droppedCards.push(dropped);
      }
      if (droppedCards.length > 0) {
        recordCardFlight(game, {
          actionType: 'PLAY_EPISODE',
          fromAnchorType: 'hand',
          fromPlayerId: targetPlayer.playerId,
          toAnchorType: 'discard-pile',
          count: droppedCards.length,
          publicCards: droppedCards,
          delayMs: 170,
          staggerMs: 95,
          durationMs: 430,
        });
      }
      effectSummary = `${targetPlayer.name} ถูกสุ่มทิ้งไพ่ ${count} ใบ!`;
      impactText =
        count > 0 ? `โดนสุ่มทิ้งไพ่ ${count} ใบ!` : 'มือว่าง! ไม่มีไพ่ให้สุ่มทิ้ง!';
      break;
    }

    // 3. วิตกกังวลกำเริบ (Patch v2): สุ่มทิ้งยาในมือสูงสุด 2 ใบ (ถ้าไม่มียา สุ่มทิ้งไพ่ 1 ใบแทน)
    case 'discard_up_to_2_drugs': {
      const hasAnyDrug = targetPlayer.hand.some((c) => c.type === CARD_TYPES.DRUG);
      if (hasAnyDrug) {
        const droppedDrugCards = [];
        for (let i = 0; i < 2; i += 1) {
          const drugIndices = targetPlayer.hand
            .map((c, idx) => (c.type === CARD_TYPES.DRUG ? idx : -1))
            .filter((idx) => idx !== -1);
          if (drugIndices.length === 0) break;
          const pickIdx = drugIndices[Math.floor(Math.random() * drugIndices.length)];
          const [droppedDrug] = targetPlayer.hand.splice(pickIdx, 1);
          game.discardPile.push(droppedDrug);
          droppedDrugCards.push(droppedDrug);
        }
        if (droppedDrugCards.length > 0) {
          recordCardFlight(game, {
            actionType: 'PLAY_EPISODE',
            fromAnchorType: 'hand',
            fromPlayerId: targetPlayer.playerId,
            toAnchorType: 'discard-pile',
            count: droppedDrugCards.length,
            publicCards: droppedDrugCards,
            delayMs: 170,
            staggerMs: 95,
            durationMs: 430,
          });
        }
        effectSummary = `${targetPlayer.name} ถูกสุ่มทิ้งการ์ดยาในมือ ${droppedDrugCards.length} ใบ!`;
        impactText = `โดนสุ่มทิ้งการ์ดยาในมือ ${droppedDrugCards.length} ใบ!`;
      } else if (targetPlayer.hand.length > 0) {
        const randIdx = Math.floor(Math.random() * targetPlayer.hand.length);
        const [droppedFallback] = targetPlayer.hand.splice(randIdx, 1);
        game.discardPile.push(droppedFallback);
        recordCardFlight(game, {
          actionType: 'PLAY_EPISODE',
          fromAnchorType: 'hand',
          fromPlayerId: targetPlayer.playerId,
          toAnchorType: 'discard-pile',
          count: 1,
          publicCards: [droppedFallback],
          delayMs: 170,
          durationMs: 430,
        });
        effectSummary = `${targetPlayer.name} ไม่มียาในมือ จึงถูกสุ่มทิ้งไพ่ 1 ใบแทน!`;
        impactText = 'ไม่มียาในมือ! โดนสุ่มทิ้งไพ่ 1 ใบแทน!';
      } else {
        effectSummary = `${targetPlayer.name} ไม่มีไพ่ในมือให้สุ่มทิ้ง!`;
        impactText = 'มือว่าง! ไม่มีไพ่ในมือให้สุ่มทิ้ง!';
      }
      break;
    }

    // 4. หวาดระแวงกำเริบ (คงเดิม): ไพ่คว่ำ 1 ใบลอยจากมือคนโดนไปเข้ามือคนฟาด (ไม่เปิดหน้าไพ่กันโกง!)
    case 'steal_1_random': {
      if (targetPlayer.hand.length > 0) {
        const randIdx = Math.floor(Math.random() * targetPlayer.hand.length);
        const [stolen] = targetPlayer.hand.splice(randIdx, 1);
        player.hand.push(stolen);
        recordCardFlight(game, {
          actionType: 'PLAY_EPISODE',
          fromAnchorType: 'hand',
          fromPlayerId: targetPlayer.playerId,
          toAnchorType: 'hand',
          toPlayerId: player.playerId,
          count: 1,
          delayMs: 180,
          durationMs: 520,
        });
        effectSummary = `ขโมยไพ่แบบสุ่ม 1 ใบจากมือ ${targetPlayer.name}!`;
        impactText = 'โดนสุ่มขโมยไพ่ในมือ 1 ใบ!';
      } else {
        effectSummary = `${targetPlayer.name} ไม่มีไพ่ในมือให้ขโมย!`;
        impactText = 'มือว่าง! ไม่มีไพ่ในมือให้ขโมย!';
      }
      break;
    }

    // 5. คลุ้มคลั่งกำเริบ (Patch v2): ฝูงไพ่ N ใบพุ่งรัวลงกองทิ้ง แล้วฝูงไพ่ใหม่ N ใบพุ่งรัวจากกองจั่วกลับเข้ามือ
    case 'redraw_hand': {
      const countToRedraw = targetPlayer.hand.length;
      if (countToRedraw === 0) {
        effectSummary = `${targetPlayer.name} ไม่มีไพ่ในมือให้ทิ้งและจั่วใหม่!`;
        impactText = 'เป้าหมายไม่มีไพ่ในมือ! (0 ใบ)';
      } else {
        const dumpedHand = targetPlayer.hand.splice(0, countToRedraw);
        game.discardPile.push(...dumpedHand);

        recordCardFlight(game, {
          actionType: 'PLAY_EPISODE',
          fromAnchorType: 'hand',
          fromPlayerId: targetPlayer.playerId,
          toAnchorType: 'discard-pile',
          count: dumpedHand.length,
          publicCards: dumpedHand,
          delayMs: 160,
          staggerMs: 55,
          durationMs: 390,
        });

        const redrawnCards = [];
        for (let i = 0; i < countToRedraw; i += 1) {
          const drawn = drawOneCard(game);
          if (drawn) {
            targetPlayer.hand.push(drawn);
            redrawnCards.push(drawn);
          }
        }
        if (redrawnCards.length > 0) {
          recordCardFlight(game, {
            actionType: 'PLAY_EPISODE',
            fromAnchorType: 'draw-pile',
            toAnchorType: 'hand',
            toPlayerId: targetPlayer.playerId,
            count: redrawnCards.length,
            ownerRevealCards: redrawnCards,
            revealToPlayerId: targetPlayer.playerId,
            delayMs: 360 + dumpedHand.length * 42,
            staggerMs: 55,
            durationMs: 420,
          });
        }
        effectSummary = `${targetPlayer.name} ถูกบังคับทิ้งไพ่ทั้งมือแล้วจั่วใหม่ ${redrawnCards.length} ใบ!`;
        impactText = `แผนพัง! โดนบังคับทิ้งไพ่ทั้งมือแล้วจั่วใหม่ ${redrawnCards.length} ใบ!`;
      }
      break;
    }

    // 6. ตัวสั่นกำเริบ (คงเดิม): สุ่มทิ้งไพ่ 1 ใบ + ตาหน้าห้ามกินยา
    case 'drop_1_and_no_drug': {
      let droppedCount = 0;
      if (targetPlayer.hand.length > 0) {
        const randIdx = Math.floor(Math.random() * targetPlayer.hand.length);
        const [dropped] = targetPlayer.hand.splice(randIdx, 1);
        game.discardPile.push(dropped);
        droppedCount = 1;
        recordCardFlight(game, {
          actionType: 'PLAY_EPISODE',
          fromAnchorType: 'hand',
          fromPlayerId: targetPlayer.playerId,
          toAnchorType: 'discard-pile',
          count: 1,
          publicCards: [dropped],
          delayMs: 170,
          durationMs: 430,
        });
      }
      if (!targetPlayer.statusEffects.includes(STATUS_EFFECTS.NO_DRUG_NEXT)) {
        targetPlayer.statusEffects.push(STATUS_EFFECTS.NO_DRUG_NEXT);
      }
      effectSummary = `${targetPlayer.name} เสียไพ่สุ่ม ${droppedCount} ใบ และตาหน้าห้ามกินยา!`;
      impactText =
        droppedCount > 0
          ? 'โดนสุ่มทิ้งไพ่ 1 ใบ + ตาหน้าห้ามกินยา!'
          : 'ตาหน้าห้ามกินยา! (ไม่มีไพ่ให้สุ่มทิ้ง)';
      break;
    }

    // 7. คลั่งผอมกำเริบ (Patch v2): บังคับทิ้งการ์ดบำบัด 1 ใบ (ถ้าไม่มี สุ่มทิ้งไพ่สูงสุด 2 ใบแทน)
    case 'discard_therapy_or_2': {
      const therapyIdx = targetPlayer.hand.findIndex(
        (c) => c.type === CARD_TYPES.THERAPY
      );
      if (therapyIdx !== -1) {
        const [droppedTherapy] = targetPlayer.hand.splice(therapyIdx, 1);
        game.discardPile.push(droppedTherapy);
        recordCardFlight(game, {
          actionType: 'PLAY_EPISODE',
          fromAnchorType: 'hand',
          fromPlayerId: targetPlayer.playerId,
          toAnchorType: 'discard-pile',
          count: 1,
          publicCards: [droppedTherapy],
          delayMs: 170,
          durationMs: 430,
        });
        effectSummary = `${targetPlayer.name} ถูกบังคับทิ้งการ์ดจิตบำบัด 1 ใบ!`;
        impactText = 'เสียการ์ดจิตบำบัดในมือ 1 ใบ!';
      } else {
        const count = Math.min(2, targetPlayer.hand.length);
        const droppedCards = [];
        for (let i = 0; i < count; i += 1) {
          const randIdx = Math.floor(Math.random() * targetPlayer.hand.length);
          const [dropped] = targetPlayer.hand.splice(randIdx, 1);
          game.discardPile.push(dropped);
          droppedCards.push(dropped);
        }
        if (droppedCards.length > 0) {
          recordCardFlight(game, {
            actionType: 'PLAY_EPISODE',
            fromAnchorType: 'hand',
            fromPlayerId: targetPlayer.playerId,
            toAnchorType: 'discard-pile',
            count: droppedCards.length,
            publicCards: droppedCards,
            delayMs: 170,
            staggerMs: 95,
            durationMs: 430,
          });
        }
        effectSummary =
          count > 0
            ? `${targetPlayer.name} ไม่มีการ์ดบำบัด จึงถูกสุ่มทิ้งไพ่ ${count} ใบแทน!`
            : `${targetPlayer.name} ไม่มีการ์ดบำบัดและไม่มีไพ่ในมือให้ทิ้ง!`;
        impactText =
          count > 0
            ? `ไม่มีการ์ดบำบัด! โดนสุ่มทิ้งไพ่ ${count} ใบแทน!`
            : 'ไม่มีการ์ดบำบัด และมือว่างเปล่า!';
      }
      break;
    }

    // 8. นกเขาไม่ขันกำเริบ (Patch v2): หมดแรง! ตาหน้าเหลือแค่ 1 Action
    case 'reduce_action_next': {
      if (!targetPlayer.statusEffects.includes(STATUS_EFFECTS.REDUCE_ACTION_NEXT)) {
        targetPlayer.statusEffects.push(STATUS_EFFECTS.REDUCE_ACTION_NEXT);
      }
      effectSummary = `${targetPlayer.name} หมดแรง! เทิร์นหน้าเหลือแค่ 1 Action!`;
      impactText = 'หมดแรง! ตาหน้าเหลือแค่ 1 Action!';
      break;
    }

    default:
      effectSummary = `ส่งผลใส่ ${targetPlayer.name}!`;
      impactText = 'เกิดอาการกำเริบ!';
  }

  const epEvt = recordShowcaseEvent(game, {
    type: 'EPISODE',
    actorId: player.playerId,
    actorName: player.name,
    targetId: targetPlayer.playerId,
    targetName: targetPlayer.name,
    card: episodeCard,
    headline: episodeHeadline,
    impactText,
  });

  addActionLog(
    game,
    `💀 ${player.name} ใช้${episodeCard.name} ใส่ ${targetPlayer.name} — ${effectSummary}`,
    'attack',
    {
      eventCategory: 'EPISODE',
      actorId: player.playerId,
      actorName: player.name,
      targetId: targetPlayer.playerId,
      targetName: targetPlayer.name,
      cardName: episodeCard.name,
      headline: epEvt.headline,
      impactText: epEvt.impactText,
    }
  );

  handlePostActionFlow(game);
  return { ok: true, effectKey: episodeCard.effectKey };
}

/**
 * Action: playRelapse(cardId, targetPlayerId, targetDisorderInstanceId)
 * ถอดยาออกจากโรคที่เพื่อนแปะไว้ (ทิ้งยาลง discardPile) ให้โรคกลับมาป่วยใหม่
 */
export function playRelapse(game, playerId, cardId, targetPlayerId, targetDisorderInstanceId) {
  const check = validateTurnActor(game, playerId);
  if (!check.ok) return check;
  if (game.phase !== GAME_PHASES.ACTION_PHASE || game.actionsLeft <= 0) {
    return { ok: false, code: 'NO_ACTIONS_LEFT', message: 'คุณใช้แอ็กชันครบแล้วในเทิร์นนี้' };
  }

  const { player } = check;
  if (!targetPlayerId || targetPlayerId === playerId) {
    return { ok: false, code: 'INVALID_TARGET', message: 'ต้องใช้ใส่ผู้เล่นคนอื่นเท่านั้น' };
  }

  const targetPlayer = findPlayer(game, targetPlayerId);
  if (!targetPlayer) {
    return { ok: false, code: 'TARGET_NOT_FOUND', message: 'ไม่พบผู้เล่นเป้าหมาย' };
  }

  const handIdx = player.hand.findIndex((c) => c.id === cardId);
  if (handIdx === -1) {
    return { ok: false, code: 'CARD_NOT_IN_HAND', message: 'ไม่พบการ์ดอาการทรุดในมือของคุณ' };
  }

  const relapseCard = player.hand[handIdx];
  if (relapseCard.type !== CARD_TYPES.RELAPSE) {
    return { ok: false, code: 'INVALID_CARD_TYPE', message: 'การ์ดที่เลือกไม่ใช่การ์ดอาการทรุด' };
  }

  const targetDisorder = findDisorderOnPlayer(targetPlayer, targetDisorderInstanceId);
  if (!targetDisorder) {
    return { ok: false, code: 'DISORDER_NOT_FOUND', message: 'ไม่พบโรคเป้าหมายบนหน้าตักเพื่อน' };
  }

  if (targetDisorder.treatedBy === null) {
    return {
      ok: false,
      code: 'DISORDER_NOT_TREATED',
      message: `โรค${targetDisorder.name}ของ ${targetPlayer.name} ยังไม่ได้แปะยารักษา`,
    };
  }

  // ถอดยาออกจากโรค ทิ้งทั้งการ์ดอาการทรุดและยาลง discardPile
  player.hand.splice(handIdx, 1);
  const removedDrug = targetDisorder.treatedBy;
  targetDisorder.treatedBy = null;

  game.discardPile.push(relapseCard);
  game.discardPile.push(removedDrug);
  game.actionsLeft -= 1;

  recordCardFlight(game, {
    actionType: 'PLAY_RELAPSE_CAST',
    fromAnchorType: 'hand',
    fromPlayerId: player.playerId,
    toAnchorType: 'disorder',
    toPlayerId: targetPlayer.playerId,
    toDisorderInstanceId: targetDisorder.instanceId,
    count: 1,
    publicCards: [relapseCard],
    delayMs: 0,
    durationMs: 360,
  });

  // การ์ดยาเด้งลอยโค้งสูงออกจากโรคเป้าหมายแล้วหมุนตกลงกองทิ้ง
  recordCardFlight(game, {
    actionType: 'PLAY_RELAPSE',
    fromAnchorType: 'disorder',
    fromPlayerId: targetPlayer.playerId,
    fromDisorderInstanceId: targetDisorder.instanceId,
    toAnchorType: 'discard-pile',
    count: 1,
    publicCards: [removedDrug],
    delayMs: 170,
    durationMs: 530,
    highArc: true,
  });

  const relapseEvt = recordShowcaseEvent(game, {
    type: 'RELAPSE',
    actorId: player.playerId,
    actorName: player.name,
    targetId: targetPlayer.playerId,
    targetName: targetPlayer.name,
    card: relapseCard,
    headline: 'อาการทรุด! กระชากยาหลุด!',
    impactText: `ยาหลุด! โรค${targetDisorder.name} กลับมาป่วยใหม่!`,
  });

  addActionLog(
    game,
    `🔄 ${player.name} ใช้อาการทรุด ถอด${removedDrug.name}ออกจากโรค${targetDisorder.name}ของ ${targetPlayer.name}!`,
    'attack',
    {
      eventCategory: 'RELAPSE',
      actorId: player.playerId,
      actorName: player.name,
      targetId: targetPlayer.playerId,
      targetName: targetPlayer.name,
      cardName: relapseCard.name,
      headline: relapseEvt.headline,
      impactText: relapseEvt.impactText,
    }
  );

  handlePostActionFlow(game);
  return { ok: true, removedDrug };
}

/**
 * Action: playMisdiagnosis(cardId, myDisorderInstanceId, targetPlayerId, targetDisorderInstanceId)
 * สลับโรคที่ยังไม่ได้รักษากัน โดยเช็กก่อนว่าหลังสลับแล้วทั้งคู่ต้องไม่มีโรคซ้ำชื่อเดิม
 */
export function playMisdiagnosis(
  game,
  playerId,
  cardId,
  myDisorderInstanceId,
  targetPlayerId,
  targetDisorderInstanceId
) {
  const check = validateTurnActor(game, playerId);
  if (!check.ok) return check;
  if (game.phase !== GAME_PHASES.ACTION_PHASE || game.actionsLeft <= 0) {
    return { ok: false, code: 'NO_ACTIONS_LEFT', message: 'คุณใช้แอ็กชันครบแล้วในเทิร์นนี้' };
  }

  const { player } = check;
  if (!targetPlayerId || targetPlayerId === playerId) {
    return { ok: false, code: 'INVALID_TARGET', message: 'ต้องสลับโรคกับผู้เล่นคนอื่นเท่านั้น' };
  }

  const targetPlayer = findPlayer(game, targetPlayerId);
  if (!targetPlayer) {
    return { ok: false, code: 'TARGET_NOT_FOUND', message: 'ไม่พบผู้เล่นเป้าหมาย' };
  }

  const handIdx = player.hand.findIndex((c) => c.id === cardId);
  if (handIdx === -1) {
    return {
      ok: false,
      code: 'CARD_NOT_IN_HAND',
      message: 'ไม่พบการ์ดวินิจฉัยผิดพลาดในมือของคุณ',
    };
  }

  const misdiagnosisCard = player.hand[handIdx];
  if (misdiagnosisCard.type !== CARD_TYPES.MISDIAGNOSIS) {
    return {
      ok: false,
      code: 'INVALID_CARD_TYPE',
      message: 'การ์ดที่เลือกไม่ใช่การ์ดวินิจฉัยผิดพลาด',
    };
  }

  // เช็กภาพรวมก่อนว่ามีคู่โรคที่ยังไม่ได้แปะยาและสลับได้โดยไม่ซ้ำเดิมหรือไม่ (หากไม่มี ไม่เสียการ์ดและไม่เสีย Action)
  const myUntreatedList = player.disorders.filter((d) => d.treatedBy === null);
  if (myUntreatedList.length === 0) {
    return {
      ok: false,
      code: 'NO_UNTREATED_SELF',
      message: 'คุณไม่มีโรคที่ยังไม่ได้แปะยาสำหรับนำไปสลับ',
    };
  }

  const myIdx = player.disorders.findIndex(
    (d) => d.instanceId === myDisorderInstanceId || d.id === myDisorderInstanceId
  );
  if (myIdx === -1) {
    return { ok: false, code: 'MY_DISORDER_NOT_FOUND', message: 'ไม่พบโรคของคุณที่เลือกสลับ' };
  }

  const theirIdx = targetPlayer.disorders.findIndex(
    (d) => d.instanceId === targetDisorderInstanceId || d.id === targetDisorderInstanceId
  );
  if (theirIdx === -1) {
    return {
      ok: false,
      code: 'TARGET_DISORDER_NOT_FOUND',
      message: 'ไม่พบโรคของเพื่อนที่เลือกสลับ',
    };
  }

  const myDisorder = player.disorders[myIdx];
  const theirDisorder = targetPlayer.disorders[theirIdx];

  if (myDisorder.treatedBy !== null) {
    return {
      ok: false,
      code: 'MY_DISORDER_ALREADY_TREATED',
      message: 'ไม่สามารถสลับโรคของคุณที่แปะยารักษาไว้แล้วได้',
    };
  }

  if (theirDisorder.treatedBy !== null) {
    return {
      ok: false,
      code: 'TARGET_DISORDER_ALREADY_TREATED',
      message: 'ไม่สามารถสลับโรคของเพื่อนที่แปะยารักษาไว้แล้วได้',
    };
  }

  if (myDisorder.disorderKey === theirDisorder.disorderKey) {
    return {
      ok: false,
      code: 'SAME_DISORDER_KEY',
      message: 'ไม่สามารถสลับโรคชนิดเดียวกันได้',
    };
  }

  // เช็กว่าหลังสลับแล้ว ทั้งสองฝ่ายต้องไม่มีโรคซ้ำชื่อเดิมบนหน้าตัก (รวมโรคที่แปะยาไว้แล้วด้วย)
  const myRemainingKeys = new Set(
    player.disorders.filter((_, idx) => idx !== myIdx).map((d) => d.disorderKey)
  );
  const theirRemainingKeys = new Set(
    targetPlayer.disorders.filter((_, idx) => idx !== theirIdx).map((d) => d.disorderKey)
  );

  if (myRemainingKeys.has(theirDisorder.disorderKey)) {
    return {
      ok: false,
      code: 'WOULD_DUPLICATE_SELF',
      message: `สลับไม่ได้ เพราะคุณมีโรค${theirDisorder.name}อยู่บนหน้าตักแล้ว`,
    };
  }

  if (theirRemainingKeys.has(myDisorder.disorderKey)) {
    return {
      ok: false,
      code: 'WOULD_DUPLICATE_TARGET',
      message: `สลับไม่ได้ เพราะ ${targetPlayer.name} มีโรค${myDisorder.name}อยู่บนหน้าตักแล้ว`,
    };
  }

  // ดำเนินการสลับโรคและทิ้งการ์ดลง discardPile
  player.hand.splice(handIdx, 1);
  game.discardPile.push(misdiagnosisCard);

  player.disorders[myIdx] = theirDisorder;
  targetPlayer.disorders[theirIdx] = myDisorder;
  game.actionsLeft -= 1;

  recordCardFlight(game, {
    actionType: 'PLAY_MISDIAGNOSIS_CAST',
    fromAnchorType: 'hand',
    fromPlayerId: player.playerId,
    toAnchorType: 'discard-pile',
    count: 1,
    publicCards: [misdiagnosisCard],
    delayMs: 0,
    durationMs: 350,
  });

  // การ์ดโรค 2 ใบลอยขึ้นแล้วบินโค้งสวนทางกันพร้อมกัน (คนละฝั่งโค้งเป็นรูปตัว X)
  recordCardFlight(game, {
    actionType: 'PLAY_MISDIAGNOSIS',
    fromAnchorType: 'disorder',
    fromPlayerId: player.playerId,
    fromDisorderInstanceId: myDisorder.instanceId,
    toAnchorType: 'disorder',
    toPlayerId: targetPlayer.playerId,
    toDisorderInstanceId: myDisorder.instanceId,
    count: 1,
    publicCards: [myDisorder],
    delayMs: 90,
    durationMs: 580,
    arcSign: 1,
  });

  recordCardFlight(game, {
    actionType: 'PLAY_MISDIAGNOSIS',
    fromAnchorType: 'disorder',
    fromPlayerId: targetPlayer.playerId,
    fromDisorderInstanceId: theirDisorder.instanceId,
    toAnchorType: 'disorder',
    toPlayerId: player.playerId,
    toDisorderInstanceId: theirDisorder.instanceId,
    count: 1,
    publicCards: [theirDisorder],
    delayMs: 90,
    durationMs: 580,
    arcSign: -1,
  });

  const misEvt = recordShowcaseEvent(game, {
    type: 'MISDIAGNOSIS',
    actorId: player.playerId,
    actorName: player.name,
    targetId: targetPlayer.playerId,
    targetName: targetPlayer.name,
    card: misdiagnosisCard,
    headline: 'วินิจฉัยผิดพลาด!',
    impactText: `สลับโรค${myDisorder.name} กับ โรค${theirDisorder.name}!`,
  });

  addActionLog(
    game,
    `🔀 ${player.name} ใช้วินิจฉัยผิดพลาด สลับโรค${myDisorder.name} กับโรค${theirDisorder.name}ของ ${targetPlayer.name}!`,
    'attack',
    {
      eventCategory: 'MISDIAGNOSIS',
      actorId: player.playerId,
      actorName: player.name,
      targetId: targetPlayer.playerId,
      targetName: targetPlayer.name,
      cardName: misdiagnosisCard.name,
      headline: misEvt.headline,
      impactText: misEvt.impactText,
    }
  );

  handlePostActionFlow(game);
  return { ok: true };
}

/**
 * ทิ้งไพ่ส่วนเกินเมื่อไพ่ในมือเกิน 6 ใบ (ไม่เสีย action ใช้ได้เฉพาะตอนไพ่ในมือ > 6)
 */
export function discardExcessCards(game, playerId, cardIdsInput) {
  const check = validateTurnActor(game, playerId);
  if (!check.ok) return check;

  const { player } = check;
  if (player.hand.length <= MAX_HAND_SIZE) {
    return {
      ok: false,
      code: 'HAND_NOT_OVER_LIMIT',
      message: 'ไพ่ในมือของคุณไม่ได้เกิน 6 ใบ',
    };
  }

  const cardIds = Array.isArray(cardIdsInput) ? cardIdsInput : [cardIdsInput].filter(Boolean);
  if (cardIds.length === 0) {
    return { ok: false, code: 'NO_CARDS_SELECTED', message: 'กรุณาเลือกไพ่ที่ต้องการทิ้ง' };
  }

  const excessAllowed = player.hand.length - MAX_HAND_SIZE;
  if (cardIds.length > excessAllowed) {
    return {
      ok: false,
      code: 'TOO_MANY_CARDS',
      message: `ทิ้งส่วนเกินได้สูงสุด ${excessAllowed} ใบเท่านั้น`,
    };
  }

  // ตรวจสอบว่าการ์ดทุกใบอยู่ในมือครบก่อนลบจริง
  const uniqueIds = [...new Set(cardIds)];
  if (uniqueIds.length !== cardIds.length) {
    return { ok: false, code: 'DUPLICATE_CARD_IDS', message: 'เลือกไพ่ซ้ำกันไม่ได้' };
  }
  for (const id of uniqueIds) {
    if (!player.hand.some((c) => c.id === id)) {
      return { ok: false, code: 'CARD_NOT_IN_HAND', message: 'ไม่พบไพ่ที่เลือกในมือของคุณ' };
    }
  }

  const discardedNames = [];
  const discardedCardObjs = [];
  for (const id of uniqueIds) {
    const idx = player.hand.findIndex((c) => c.id === id);
    const [removed] = player.hand.splice(idx, 1);
    game.discardPile.push(removed);
    discardedNames.push(removed.name);
    discardedCardObjs.push(removed);
  }

  if (discardedCardObjs.length > 0) {
    recordCardFlight(game, {
      actionType: 'DISCARD_EXCESS',
      fromAnchorType: 'hand',
      fromPlayerId: player.playerId,
      toAnchorType: 'discard-pile',
      count: discardedCardObjs.length,
      publicCards: discardedCardObjs,
      staggerMs: 90,
      durationMs: 420,
    });
  }

  addActionLog(
    game,
    `${player.name} ทิ้งไพ่ส่วนเกิน: ${discardedNames.join(', ')}`,
    'info'
  );

  // หากเคยใช้แอ็กชันหมดแล้ว (DISCARD_LIMIT) และทิ้งจนเหลือ <= 6 ใบ ให้จบเทิร์นทันที
  if (player.hand.length <= MAX_HAND_SIZE) {
    if (game.actionsLeft <= 0) {
      advanceToNextTurn(game);
    } else {
      game.phase = GAME_PHASES.ACTION_PHASE;
    }
  }

  return {
    ok: true,
    remainingExcess: Math.max(0, player.hand.length - MAX_HAND_SIZE),
  };
}

/**
 * Action: endTurn - จบเทิร์นก่อน action หมดได้
 * แต่ถ้าไพ่ในมือเกิน 6 ใบ ต้องบังคับเลือกทิ้งให้เหลือไม่เกิน 6 ใบก่อน
 */
export function endTurn(
  game,
  playerId,
  optionalDiscardCardIds = null,
  expectedTurnNumber = null
) {
  const check = validateTurnActor(game, playerId);
  if (!check.ok) return check;

  // ป้องกันการกดปุ่มจบเทิร์นเบิ้ล 2 ครั้งติดกันแล้วเผลอข้ามเทิร์นถัดไปของตัวเอง (เช่น กรณีห้อง 2 คนที่เพื่อนติด skip_turn)
  if (
    typeof expectedTurnNumber === 'number' &&
    expectedTurnNumber !== game.turnNumber
  ) {
    return {
      ok: false,
      code: 'STALE_TURN_ACTION',
      message: 'เทิร์นนี้ถูกดำเนินการไปแล้ว',
    };
  }

  const { player } = check;

  // รองรับกรณีส่งรายการไพ่ที่จะทิ้งส่วนเกินมาพร้อมคำสั่ง endTurn
  if (Array.isArray(optionalDiscardCardIds) && optionalDiscardCardIds.length > 0) {
    const discardRes = discardExcessCards(game, playerId, optionalDiscardCardIds);
    if (!discardRes.ok) return discardRes;
    // หาก actionsLeft === 0 แล้ว discardExcessCards เลื่อนเทิร์นให้แล้ว ให้จบเลย
    if (getCurrentTurnPlayer(game)?.playerId !== playerId) {
      return { ok: true };
    }
  }

  if (player.hand.length > MAX_HAND_SIZE) {
    const mustDiscardCount = player.hand.length - MAX_HAND_SIZE;
    game.actionsLeft = 0;
    game.phase = GAME_PHASES.DISCARD_LIMIT;
    return {
      ok: false,
      stateChanged: true,
      code: 'HAND_LIMIT_EXCEEDED',
      mustDiscardCount,
      message: `ไพ่ในมือเกิน ${MAX_HAND_SIZE} ใบ ต้องเลือกทิ้ง ${mustDiscardCount} ใบก่อนจบเทิร์น`,
    };
  }

  addActionLog(game, `${player.name} จบเทิร์น`, 'turn');
  game.actionsLeft = 0;
  advanceToNextTurn(game);
  return { ok: true };
}

/**
 * จัดการกรณีผู้เล่นกดออกจากห้องกลางคันขณะเกมกำลังเล่นอยู่
 */
export function handlePlayerLeaveGame(game, leavingPlayerId) {
  if (!game || game.phase === GAME_PHASES.GAME_OVER) return;

  const leavingIdx = game.players.findIndex((p) => p.playerId === leavingPlayerId);
  if (leavingIdx === -1) return;

  const [leavingPlayer] = game.players.splice(leavingIdx, 1);

  // คืนไพ่ทั้งหมดของผู้เล่นที่ออกลงกองทิ้ง
  game.discardPile.push(...leavingPlayer.hand);
  for (const d of leavingPlayer.disorders) {
    if (d.treatedBy) game.discardPile.push(d.treatedBy);
    game.discardPile.push(stripDisorderInstance(d));
  }

  addActionLog(game, `${leavingPlayer.name} ออกจากห้องทดลอง`, 'warning');

  if (game.players.length === 1) {
    clearSideEffectTimer(game);
    game.sideEffectWindow = null;
    game.phase = GAME_PHASES.GAME_OVER;
    game.actionsLeft = 0;
    const soleSurvivor = game.players[0];
    game.winner = {
      playerId: soleSurvivor.playerId,
      name: soleSurvivor.name,
      seatNumber: soleSurvivor.seatNumber,
    };
    addActionLog(
      game,
      `🏆 ผู้เล่นคนอื่นออกจากห้องหมด ${soleSurvivor.name} ชนะเกมโดยปริยาย!`,
      'win'
    );
    return;
  }

  if (game.players.length === 0) {
    clearSideEffectTimer(game);
    return;
  }

  // ปรับ turnIndex ให้ชี้ผู้เล่นที่ถูกต้องหลังลบออกจากอาร์เรย์
  const wasCurrentTurn = leavingIdx === game.turnIndex;
  if (leavingIdx < game.turnIndex) {
    game.turnIndex -= 1;
  } else if (game.turnIndex >= game.players.length) {
    game.turnIndex = 0;
  }

  // หากอยู่ในช่วง SIDE_EFFECT_WINDOW
  if (game.phase === GAME_PHASES.SIDE_EFFECT_WINDOW && game.sideEffectWindow) {
    if (game.sideEffectWindow.drugPlayerId === leavingPlayerId) {
      clearSideEffectTimer(game);
      game.sideEffectWindow = null;
      startTurnForCurrentIndex(game);
      return;
    }

    game.sideEffectWindow.passedPlayerIds = game.sideEffectWindow.passedPlayerIds.filter(
      (id) => id !== leavingPlayerId
    );
    const otherPlayers = game.players.filter(
      (p) => p.playerId !== game.sideEffectWindow.drugPlayerId
    );
    if (
      otherPlayers.length === 0 ||
      otherPlayers.every((p) => game.sideEffectWindow.passedPlayerIds.includes(p.playerId))
    ) {
      closeSideEffectWindow(game, { reason: 'ALL_PASSED' });
    }
    return;
  }

  if (wasCurrentTurn) {
    startTurnForCurrentIndex(game);
  }
}

/**
 * อัปเดตสถานะออนไลน์/ออฟไลน์ของผู้เล่นในเกมเมื่อหลุดหรือเชื่อมต่อกลับ
 * หากอยู่ในช่วง SIDE_EFFECT_WINDOW และผู้เล่นที่ยังไม่กดผ่านหลุดไป จนคนที่ออนไลน์อยู่กดผ่านครบแล้ว ให้ปิดหน้าต่างทันทีไม่ค้างรอ
 */
export function handlePlayerConnectionChange(game, playerId, isConnected) {
  if (!game || game.destroyed || game.phase === GAME_PHASES.GAME_OVER) {
    return { windowAutoClosed: false };
  }

  const gp = findPlayer(game, playerId);
  if (gp) {
    gp.connected = Boolean(isConnected);
  }

  if (
    !isConnected &&
    game.phase === GAME_PHASES.SIDE_EFFECT_WINDOW &&
    game.sideEffectWindow &&
    playerId !== game.sideEffectWindow.drugPlayerId
  ) {
    const win = game.sideEffectWindow;
    const onlineOpponents = game.players.filter(
      (p) => p.playerId !== win.drugPlayerId && p.connected !== false
    );
    if (
      onlineOpponents.length > 0 &&
      onlineOpponents.every((p) => win.passedPlayerIds.includes(p.playerId))
    ) {
      closeSideEffectWindow(game, { reason: 'ALL_PASSED' });
      return { windowAutoClosed: true };
    }
    if (onlineOpponents.length === 0 && win.passedPlayerIds.length > 0) {
      closeSideEffectWindow(game, { reason: 'ALL_PASSED' });
      return { windowAutoClosed: true };
    }
  }

  return { windowAutoClosed: false };
}

/**
 * สร้าง View ของ Game State แบบ Server-Authoritative สำหรับผู้เล่นแต่ละคนแยกตาม Socket
 * - ส่งไพ่ในมือ (myHand) เฉพาะของ viewerPlayerId เท่านั้น
 * - ผู้เล่นคนอื่นจะเห็นแค่ handCount (จำนวนไพ่ในมือ)
 * - ซ่อนไพ่ใน drawPile และลำดับไพ่ใน discardPile (ส่งเฉพาะจำนวนและใบบนสุด)
 */
export function getPlayerView(game, viewerPlayerId, roomMeta = null) {
  if (!game) return null;

  const currentTurnPlayer = getCurrentTurnPlayer(game);
  const viewerPlayer = findPlayer(game, viewerPlayerId);
  const roomPlayersById = new Map(
    (roomMeta?.players || []).map((rp) => [rp.playerId, rp])
  );

  let sideEffectView = null;
  if (game.phase === GAME_PHASES.SIDE_EFFECT_WINDOW && game.sideEffectWindow) {
    const win = game.sideEffectWindow;
    const drugPlayer = findPlayer(game, win.drugPlayerId);
    const existingDisorderKeys = new Set(
      (drugPlayer?.disorders || []).map((d) => d.disorderKey)
    );
    const eligibleDisorderKeys = win.drugCard.sideEffects.filter(
      (key) => !existingDisorderKeys.has(key)
    );

    const canSlapCardIds =
      viewerPlayer && viewerPlayer.playerId !== win.drugPlayerId
        ? viewerPlayer.hand
            .filter(
              (c) =>
                c.type === CARD_TYPES.DISORDER &&
                eligibleDisorderKeys.includes(c.disorderKey)
            )
            .map((c) => c.id)
        : [];

    const nowMs = Date.now();
    const onlineOpponents = game.players.filter(
      (p) => p.playerId !== win.drugPlayerId && p.connected !== false
    );
    const passedOnlineCount = onlineOpponents.filter((p) =>
      win.passedPlayerIds.includes(p.playerId)
    ).length;

    sideEffectView = {
      windowId: win.windowId || null,
      drugPlayerId: win.drugPlayerId,
      drugPlayerName: win.drugPlayerName,
      drugCard: win.drugCard,
      targetDisorderInstanceId: win.targetDisorderInstanceId,
      targetDisorderName:
        win.targetDisorderName || DISORDERS_META[win.drugCard?.treats]?.name || '',
      targetDisorderKey: win.targetDisorderKey || win.drugCard?.treats || '',
      startedAt: win.startedAt,
      endsAt: win.endsAt,
      serverNow: nowMs,
      remainingMs: Math.max(0, win.endsAt - nowMs),
      durationMs: win.durationMs,
      passedPlayerIds: [...win.passedPlayerIds],
      onlineOpponentCount: onlineOpponents.length,
      passedOnlineCount,
      eligibleDisorderKeys,
      hasViewerPassed: win.passedPlayerIds.includes(viewerPlayerId),
      canSlapCardIds,
    };
  }

  const effectEvents = Array.isArray(game.effectEvents) ? game.effectEvents : [];
  const latestRawEvent =
    effectEvents.length > 0 ? effectEvents[effectEvents.length - 1] : null;

  return {
    roomCode: roomMeta?.code || null,
    startedAt: game.startedAt,
    phase: game.phase,
    turnNumber: game.turnNumber,
    turnIndex: game.turnIndex,
    currentTurnPlayerId: currentTurnPlayer?.playerId || null,
    currentTurnPlayerName: currentTurnPlayer?.name || null,
    turnMaxActions: game.turnMaxActions || 2,
    actionsLeft: game.actionsLeft,
    maxHandSize: MAX_HAND_SIZE,
    mustDiscardCount:
      currentTurnPlayer && currentTurnPlayer.hand.length > MAX_HAND_SIZE
        ? currentTurnPlayer.hand.length - MAX_HAND_SIZE
        : 0,
    drawPileCount: game.drawPile.length,
    discardPileCount: game.discardPile.length,
    topDiscard:
      game.discardPile.length > 0
        ? game.discardPile[game.discardPile.length - 1]
        : null,
    sideEffectWindow: sideEffectView,
    winner: game.winner,
    latestEvent: latestRawEvent
      ? {
          ...latestRawEvent,
          card: latestRawEvent.card ? { ...latestRawEvent.card } : null,
        }
      : null,
    recentEvents: effectEvents.map((ev) => ({
      ...ev,
      card: ev.card ? { ...ev.card } : null,
    })),
    flightEvents: Array.isArray(game.flightEvents)
      ? game.flightEvents.map((flt) => serializeFlightForViewer(flt, viewerPlayerId))
      : [],
    actionLog: [...game.actionLog],
    eventHistory: Array.isArray(game.eventHistory)
      ? game.eventHistory.map((item) => ({ ...item }))
      : [...game.actionLog],
    myPlayerId: viewerPlayerId,
    myHand: viewerPlayer ? viewerPlayer.hand.map((c) => ({ ...c })) : [],
    players: game.players.map((gp) => {
      const rm = roomPlayersById.get(gp.playerId);
      return {
        playerId: gp.playerId,
        name: rm?.name || gp.name,
        seatIndex: gp.seatIndex,
        seatNumber: gp.seatNumber,
        connected: rm ? rm.connected : true,
        isHost: roomMeta ? roomMeta.hostId === gp.playerId : false,
        isCurrentTurn: gp.playerId === currentTurnPlayer?.playerId,
        handCount: gp.hand.length,
        statusEffects: [...gp.statusEffects],
        disorders: gp.disorders.map((d) => ({
          ...d,
          treatedBy: d.treatedBy ? { ...d.treatedBy } : null,
        })),
      };
    }),
  };
}
