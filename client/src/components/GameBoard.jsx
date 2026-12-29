import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, CheckCircle2, X, AlertTriangle, BatteryLow } from 'lucide-react';
import { socket } from '../utils/socket';
import VintageCard from './VintageCard';
import OpponentsBar from './board/OpponentsBar';
import TableCenter from './board/TableCenter';
import CardActionSheet from './board/CardActionSheet';
import SideEffectOverlay from './board/SideEffectOverlay';
import DiscardOverflowModal from './board/DiscardOverflowModal';
import DiscardAndDrawModal from './board/DiscardAndDrawModal';
import GameOverModal from './board/GameOverModal';
import ReactionSystem, { SlySmirkIcon } from './board/ReactionSystem';
import EffectShowcaseOverlay from './board/EffectShowcaseOverlay';
import FlyingCardLayer from './board/FlyingCardLayer';
import { evaluateCardPlayability, STATUS_EFFECT_META } from '../utils/gameHelpers';
import {
  REACTION_COOLDOWN_MS,
  getSavedSoundEnabled,
  saveSoundEnabled,
} from '../utils/reactionsData';
import {
  unlockAudioEngine,
  playCardDrawSfx,
  playCardDiscardSfx,
  playDrugChimeSfx,
  playTherapySparkleSfx,
  playHeavyImpactSfx,
} from '../utils/soundEffects';
import { triggerHaptic } from '../utils/haptics';

