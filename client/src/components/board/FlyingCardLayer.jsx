import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { socket } from '../../utils/socket';
import { VintageCardBack, CardArtThumbnail } from '../VintageCard';
import { CARD_THEME_BY_TYPE } from '../../utils/gameHelpers';
import {
  resolveFlightEndpoint,
  snapshotMyDisorderAnchors,
} from '../../utils/animAnchors';

const MAX_CONCURRENT_FLYING_CARDS = 15;
const MAX_CONCURRENT_IMPACTS = 8;

/**
 * หน้าการ์ดขนาดเบาสำหรับใช้ตอนบินข้ามกระดาน (60fps GPU-friendly)
 */
function FlyingCardFaceUp({ card, goldenGlow = false }) {
  const theme = CARD_THEME_BY_TYPE[card?.type] || CARD_THEME_BY_TYPE.DISORDER;

  return (
    <div
      style={{
        background: theme.bgGradient,
        boxShadow: goldenGlow
          ? '0 6px 0 #0B0D1A, 0 0 22px rgba(255, 183, 3, 0.95)'
          : '0 5px 0 rgba(11, 13, 26, 0.88)',
      }}
      className="relative w-full h-full rounded-xl h-tall:rounded-2xl border-2 border-[#0B0D1A] overflow-hidden select-none"
    >
      <div
        className="absolute inset-0 pointer-events-none z-20 rounded-[inherit]"
        style={{
          boxShadow: `inset 0 0 0 2px ${goldenGlow ? '#FFB703' : theme.outerBorder}`,
        }}
      />
      <CardArtThumbnail card={card} className="w-full h-full" />
      <div
        className="absolute inset-x-0 bottom-0 h-[44%] z-10 flex items-end justify-center pb-1 px-0.5"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(13, 16, 32, 0.92) 55%, #0F1224 100%)',
        }}
      >
        <span className="text-[8px] sm:text-[8.5px] h-tall:text-[11px] font-extrabold text-white truncate leading-tight">
          {card?.name || ''}
        </span>
      </div>
    </div>
  );
}

/**
 * ตัวการ์ดแต่ละใบที่บินบนหน้าจอ รองรับทั้ง:
 * - ไพ่คว่ำ (faceDown: true -> /cards/card_back.png)
 * - ไพ่พลิกหงายกลางอากาศ (3D Flip จากหลังไพ่เป็นหน้าไพ่ตอนจั่วเข้ามือตัวเอง)
 * - ไพ่หงายสาธารณะ (ทิ้งลงกองทิ้ง / กินยา / ยัดโรค / สลับโรค / ดื้อยา)
 */