export default function GameBoard({
  room,
  game,
  myPlayerId,
  isConnected,
  onOpenCards,
  onOpenRules,
  onPlayAgain,
  onReturnToLobby,
  onLeaveRoom,
  onNotify,
}) {
  const [selectedHandCardId, setSelectedHandCardId] = useState(null);
  const [inspectedMyDisorder, setInspectedMyDisorder] = useState(null);
  const [discardDrawMode, setDiscardDrawMode] = useState(false);
  const [manualEndTurnDiscardOpen, setManualEndTurnDiscardOpen] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [isReactionTrayOpen, setIsReactionTrayOpen] = useState(false);
  const [reactionCooldownMs, setReactionCooldownMs] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => getSavedSoundEnabled());

  const [eventQueue, setEventQueue] = useState([]);
  const [redFlashActive, setRedFlashActive] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [slammedDisorderId, setSlammedDisorderId] = useState(null);
  const [plusOneAlert, setPlusOneAlert] = useState(null);

  const boardContainerRef = useRef(null);
  const myDisordersRowRef = useRef(null);
  const prevGameSnapshotRef = useRef(null);
  const seenEventIdsRef = useRef(new Set());
  const playedShowcaseEventIdRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  const submittingRef = useRef(false);
  const submitFallbackTimerRef = useRef(null);
  const shakeTimerRef = useRef(null);
  const flashTimerRef = useRef(null);
  const slammedTimerRef = useRef(null);
  const plusOneTimerRef = useRef(null);

  // ล้าง Timer ทั้งหมดเมื่อออกจากกระดานเกม (Unmount) ป้องกัน Memory Leak และ State ค้าง
  useEffect(() => {
    return () => {
      if (submitFallbackTimerRef.current) clearTimeout(submitFallbackTimerRef.current);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      if (slammedTimerRef.current) clearTimeout(slammedTimerRef.current);
      if (plusOneTimerRef.current) clearTimeout(plusOneTimerRef.current);
    };
  }, []);

  // หากการเชื่อมต่อหลุดชั่วคราว ให้ปลดล็อกสถานะปุ่มทันทีเพื่อไม่ให้ปุ่มค้างหลังต่อติดใหม่
  useEffect(() => {
    if (!isConnected) {
      submittingRef.current = false;
      setIsSubmitting(false);
      if (submitFallbackTimerRef.current) {
        clearTimeout(submitFallbackTimerRef.current);
        submitFallbackTimerRef.current = null;
      }
    }
  }, [isConnected]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const handleToggleMasterSound = () => {
    unlockAudioEngine();
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSoundEnabled(next);
      return next;
    });
  };

  const isHost = room?.hostId === myPlayerId;
  const me = game?.players?.find((p) => p.playerId === myPlayerId) || null;
  const opponents = useMemo(
    () => (game?.players || []).filter((p) => p.playerId !== myPlayerId),
    [game?.players, myPlayerId]
  );

  const myHand = game?.myHand || [];
  const isMyTurn = game?.currentTurnPlayerId === myPlayerId;
  const inActionPhase = game?.phase === 'ACTION_PHASE';
  const hasActions = (game?.actionsLeft || 0) > 0;
  const hasNoDraw = me?.statusEffects?.includes('no_draw_next');
  const isMyReducedTurn = isMyTurn && (game?.turnMaxActions || 2) === 1;

  const activeMyDebuffItems = useMemo(() => {
    const items = [];
    for (const eff of me?.statusEffects || []) {
      if (eff === 'reduce_action_next') {
        items.push({
          key: eff,
          isBattery: true,
          text: '⚠️ หมดแรง! ตาหน้าเหลือ 1 Action',
        });
      } else if (eff === 'skip_turn') {
        items.push({
          key: eff,
          isBattery: false,
          text: 'ติดซึมเศร้า: ตาหน้าโดนข้ามเทิร์น!',
        });
      } else if (eff === 'no_drug_next') {
        items.push({
          key: eff,
          isBattery: false,
          text: isMyTurn ? 'เทิร์นนี้ห้ามกินยา!' : 'ตาหน้าห้ามกินยา!',
        });
      } else if (eff === 'no_draw_next') {
        items.push({
          key: eff,
          isBattery: false,
          text: isMyTurn ? 'เทิร์นนี้ห้ามจั่วไพ่!' : 'ตาหน้าห้ามจั่วไพ่!',
        });
      } else {
        items.push({
          key: eff,
          isBattery: false,
          text: STATUS_EFFECT_META[eff]?.fullLabel || eff,
        });
      }
    }
    if (isMyReducedTurn) {
      items.push({
        key: 'active_reduced_turn',
        isBattery: true,
        text: `⚡ หมดแรง! เทิร์นนี้เหลือ ${game?.actionsLeft ?? 0}/1 Action`,
      });
    }
    return items;
  }, [me?.statusEffects, isMyTurn, isMyReducedTurn, game?.actionsLeft]);

  const currentShowcaseEvent = eventQueue[0] || null;
  const isSideEffectWindow = game?.phase === 'SIDE_EFFECT_WINDOW';

  const handleDismissShowcaseEvent = useCallback((dismissedId) => {
    setEventQueue((prevQueue) => {
      if (prevQueue.length === 0) return prevQueue;
      if (dismissedId && prevQueue[0]?.id !== dismissedId) return prevQueue;
      return prevQueue.slice(1);
    });
  }, []);

  // เล่นเสียง จอสั่น และสั่นมือถือให้ตรงจังหวะที่เหตุการณ์หัวคิวเด้งขึ้นมาบนหน้าจอจริง
  useEffect(() => {
    if (!currentShowcaseEvent || isSideEffectWindow) return undefined;
    if (playedShowcaseEventIdRef.current === currentShowcaseEvent.id) {
      return undefined;
    }

    playedShowcaseEventIdRef.current = currentShowcaseEvent.id;
    const soundOn = soundEnabledRef.current;

    if (currentShowcaseEvent.type === 'THERAPY') {
      playTherapySparkleSfx(soundOn);
    } else {
      playHeavyImpactSfx(soundOn);
      setIsShaking(true);
      setRedFlashActive(true);

      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = setTimeout(() => {
        setIsShaking(false);
        shakeTimerRef.current = null;
      }, 380);

      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      flashTimerRef.current = setTimeout(() => {
        setRedFlashActive(false);
        flashTimerRef.current = null;
      }, 520);

      if (currentShowcaseEvent.targetId === myPlayerId) {
        triggerHaptic([55, 35, 90]);
      }
    }

    return undefined;
  }, [currentShowcaseEvent, isSideEffectWindow, myPlayerId]);

  // ตรวจจับ Structured Events ใหม่จาก Server เข้าคิว Event Queue + จัดการเสียงกินยา/จั่วไพ่
  useEffect(() => {
    if (!game) {
      prevGameSnapshotRef.current = null;
      return undefined;
    }

    const prev = prevGameSnapshotRef.current;
    const incomingEvents = Array.isArray(game.recentEvents)
      ? game.recentEvents
      : game.latestEvent
        ? [game.latestEvent]
        : [];

    // กรณีเพิ่งโหลดเข้าหน้ากระดานครั้งแรก (เช่น รีเฟรชกลางเกม) ให้ข้าม event เก่าที่ผ่านไปเกิน 3 วินาทีแล้ว
    if (!prev) {
      const now = Date.now();
      const freshOnMount = [];
      for (const ev of incomingEvents) {
        if (!ev?.id) continue;
        seenEventIdsRef.current.add(ev.id);
        if (now - (ev.timestamp || 0) <= 3000) {
          freshOnMount.push(ev);
        }
      }
      if (freshOnMount.length > 0) {
        setEventQueue((q) => [...q, ...freshOnMount]);
      }
      prevGameSnapshotRef.current = game;
      return undefined;
    }

    const isRestartedMatch =
      (game.startedAt && prev.startedAt && game.startedAt !== prev.startedAt) ||
      (game.turnNumber === 1 &&
        prev.turnNumber > 1 &&
        (game.actionLog?.length || 0) <= 2);

    if (isRestartedMatch) {
      setSelectedHandCardId(null);
      setDiscardDrawMode(false);
      setManualEndTurnDiscardOpen(false);
      seenEventIdsRef.current = new Set();
      playedShowcaseEventIdRef.current = null;
      setEventQueue([]);
      prevGameSnapshotRef.current = game;
      playCardDrawSfx(soundEnabledRef.current);
      return undefined;
    }

    const soundOn = soundEnabledRef.current;
    const prevMe = prev.players?.find((p) => p.playerId === myPlayerId);
    const currMe = game.players?.find((p) => p.playerId === myPlayerId);

    // 1. นำเหตุการณ์ใหม่ที่ยังไม่เคยแสดงเข้าต่อท้ายคิว (Event Queue)
    const newlyArrivedEvents = [];
    for (const ev of incomingEvents) {
      if (ev?.id && !seenEventIdsRef.current.has(ev.id)) {
        seenEventIdsRef.current.add(ev.id);
        newlyArrivedEvents.push(ev);
      }
    }
    if (newlyArrivedEvents.length > 0) {
      setEventQueue((q) => [...q, ...newlyArrivedEvents]);
    }

    // 2. กรณีกินยาเข้าช่วง SIDE_EFFECT_WINDOW ทันที (ไม่แสดง Cut-in ทับ แต่เล่นเสียงกินยา)
    let playedDrugOrCardSfx = false;
    if (
      game.phase === 'SIDE_EFFECT_WINDOW' &&
      prev.phase !== 'SIDE_EFFECT_WINDOW'
    ) {
      playDrugChimeSfx(soundOn);
      playedDrugOrCardSfx = true;
    }

    // 3. ตรวจจับกรณีเราโดนเพื่อนยัดโรคใหม่ลงแถว "โรคของฉัน"
    const prevDisorders = prevMe?.disorders || [];
    const currDisorders = currMe?.disorders || [];
    if (prevMe && currMe && currDisorders.length > prevDisorders.length) {
      const prevDisorderIds = new Set(prevDisorders.map((d) => d.instanceId));
      const newlyAdded = currDisorders.find((d) => !prevDisorderIds.has(d.instanceId));
      if (newlyAdded) {
        setSlammedDisorderId(newlyAdded.instanceId);
        setPlusOneAlert({
          key: `${newlyAdded.instanceId}_${Date.now()}`,
          text: `+1 โรคใหม่! (${newlyAdded.name})`,
        });

        requestAnimationFrame(() => {
          if (myDisordersRowRef.current) {
            myDisordersRowRef.current.scrollTo({
              left: myDisordersRowRef.current.scrollWidth,
              behavior: 'smooth',
            });
          }
        });

        if (slammedTimerRef.current) clearTimeout(slammedTimerRef.current);
        slammedTimerRef.current = setTimeout(() => {
          setSlammedDisorderId(null);
          slammedTimerRef.current = null;
        }, 1200);

        if (plusOneTimerRef.current) clearTimeout(plusOneTimerRef.current);
        plusOneTimerRef.current = setTimeout(() => {
          setPlusOneAlert(null);
          plusOneTimerRef.current = null;
        }, 2200);
      }
    }

    // 4. เสียงจั่วไพ่ / ทิ้งไพ่ปกติเมื่อไม่มี Cut-in ใหม่
    if (!playedDrugOrCardSfx && newlyArrivedEvents.length === 0) {
      const prevHandIds = new Set((prev.myHand || []).map((c) => c.id));
      const gainedCardInHand = (game.myHand || []).some((c) => !prevHandIds.has(c.id));
      if (gainedCardInHand) {
        playCardDrawSfx(soundOn);
      } else if ((game.discardPileCount || 0) > (prev.discardPileCount || 0)) {
        playCardDiscardSfx(soundOn);
      }
    }

    prevGameSnapshotRef.current = game;
    return undefined;
  }, [game, myPlayerId]);

  const selectedHandCard = useMemo(
    () => myHand.find((c) => c.id === selectedHandCardId) || null,
    [myHand, selectedHandCardId]
  );

  const playableMap = useMemo(() => {
    const map = {};
    if (!game) return map;
    for (const c of myHand) {
      map[c.id] = evaluateCardPlayability(c, game, myPlayerId).playable;
    }
    return map;
  }, [myHand, game, myPlayerId]);

  const emitGameAction = (eventName, payload = {}, onSuccess) => {
    if (submittingRef.current || isSubmitting) return;
    unlockAudioEngine();
    submittingRef.current = true;
    setIsSubmitting(true);

    if (submitFallbackTimerRef.current) {
      clearTimeout(submitFallbackTimerRef.current);
    }
    submitFallbackTimerRef.current = setTimeout(() => {
      submittingRef.current = false;
      setIsSubmitting(false);
      submitFallbackTimerRef.current = null;
    }, 5000);

    socket.emit(eventName, payload, (res) => {
      if (submitFallbackTimerRef.current) {
        clearTimeout(submitFallbackTimerRef.current);
        submitFallbackTimerRef.current = null;
      }
      submittingRef.current = false;
      setIsSubmitting(false);
      if (!res?.ok) {
        if (onNotify && res?.code !== 'DUPLICATE_RAPID_ACTION') {
          onNotify(res?.message || 'ไม่สามารถทำรายการนี้ได้', 'warning');
        }
        return;
      }
      if (onSuccess) onSuccess(res);
    });
  };

  const handleDrawCard = () => emitGameAction('game:drawCard', {});

  const handleDiscardAndDraw = (cardIdsOrSingle) => {
    const cardIds = Array.isArray(cardIdsOrSingle)
      ? cardIdsOrSingle
      : [cardIdsOrSingle].filter(Boolean);
    emitGameAction('game:discardAndDraw', { cardIds }, () => {
      setSelectedHandCardId(null);
      setDiscardDrawMode(false);
    });
  };

  const handlePlayDrug = (cardId, targetDisorderInstanceId) => {
    emitGameAction('game:playDrug', { cardId, targetDisorderInstanceId }, () => {
      setSelectedHandCardId(null);
      setDiscardDrawMode(false);
    });
  };

  const handlePlayTherapy = (cardId, targetDisorderInstanceId) => {
    emitGameAction('game:playTherapy', { cardId, targetDisorderInstanceId }, () => {
      setSelectedHandCardId(null);
      setDiscardDrawMode(false);
    });
  };

  const handlePlayEpisode = (cardId, targetPlayerId) => {
    emitGameAction('game:playEpisode', { cardId, targetPlayerId }, () => {
      setSelectedHandCardId(null);
      setDiscardDrawMode(false);
    });
  };

  const handlePlayRelapse = (cardId, targetPlayerId, targetDisorderInstanceId) => {
    emitGameAction(
      'game:playRelapse',
      { cardId, targetPlayerId, targetDisorderInstanceId },
      () => {
        setSelectedHandCardId(null);
        setDiscardDrawMode(false);
      }
    );
  };

  const handlePlayMisdiagnosis = (
    cardId,
    myDisorderInstanceId,
    targetPlayerId,
    targetDisorderInstanceId
  ) => {
    emitGameAction(
      'game:playMisdiagnosis',
      { cardId, myDisorderInstanceId, targetPlayerId, targetDisorderInstanceId },
      () => {
        setSelectedHandCardId(null);
        setDiscardDrawMode(false);
      }
    );
  };

  const handleEndTurnClick = () => {
    if (!isMyTurn) return;
    unlockAudioEngine();
    const maxHand = game?.maxHandSize || 6;
    if (myHand.length > maxHand) {
      setManualEndTurnDiscardOpen(true);
      return;
    }
    emitGameAction(
      'game:endTurn',
      { expectedTurnNumber: game?.turnNumber },
      () => {
        setDiscardDrawMode(false);
        setSelectedHandCardId(null);
      }
    );
  };

  const handleConfirmOverflowDiscard = (cardIds) => {
    if (game?.phase === 'DISCARD_LIMIT') {
      emitGameAction('game:discardExcess', { cardIds }, () => {
        setManualEndTurnDiscardOpen(false);
      });
    } else {
      emitGameAction(
        'game:endTurn',
        { discardCardIds: cardIds, expectedTurnNumber: game?.turnNumber },
        () => {
          setManualEndTurnDiscardOpen(false);
          setDiscardDrawMode(false);
        }
      );
    }
  };

  if (!game) {
    return (
      <div className="h-dvh w-dvw min-h-0 min-w-0 apothecary-table flex flex-col items-center justify-center gap-3 text-[#A5AED6] text-xs h-tall:text-sm font-bold">
        <RefreshCw className="w-6 h-6 animate-spin text-[#2EC4B6]" />
        <span>กำลังสับไพ่และจัดโต๊ะบอร์ดเกม...</span>
      </div>
    );
  }

  const maxHandSize = game.maxHandSize || 6;
  const isServerDiscardLimit = isMyTurn && game.phase === 'DISCARD_LIMIT';
  const showOverflowModal =
    (isServerDiscardLimit || manualEndTurnDiscardOpen) && myHand.length > maxHandSize;

  const isReactionCoolingDown = reactionCooldownMs > 0;
  const cooldownCircleR = 16;
  const cooldownCircumference = 2 * Math.PI * cooldownCircleR;
  const cooldownOffset =
    cooldownCircumference *
    (1 - Math.min(1, Math.max(0, reactionCooldownMs / REACTION_COOLDOWN_MS)));

  return (
    <div
      ref={boardContainerRef}
      className="h-dvh w-dvw min-h-0 min-w-0 apothecary-table overflow-hidden relative"
    >
      {/* Wrapper ชั้นในสำหรับทำ Screen Shake, Safe Area 4 ด้าน และจัดกึ่งกลางบนจอ iPad/แท็บเล็ตใหญ่ */}
      <motion.div
        animate={
          isShaking
            ? {
                x: [0, -7, 7, -5, 5, -2, 0],
                y: [0, 3, -3, 2, -1, 0],
              }
            : { x: 0, y: 0 }
        }
        transition={{ duration: 0.36, ease: 'easeInOut' }}
        className="w-full h-full min-h-0 min-w-0 safe-landscape-pad overflow-hidden flex flex-col"
      >
        <div className="w-full max-w-6xl xl:max-w-[1220px] h-full min-h-0 min-w-0 mx-auto grid grid-rows-[minmax(48px,17fr)_minmax(0,42fr)_minmax(0,41fr)] h-tall:grid-rows-[minmax(76px,15fr)_minmax(0,43fr)_minmax(0,42fr)] gap-1.5 h-tall:gap-3 isolate z-10">
          {/* ============================================================
              1. แถวบน: Opponents Bar + มุมขวาบนปุ่มไอคอนระบบ
             ============================================================ */}
          <OpponentsBar
            opponents={opponents}
            roomCode={room?.code || ''}
            isHost={isHost}
            isConnected={isConnected}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleMasterSound}
            onOpenRules={onOpenRules}
            onOpenCards={onOpenCards}
            onReturnToLobby={onReturnToLobby}
            onRequestLeave={() => setConfirmLeaveOpen(true)}
          />

          {/* ============================================================
              2. โซนกลาง แบ่งซ้าย-ขวา (min-h-0 ป้องกันลูกดันกรอบทะลุจอ):
                 ซ้าย: กองจั่ว, กองทิ้ง, ป้ายเทิร์น + จุดไฟ Action, Live Log
                 ขวา: แถว "โรคของฉัน" เรียงแนวนอนเลื่อนลื่น (touch-pan-x)
             ============================================================ */}
          <div className="min-h-0 min-w-0 w-full flex items-stretch gap-1.5 sm:gap-2.5 h-tall:gap-3.5">
            <TableCenter
              game={game}
              myPlayerId={myPlayerId}
              isSubmitting={isSubmitting}
              onDrawCard={handleDrawCard}
            />

            <div
              data-reaction-anchor={myPlayerId}
              data-anim-anchor="my-disorders"
              className="flex-1 min-w-0 min-h-0 h-full rounded-2xl h-tall:rounded-3xl bg-[#1A1E38]/90 border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] px-2.5 sm:px-3 h-tall:px-4 py-1 sm:py-1.5 h-tall:py-2.5 flex flex-col justify-between relative overflow-hidden"
            >
              {/* ข้อความลอย "+1 โรคใหม่!" */}
              <AnimatePresence>
                {plusOneAlert && (
                  <motion.div
                    key={plusOneAlert.key}
                    initial={{ opacity: 0, y: 8, scale: 0.75 }}
                    animate={{
                      opacity: [0, 1, 1, 0],
                      y: [6, -4, -14, -22],
                      scale: [0.8, 1.06, 1, 0.95],
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.15, ease: 'easeOut' }}
                    className="absolute top-1.5 right-3 z-20 pointer-events-none px-3 py-0.5 rounded-full bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] text-white font-extrabold text-xs h-tall:text-sm"
                  >
                    {plusOneAlert.text}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex items-center justify-between gap-2 shrink-0 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0 shrink-0">
                  <span className="text-[11px] sm:text-xs h-tall:text-sm font-extrabold text-white">
                    โรคของฉัน ({me?.disorders?.length || 0})
                  </span>
                </div>

                {/* แถบแจ้งเตือนสถานะผิดปกติค้างหน้าจอ (Active Debuff Banner) */}
                {activeMyDebuffItems.length > 0 ? (
                  <motion.div
                    animate={{ opacity: [0.88, 1, 0.88] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                    className="flex-1 min-w-0 px-2 sm:px-2.5 h-tall:px-3 py-0.5 h-tall:py-1 rounded-xl bg-gradient-to-r from-[#FF5A5F] via-[#F97316] to-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] flex items-center gap-1.5 text-white overflow-hidden"
                  >
                    {activeMyDebuffItems.some((item) => item.isBattery) ? (
                      <BatteryLow className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4 shrink-0" />
                    )}
                    <span className="text-[10px] sm:text-xs h-tall:text-sm font-extrabold truncate">
                      {activeMyDebuffItems.map((item) => item.text).join(' • ')}
                    </span>
                  </motion.div>
                ) : (
                  <span className="text-[10px] h-tall:text-xs font-semibold text-[#A5AED6] hidden sm:inline truncate">
                    แตะการ์ดโรคเพื่อขยายดูแบบเคลื่อนไหว
                  </span>
                )}
              </div>

              <div
                ref={myDisordersRowRef}
                className="flex-1 min-h-0 min-w-0 flex items-center gap-2 sm:gap-2.5 h-tall:gap-3.5 overflow-x-auto touch-pan-x overscroll-x-contain no-scrollbar px-1 py-0.5"
              >
                {(me?.disorders || []).length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="w-full py-2.5 h-tall:py-4 rounded-2xl border-2 border-[#0B0D1A] bg-[#2EC4B6] text-[#0B0D1A] text-center text-xs h-tall:text-sm font-extrabold shadow-[0_3px_0_#0B0D1A]"
                  >
                    ✨ หายดีครบทุกโรคแล้ว!
                  </motion.div>
                ) : (
                  <AnimatePresence mode="popLayout">
                    {(me?.disorders || []).map((disorder) => {
                      const isNewlySlammed = slammedDisorderId === disorder.instanceId;
                      return (
                        <motion.div
                          key={disorder.instanceId}
                          data-anim-anchor={`disorder-${disorder.instanceId}`}
                          layout
                          initial={
                            isNewlySlammed
                              ? { scale: 1.5, y: -22, opacity: 0, rotate: 10 }
                              : { scale: 0.85, opacity: 0 }
                          }
                          animate={{ scale: 1, y: 0, opacity: 1, rotate: 0 }}
                          exit={{
                            scale: [1, 1.15, 0.2],
                            opacity: [1, 1, 0],
                            y: -12,
                            filter: ['brightness(1)', 'brightness(2.2)', 'brightness(2.6)'],
                            transition: { duration: 0.44, ease: 'easeInOut' },
                          }}
                          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                          className={`shrink-0 rounded-xl h-tall:rounded-2xl ${
                            isNewlySlammed ? 'ring-2 ring-[#FFB703]' : ''
                          }`}
                        >
                          <VintageCard
                            card={disorder}
                            size="xs"
                            treatedBy={disorder.treatedBy}
                            onClick={() => setInspectedMyDisorder(disorder)}
                          />
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                )}
              </div>
            </div>
          </div>

          {/* ============================================================
              3. โซนล่าง แยก 2 คอลัมน์ใน Grid ชัดเจน (ไม่ลอยทับไพ่ใบขวาสุด!):
                 ซ้าย: แถว "ไพ่ในมือ" เลื่อนซ้ายขวาได้ (touch-pan-x) พร้อม padding ข้าง
                 ขวา: แผงปุ่มลัดขนาดกะทัดรัด (สติกเกอร์, ทิ้งแล้วจั่ว, จบเทิร์น)
             ============================================================ */}
          <div className="min-h-0 min-w-0 w-full grid grid-cols-[minmax(0,1fr)_auto] gap-1.5 sm:gap-2.5 h-tall:gap-3.5 items-stretch">
            {/* คอลัมน์ซ้าย: ไพ่ในมือ */}
            <div
              data-anim-anchor="my-hand"
              className="min-w-0 min-h-0 h-full rounded-2xl h-tall:rounded-3xl bg-[#1A1E38]/85 border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] px-2.5 sm:px-3 h-tall:px-4 py-1 h-tall:py-2 flex flex-col justify-between overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 shrink-0 min-w-0">
                <span className="text-[10px] sm:text-[10.5px] h-tall:text-xs font-extrabold text-[#A5AED6] truncate">
                  ไพ่ในมือ ({myHand.length}/{maxHandSize})
                </span>
                {myHand.length > maxHandSize && (
                  <span className="text-[9.5px] sm:text-[10px] h-tall:text-xs font-extrabold text-[#FFB703] shrink-0">
                    เกินกำหนด {myHand.length - maxHandSize} ใบ!
                  </span>
                )}
              </div>

              <div className="flex-1 min-h-0 min-w-0 w-full flex items-end overflow-x-auto overflow-y-hidden touch-pan-x overscroll-x-contain no-scrollbar pt-1.5 sm:pt-2 h-tall:pt-3.5 pb-0.5">
                {myHand.length === 0 ? (
                  <div className="w-full py-2.5 h-tall:py-5 text-center text-xs h-tall:text-sm font-bold text-[#A5AED6] border-2 border-dashed border-[#3B4275] rounded-xl my-auto mx-1">
                    ไพ่หมดมือแล้ว — แตะที่กองจั่วเพื่อจั่วไพ่เลย!
                  </div>
                ) : (
                  <div
                    className="flex items-end w-max mx-auto px-2.5 sm:px-3.5 h-tall:px-5"
                    style={{ perspective: 750 }}
                  >
                    <AnimatePresence mode="popLayout">
                      {myHand.map((card, idx) => {
                        const isSelected = selectedHandCardId === card.id;
                        const isPlayable = Boolean(playableMap[card.id]);
                        const mid = (myHand.length - 1) / 2;
                        const fanAngle =
                          myHand.length <= 6 ? (idx - mid) * 1.2 : (idx - mid) * 0.75;

                        return (
                          <motion.div
                            key={card.id}
                            layout="position"
                            layoutId={`hand_card_${card.id}`}
                            initial={{ opacity: 0, y: -24, scale: 0.82, rotateY: -80 }}
                            animate={{
                              opacity: 1,
                              y: isSelected ? -7 : isPlayable ? -2.5 : 0,
                              rotate: isSelected ? 0 : fanAngle,
                              rotateY: 0,
                              scale: isSelected ? 1.04 : 1,
                            }}
                            exit={{
                              opacity: 0,
                              y: -22,
                              scale: 0.82,
                              rotateY: 45,
                              transition: { duration: 0.2, ease: 'easeIn' },
                            }}
                            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                            style={{ zIndex: isSelected ? 20 : idx + 1 }}
                            className={`shrink-0 ${
                              idx > 0 ? '-ml-2 sm:-ml-1.5 h-tall:-ml-2.5' : ''
                            }`}
                          >
                            <VintageCard
                              card={card}
                              size="sm"
                              playable={isPlayable}
                              selected={isSelected}
                              onClick={() => {
                                unlockAudioEngine();
                                setSelectedHandCardId(card.id);
                              }}
                            />
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>

            {/* คอลัมน์ขวา: แผงปุ่มลัดแยกอิสระ (สติกเกอร์แซวเพื่อน + "ทิ้งแล้วจั่ว" + "จบเทิร์น") */}
            <div className="w-[144px] sm:w-[172px] h-tall:w-[228px] min-h-0 h-full shrink-0 rounded-2xl h-tall:rounded-3xl bg-[#1A1E38]/90 border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] p-1.5 sm:p-2 h-tall:p-3 flex flex-col justify-between gap-1.5 h-tall:gap-2.5">
              <div className="flex items-stretch gap-1.5 h-tall:gap-2 flex-1 min-h-0">
                {/* ปุ่มสติกเกอร์แซวเพื่อน พร้อมตัวนับ Cooldown วงกลม 2.5 วินาที */}
                <button
                  type="button"
                  onClick={() => {
                    unlockAudioEngine();
                    setIsReactionTrayOpen((v) => !v);
                  }}
                  title="ส่งสติกเกอร์แซวเพื่อน"
                  className={`relative w-10 sm:w-11 h-tall:w-14 h-full min-h-0 rounded-xl h-tall:rounded-2xl border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none flex items-center justify-center shrink-0 transition-all ${
                    isReactionTrayOpen ? 'bg-[#8338EC]' : 'bg-[#262C52] hover:bg-[#303766]'
                  }`}
                >
                  {isReactionCoolingDown && (
                    <svg
                      viewBox="0 0 40 40"
                      className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
                    >
                      <circle
                        cx="20"
                        cy="20"
                        r={cooldownCircleR}
                        fill="rgba(19, 22, 41, 0.85)"
                        stroke="rgba(255,255,255,0.15)"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx="20"
                        cy="20"
                        r={cooldownCircleR}
                        fill="none"
                        stroke="#2EC4B6"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={cooldownCircumference}
                        strokeDashoffset={cooldownOffset}
                      />
                    </svg>
                  )}
                  {isReactionCoolingDown ? (
                    <span className="relative z-10 font-mono text-[10px] h-tall:text-xs font-extrabold text-[#2EC4B6]">
                      {(reactionCooldownMs / 1000).toFixed(1)}
                    </span>
                  ) : (
                    <SlySmirkIcon className="w-5 h-5 sm:w-6 sm:h-6 h-tall:w-7 h-tall:h-7" />
                  )}
                </button>

                {/* ปุ่มลัด "ทิ้งแล้วจั่ว" (เลือกทิ้งได้ 1–2 ใบ) */}
                <button
                  type="button"
                  disabled={
                    !isMyTurn ||
                    !inActionPhase ||
                    !hasActions ||
                    hasNoDraw ||
                    myHand.length === 0 ||
                    isSubmitting
                  }
                  onClick={() => {
                    unlockAudioEngine();
                    setDiscardDrawMode(true);
                  }}
                  className={`flex-1 min-w-0 h-full min-h-0 px-1.5 sm:px-2 rounded-xl h-tall:rounded-2xl text-[11px] sm:text-xs h-tall:text-sm font-extrabold inline-flex flex-col items-center justify-center leading-tight border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none disabled:opacity-35 disabled:pointer-events-none transition-all ${
                    discardDrawMode
                      ? 'bg-[#FFB703] text-[#0B0D1A]'
                      : 'bg-[#262C52] text-[#FFB703]'
                  }`}
                >
                  <RefreshCw className="w-3 h-3 sm:w-3.5 sm:h-3.5 h-tall:w-4 h-tall:h-4 mb-0.5 shrink-0" />
                  <span className="truncate">ทิ้งแล้วจั่ว</span>
                </button>
              </div>

              {/* ปุ่มลัด "จบเทิร์น" */}
              <button
                type="button"
                disabled={!isMyTurn || !inActionPhase || isSubmitting}
                onClick={handleEndTurnClick}
                className="w-full flex-1 min-h-0 rounded-xl h-tall:rounded-2xl bg-[#FF5A5F] hover:brightness-105 border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none text-white text-xs sm:text-sm h-tall:text-base font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-35 disabled:pointer-events-none transition-all"
              >
                <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 h-tall:w-5 h-tall:h-5 shrink-0" />
                <span>จบเทิร์น</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* เลเยอร์การ์ดบินข้ามกระดาน 60fps (z-index: 35 อยู่เหนือกระดาน แต่อยู่ใต้ Modal z-40 และ Cut-in z-50) */}
      <FlyingCardLayer
        boardRef={boardContainerRef}
        game={game}
        myPlayerId={myPlayerId}
      />

      {/* ระบบคิว Cut-in แนวนอน พร้อมปุ่มรับทราบและพักอัตโนมัติช่วง SIDE_EFFECT_WINDOW */}
      <EffectShowcaseOverlay
        event={currentShowcaseEvent}
        queueLength={eventQueue.length}
        myPlayerId={myPlayerId}
        isPaused={isSideEffectWindow}
        redFlashActive={redFlashActive}
        onDismiss={handleDismissShowcaseEvent}
      />

      {/* Modal 2 คอลัมน์แสดงการ์ดเคลื่อนไหวและเลือกเป้าหมาย */}
      <CardActionSheet
        card={selectedHandCard}
        game={game}
        myPlayerId={myPlayerId}
        isSubmitting={isSubmitting}
        onClose={() => setSelectedHandCardId(null)}
        onPlayDrug={handlePlayDrug}
        onPlayTherapy={handlePlayTherapy}
        onPlayEpisode={handlePlayEpisode}
        onPlayRelapse={handlePlayRelapse}
        onPlayMisdiagnosis={handlePlayMisdiagnosis}
        onDiscardAndDraw={handleDiscardAndDraw}
      />

      {/* Modal เลือกไพ่ในมือ 1–2 ใบ เพื่อทิ้งและจั่วใหม่เท่าเดิม (เสีย 1 Action) */}
      <DiscardAndDrawModal
        isOpen={discardDrawMode}
        hand={myHand}
        isSubmitting={isSubmitting}
        onCancel={() => setDiscardDrawMode(false)}
        onConfirmDiscardDraw={handleDiscardAndDraw}
      />

      {/* หน้าต่างขยายดูการ์ดโรคของตัวเองแบบเคลื่อนไหว (z-40 Modal ปกติ) */}
      <AnimatePresence>
        {inspectedMyDisorder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspectedMyDisorder(null)}
            className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[min(92dvw,500px)] h-tall:max-w-[min(92dvw,640px)] max-h-[90dvh] overflow-y-auto thin-scroll rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] p-3.5 sm:p-4 h-tall:p-6 flex flex-row items-center gap-3.5 sm:gap-4"
            >
              <div className="shrink-0">
                <VintageCard
                  card={inspectedMyDisorder}
                  size="lg"
                  animated={true}
                  treatedBy={inspectedMyDisorder.treatedBy}
                />
              </div>

              <div className="flex-1 min-w-0 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10.5px] font-extrabold text-[#FFB703]">
                      โรคบนหน้าตักของคุณ
                    </span>
                    <h3 className="text-base font-extrabold text-white">
                      โรค{inspectedMyDisorder.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedMyDisorder(null)}
                    className="w-8 h-8 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none flex items-center justify-center text-white shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-[#D6DCFA] leading-relaxed">
                  {inspectedMyDisorder.description}
                </p>

                <div
                  className={`w-full py-2 px-3 rounded-xl text-center text-xs font-extrabold border-2 border-[#0B0D1A] ${
                    inspectedMyDisorder.treatedBy
                      ? 'bg-[#2EC4B6] text-[#0B0D1A]'
                      : 'bg-[#FF5A5F] text-white'
                  }`}
                >
                  {inspectedMyDisorder.treatedBy
                    ? `แปะยาแล้ว: ${inspectedMyDisorder.treatedBy.name}`
                    : 'ยังป่วยอยู่! หายาหรือจิตบำบัดมารักษาเร็ว'}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* หน้าต่างปาร์ตี้ช่วงผลข้างเคียง 10 วินาที */}
      <SideEffectOverlay
        game={game}
        myPlayerId={myPlayerId}
        soundEnabled={soundEnabled}
        isSubmitting={isSubmitting}
        onSlapSideEffect={(cardId) => emitGameAction('game:slapSideEffect', { cardId })}
        onPassSideEffect={() => emitGameAction('game:passSideEffect', {})}
      />

      {/* ระบบสติกเกอร์และเสียงแซวเพื่อน */}
      <ReactionSystem
        boardRef={boardContainerRef}
        roomCode={room?.code || ''}
        myPlayerId={myPlayerId}
        soundEnabled={soundEnabled}
        isTrayOpen={isReactionTrayOpen}
        onToggleTray={setIsReactionTrayOpen}
        onCooldownChange={setReactionCooldownMs}
        onNotify={onNotify}
      />

      {/* หน้าต่างบังคับเลือกทิ้งไพ่เกิน 6 ใบ */}
      <DiscardOverflowModal
        isOpen={showOverflowModal}
        hand={myHand}
        maxHandSize={maxHandSize}
        canCancel={manualEndTurnDiscardOpen && !isServerDiscardLimit}
        isSubmitting={isSubmitting}
        onCancel={() => setManualEndTurnDiscardOpen(false)}
        onConfirmDiscard={handleConfirmOverflowDiscard}
      />

      {/* หน้าจอจบเกม */}
      <GameOverModal
        game={game}
        isHost={isHost}
        myPlayerId={myPlayerId}
        soundEnabled={soundEnabled}
        isSubmitting={isSubmitting}
        onPlayAgain={onPlayAgain}
        onReturnToLobby={onReturnToLobby}
        onLeaveRoom={onLeaveRoom}
      />

      {/* ยืนยันออกจากห้อง (z-[45] Modal ยืนยัน) */}
      <AnimatePresence>
        {confirmLeaveOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setConfirmLeaveOpen(false)}
            className="fixed inset-0 z-[45] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[min(92dvw,340px)] max-h-[90dvh] overflow-y-auto thin-scroll rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] p-4 text-center space-y-3"
            >
              <h3 className="text-base font-extrabold text-white">ออกจากห้องปาร์ตี้?</h3>
              <p className="text-xs font-medium text-[#A5AED6]">
                หากออกตอนนี้ ไพ่ของคุณจะถูกคืนเข้ากองทิ้งและที่นั่งจะถูกลบออกจากเกม
              </p>
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmLeaveOpen(false)}
                  className="flex-1 py-2.5 rounded-2xl bg-[#262C52] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none text-xs font-extrabold text-white transition-all"
                >
                  เล่นต่อ!
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmLeaveOpen(false);
                    onLeaveRoom();
                  }}
                  className="flex-1 py-2.5 rounded-2xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none text-white text-xs font-extrabold transition-all"
                >
                  ยืนยันออก
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