function FlyingCardTokenItem({ token, onComplete }) {
  const {
    uid,
    card,
    startX,
    startY,
    midX,
    midY,
    endX,
    endY,
    startRotate,
    midRotate,
    endRotate,
    startScale,
    peakScale,
    endScale,
    durationSec,
    goldenGlow,
  } = token;

  const isFaceDownOnly = Boolean(card?.faceDown);
  const shouldFlip3D = Boolean(!isFaceDownOnly && card?.flipFromBack);

  return (
    <motion.div
      initial={{
        x: startX,
        y: startY,
        scale: startScale,
        rotate: startRotate,
        opacity: 0.95,
      }}
      animate={{
        x: [startX, midX, endX],
        y: [startY, midY, endY],
        scale: [startScale, peakScale, endScale],
        rotate: [startRotate, midRotate, endRotate],
        opacity: [0.95, 1, 1],
      }}
      transition={{
        duration: durationSec,
        times: [0, 0.5, 1],
        ease: [0.22, 1, 0.36, 1],
      }}
      onAnimationComplete={() => onComplete(uid)}
      style={{
        left: 0,
        top: 0,
        marginLeft: 'calc(var(--card-deck-w) * -0.5)',
        marginTop: 'calc(var(--card-deck-h) * -0.5)',
        willChange: 'transform, opacity',
        perspective: shouldFlip3D ? 680 : undefined,
      }}
      className="absolute fluid-card-deck pointer-events-none"
    >
      {isFaceDownOnly ? (
        <div className="w-full h-full rounded-xl h-tall:rounded-2xl overflow-hidden border-2 border-[#0B0D1A] shadow-[0_5px_0_rgba(11,13,26,0.85)]">
          <VintageCardBack />
        </div>
      ) : shouldFlip3D ? (
        <motion.div
          initial={{ rotateY: 180 }}
          animate={{ rotateY: [180, 180, 0] }}
          transition={{
            duration: durationSec,
            times: [0, 0.36, 0.92],
            ease: 'easeInOut',
          }}
          style={{
            transformStyle: 'preserve-3d',
            willChange: 'transform',
          }}
          className="relative w-full h-full"
        >
          {/* ด้านหน้าการ์ด */}
          <div
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
            className="absolute inset-0"
          >
            <FlyingCardFaceUp card={card} goldenGlow={goldenGlow} />
          </div>

          {/* ด้านหลังการ์ด (/cards/card_back.png) */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
            className="absolute inset-0 rounded-xl h-tall:rounded-2xl overflow-hidden border-2 border-[#0B0D1A] shadow-[0_5px_0_rgba(11,13,26,0.85)]"
          >
            <VintageCardBack />
          </div>
        </motion.div>
      ) : (
        <FlyingCardFaceUp card={card} goldenGlow={goldenGlow} />
      )}
    </motion.div>
  );
}

/**
 * วงแหวนแสงกระเพื่อม ณ จุดตกกระทบ (Mint Pulse ตอนกินยา / Gold Sparkle ตอนบำบัด / Crimson Slam ตอนยัดโรค)
 */
function ImpactPulseRing({ effect, onDone }) {
  const colorMap = {
    'mint-pulse': {
      border: '#2EC4B6',
      glow: 'rgba(46, 196, 182, 0.65)',
      bg: 'rgba(46, 196, 182, 0.22)',
    },
    'gold-sparkle': {
      border: '#FFB703',
      glow: 'rgba(255, 183, 3, 0.78)',
      bg: 'rgba(255, 183, 3, 0.28)',
    },
    'crimson-slam': {
      border: '#FF5A5F',
      glow: 'rgba(255, 90, 95, 0.72)',
      bg: 'rgba(255, 90, 95, 0.24)',
    },
  };
  const palette = colorMap[effect.kind] || colorMap['mint-pulse'];

  return (
    <motion.div
      initial={{ x: effect.x, y: effect.y, scale: 0.35, opacity: 0.95 }}
      animate={{ x: effect.x, y: effect.y, scale: 1.9, opacity: 0 }}
      transition={{ duration: 0.44, ease: 'easeOut' }}
      onAnimationComplete={() => onDone(effect.uid)}
      style={{
        left: 0,
        top: 0,
        width: 76,
        height: 76,
        marginLeft: -38,
        marginTop: -38,
        borderColor: palette.border,
        backgroundColor: palette.bg,
        boxShadow: `0 0 22px ${palette.glow}`,
        willChange: 'transform, opacity',
      }}
      className="absolute rounded-full border-[3.5px] pointer-events-none"
    />
  );
}

/**
 * คำนวณจุดโค้งกลางอากาศ (Arc Trajectory) และการหมุนตัวของการ์ดแต่ละท่าบิน
 */
function buildFlightTrajectory(flight, cardIndex, startPt, endPt) {
  const dx = endPt.x - startPt.x;
  const dy = endPt.y - startPt.y;
  const dist = Math.hypot(dx, dy) || 1;

  // เวกเตอร์ตั้งฉากสำหรับดัดเส้นโค้งซ้าย-ขวา (เช่น สลับโรคเป็นรูปตัว X สวนทางกัน)
  const perpX = -dy / dist;
  const perpY = dx / dist;

  const fanJitter = ((cardIndex % 3) - 1) * 7;
  let midX = (startPt.x + endPt.x) / 2 + fanJitter;
  let midY = (startPt.y + endPt.y) / 2;

  if (flight.actionType === 'PLAY_MISDIAGNOSIS') {
    const crossOffset = (flight.arcSign || 1) * Math.min(64, Math.max(34, dist * 0.24));
    midX += perpX * crossOffset;
    midY += perpY * crossOffset - 16;
  } else if (flight.highArc) {
    // อาการทรุดดึงยาเด้งโค้งสูง หรือโรคที่บำบัดแล้วลอยขึ้นก่อนปลิวลงกองทิ้ง
    midX += (flight.arcSign || 1) * 18;
    midY = Math.min(startPt.y, endPt.y) - 64;
  } else {
    const naturalLift = Math.min(48, Math.max(20, dist * 0.14));
    midY -= naturalLift;
  }

  const goingToDiscard = flight.toAnchorType === 'discard-pile';
  const startRotate = flight.fromAnchorType === 'draw-pile' ? -6 : 0;
  const midRotate =
    flight.actionType === 'PLAY_RELAPSE'
      ? -28
      : flight.actionType === 'PLAY_MISDIAGNOSIS'
        ? (flight.arcSign || 1) * 14
        : goingToDiscard
          ? 16 + (cardIndex % 2 === 0 ? 8 : -10)
          : (cardIndex % 2 === 0 ? -7 : 7);
  const endRotate = goingToDiscard
    ? (cardIndex % 2 === 0 ? -12 : 14)
    : 0;

  const isOpponentTarget =
    Boolean(flight.toPlayerId) && flight.fromAnchorType !== 'disorder' && endPt.height < 80;

  return {
    startX: startPt.x,
    startY: startPt.y,
    midX,
    midY,
    endX: endPt.x,
    endY: endPt.y,
    startRotate,
    midRotate,
    endRotate,
    startScale: 0.92,
    peakScale: flight.highArc || flight.actionType === 'PLAY_MISDIAGNOSIS' ? 1.14 : 1.06,
    endScale: isOpponentTarget ? 0.78 : 0.96,
  };
}

/**
 * <FlyingCardLayer />
 * เลเยอร์การ์ดบินข้ามกระดานแบบเรียลไทม์ (fixed inset-0 pointer-events-none z-index: 35)
 * จำกัดจำนวนการ์ดบินพร้อมกันไม่เกิน 15 ใบ และล้างออกจาก RAM ทันทีเมื่อบินจบหรือเริ่มเกมใหม่
 */
export default function FlyingCardLayer({ boardRef, game, myPlayerId }) {
  const [activeCards, setActiveCards] = useState([]);
  const [impactRings, setImpactRings] = useState([]);

  const tokenSeqRef = useRef(0);
  const seenFlightIdsRef = useRef(new Set());
  const activeMatchStartedAtRef = useRef(null);
  const pendingTimersRef = useRef(new Set());
  const cachedDisorderRectsRef = useRef(new Map());

  const clearAllAnimations = useCallback(() => {
    pendingTimersRef.current.forEach((timerId) => clearTimeout(timerId));
    pendingTimersRef.current.clear();
    setActiveCards([]);
    setImpactRings([]);
  }, []);

  // ล้างแอนิเมชันและ Timer ทั้งหมดทันทีเมื่อออกจากห้อง / Unmount
  useEffect(() => {
    return () => {
      pendingTimersRef.current.forEach((timerId) => clearTimeout(timerId));
      pendingTimersRef.current.clear();
    };
  }, []);

  // อัปเดต Snapshot พิกัดของการ์ดโรคบนหน้าตักเราทุกครั้งที่รายการโรคเปลี่ยน
  useEffect(() => {
    if (!game) return;
    const raf = requestAnimationFrame(() => {
      snapshotMyDisorderAnchors(boardRef?.current, cachedDisorderRectsRef.current);
    });
    return () => cancelAnimationFrame(raf);
  }, [game?.players, boardRef]);

  const removeFlyingCard = useCallback((uid) => {
    setActiveCards((prev) => prev.filter((item) => item.uid !== uid));
  }, []);

  const removeImpactRing = useCallback((uid) => {
    setImpactRings((prev) => prev.filter((item) => item.uid !== uid));
  }, []);

  const scheduleTrackedTimeout = useCallback((fn, delayMs) => {
    const id = setTimeout(() => {
      pendingTimersRef.current.delete(id);
      fn();
    }, Math.max(0, delayMs));
    pendingTimersRef.current.add(id);
    return id;
  }, []);

  const spawnImpactRing = useCallback(
    (kind, x, y) => {
      tokenSeqRef.current += 1;
      const uid = `impact_${tokenSeqRef.current}`;
      setImpactRings((prev) =>
        [...prev, { uid, kind, x, y }].slice(-MAX_CONCURRENT_IMPACTS)
      );
      scheduleTrackedTimeout(() => {
        removeImpactRing(uid);
      }, 650);
    },
    [removeImpactRing, scheduleTrackedTimeout]
  );

  const enqueueFlightBatch = useCallback(
    (flightsList) => {
      if (!Array.isArray(flightsList) || flightsList.length === 0) return;

      for (const flight of flightsList) {
        if (!flight?.id || seenFlightIdsRef.current.has(flight.id)) {
          continue;
        }
        seenFlightIdsRef.current.add(flight.id);

        const cardsArray =
          Array.isArray(flight.cards) && flight.cards.length > 0
            ? flight.cards
            : Array.from({ length: Math.max(1, flight.count || 1) }, () => ({
                faceDown: true,
              }));

        const baseDelay = Math.max(0, Number(flight.delayMs) || 0);
        const stagger = Math.max(35, Number(flight.staggerMs) || 85);
        const clampedDurationMs = Math.min(
          650,
          Math.max(350, Number(flight.durationMs) || 450)
        );
        const durationSec = clampedDurationMs / 1000;

        cardsArray.forEach((cardItem, idx) => {
          const spawnAtMs = baseDelay + idx * stagger;

          scheduleTrackedTimeout(() => {
            // วัดพิกัด DOM Anchor สด ณ วินาทีที่การ์ดเริ่มพุ่งออกตัว (รองรับทุกขนาดจอและหลังหมุนจอ)
            const rootEl = boardRef?.current || null;
            const cacheMap = cachedDisorderRectsRef.current;

            const startPt = resolveFlightEndpoint(
              {
                anchorType: flight.fromAnchorType,
                playerId: flight.fromPlayerId,
                disorderInstanceId: flight.fromDisorderInstanceId,
              },
              myPlayerId,
              rootEl,
              cacheMap
            );

            const endPt = resolveFlightEndpoint(
              {
                anchorType: flight.toAnchorType,
                playerId: flight.toPlayerId,
                disorderInstanceId: flight.toDisorderInstanceId,
              },
              myPlayerId,
              rootEl,
              cacheMap
            );

            const trajectory = buildFlightTrajectory(flight, idx, startPt, endPt);
            tokenSeqRef.current += 1;
            const uid = `fly_${tokenSeqRef.current}`;

            const token = {
              uid,
              card: cardItem,
              durationSec,
              goldenGlow:
                flight.actionType === 'PLAY_THERAPY' &&
                flight.fromAnchorType === 'disorder',
              ...trajectory,
            };

            // จำกัดจำนวนการ์ดบินพร้อมกันไม่เกิน 15 ใบเสมอ
            setActiveCards((prev) =>
              [...prev, token].slice(-MAX_CONCURRENT_FLYING_CARDS)
            );

            // Backup cleanup กันค้างกรณีสลับแท็บเบราว์เซอร์ระหว่างบิน
            scheduleTrackedTimeout(() => {
              removeFlyingCard(uid);
            }, clampedDurationMs + 260);

            if (flight.impactEffect && idx === cardsArray.length - 1) {
              scheduleTrackedTimeout(() => {
                spawnImpactRing(flight.impactEffect, endPt.x, endPt.y);
              }, Math.round(clampedDurationMs * 0.82));
            }
          }, spawnAtMs);
        });
      }
    },
    [
      boardRef,
      myPlayerId,
      removeFlyingCard,
      scheduleTrackedTimeout,
      spawnImpactRing,
    ]
  );

  // 1. จับการเริ่มเกมรอบใหม่ (ล้างคิวเก่า) และรับ flightEvents ที่ติดมากับ game:state (เช่น แจกไพ่ตอน startGame)
  useEffect(() => {
    if (!game) {
      clearAllAnimations();
      activeMatchStartedAtRef.current = null;
      return undefined;
    }

    const isFirstMount = activeMatchStartedAtRef.current === null;
    const isNewMatch =
      activeMatchStartedAtRef.current !== null &&
      game.startedAt &&
      game.startedAt !== activeMatchStartedAtRef.current;

    if (isNewMatch) {
      clearAllAnimations();
      seenFlightIdsRef.current = new Set();
      cachedDisorderRectsRef.current.clear();
    }
    activeMatchStartedAtRef.current = game.startedAt || Date.now();

    const incoming = Array.isArray(game.flightEvents) ? game.flightEvents : [];
    if (incoming.length === 0) return undefined;

    if (isFirstMount) {
      // ถ้ารีเฟรชเข้ากลางเกม ให้ข้ามแอนิเมชันเก่าที่ผ่านไปเกิน 2.5 วินาทีแล้ว (แต่ถ้าเพิ่งกดเริ่มเกมใหม่จะเล่นแจกไพ่ครบ!)
      const now = Date.now();
      const recentOnly = [];
      for (const flt of incoming) {
        if (!flt?.id) continue;
        if (now - (flt.timestamp || 0) <= 2500) {
          recentOnly.push(flt);
        } else {
          seenFlightIdsRef.current.add(flt.id);
        }
      }
      if (recentOnly.length > 0) {
        const raf = requestAnimationFrame(() => {
          enqueueFlightBatch(recentOnly);
        });
        return () => cancelAnimationFrame(raf);
      }
      return undefined;
    }

    const unseen = incoming.filter(
      (flt) => flt?.id && !seenFlightIdsRef.current.has(flt.id)
    );
    if (unseen.length > 0) {
      const raf = requestAnimationFrame(() => {
        enqueueFlightBatch(unseen);
      });
      return () => cancelAnimationFrame(raf);
    }

    return undefined;
  }, [game, clearAllAnimations, enqueueFlightBatch]);

  // 2. รับ event "cardFlight" แบบเรียลไทม์จาก Socket.IO พร้อม cleanup ครบถ้วน
  useEffect(() => {
    const onCardFlight = (payload) => {
      if (!payload?.flights || !Array.isArray(payload.flights)) return;
      if (
        payload.startedAt &&
        activeMatchStartedAtRef.current &&
        payload.startedAt !== activeMatchStartedAtRef.current
      ) {
        return;
      }
      requestAnimationFrame(() => {
        enqueueFlightBatch(payload.flights);
      });
    };

    socket.on('cardFlight', onCardFlight);
    return () => {
      socket.off('cardFlight', onCardFlight);
    };
  }, [enqueueFlightBatch]);

  return (
    <div
      style={{ zIndex: 35 }}
      className="fixed inset-0 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      <AnimatePresence>
        {impactRings.map((ring) => (
          <ImpactPulseRing
            key={ring.uid}
            effect={ring}
            onDone={removeImpactRing}
          />
        ))}
      </AnimatePresence>

      {activeCards.map((token) => (
        <FlyingCardTokenItem
          key={token.uid}
          token={token}
          onComplete={removeFlyingCard}
        />
      ))}
    </div>
  );
}
