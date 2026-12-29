import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ScrollText,
  ChevronUp,
  Sparkles,
  Ban,
  X,
  Skull,
  RotateCcw,
  Shuffle,
  Zap,
  SkipForward,
  Pill,
  HeartHandshake,
  Layers,
  Trophy,
  Clock,
  ArrowRight,
  BatteryLow,
} from 'lucide-react';
import VintageCard, { VintageCardBack } from '../VintageCard';
import { STATUS_EFFECT_META } from '../../utils/gameHelpers';

const IMPACTFUL_CATEGORIES = new Set([
  'EPISODE',
  'RELAPSE',
  'MISDIAGNOSIS',
  'SLAP_SIDE_EFFECT',
  'SKIP_TURN',
  'DRUG',
  'THERAPY',
  'WIN',
]);

function getLogCategoryMeta(item) {
  const cat = item?.eventCategory || '';
  switch (cat) {
    case 'EPISODE':
      return {
        Icon: Skull,
        badgeClass: 'bg-[#8338EC] text-white',
        label: 'อาการกำเริบ',
      };
    case 'RELAPSE':
      return {
        Icon: RotateCcw,
        badgeClass: 'bg-[#F97316] text-white',
        label: 'อาการทรุด',
      };
    case 'MISDIAGNOSIS':
      return {
        Icon: Shuffle,
        badgeClass: 'bg-[#A855F7] text-white',
        label: 'สลับโรค',
      };
    case 'SLAP_SIDE_EFFECT':
      return {
        Icon: Zap,
        badgeClass: 'bg-[#FF5A5F] text-white',
        label: 'ยัดผลข้างเคียง',
      };
    case 'SKIP_TURN':
      return {
        Icon: SkipForward,
        badgeClass: 'bg-[#FF5A5F] text-white',
        label: 'ข้ามเทิร์น',
      };
    case 'DRUG':
      return {
        Icon: Pill,
        badgeClass: 'bg-[#2EC4B6] text-[#0B0D1A]',
        label: 'กินยา',
      };
    case 'THERAPY':
      return {
        Icon: HeartHandshake,
        badgeClass: 'bg-[#FFB703] text-[#0B0D1A]',
        label: 'จิตบำบัด',
      };
    case 'DRAW':
    case 'DISCARD_DRAW':
      return {
        Icon: Layers,
        badgeClass: 'bg-[#38BDF8] text-[#0B0D1A]',
        label: 'จั่ว/ทิ้งไพ่',
      };
    case 'WIN':
      return {
        Icon: Trophy,
        badgeClass: 'bg-[#FFB703] text-[#0B0D1A]',
        label: 'ชนะเกม',
      };
    default: {
      if (item?.type === 'attack') {
        return {
          Icon: Skull,
          badgeClass: 'bg-[#8338EC] text-white',
          label: 'โจมตี',
        };
      }
      if (item?.type === 'drug') {
        return {
          Icon: Pill,
          badgeClass: 'bg-[#2EC4B6] text-[#0B0D1A]',
          label: 'กินยา',
        };
      }
      if (item?.type === 'therapy') {
        return {
          Icon: HeartHandshake,
          badgeClass: 'bg-[#FFB703] text-[#0B0D1A]',
          label: 'จิตบำบัด',
        };
      }
      return {
        Icon: Clock,
        badgeClass: 'bg-[#334155] text-[#CBD5E1]',
        label: 'ระบบ',
      };
    }
  }
}

function formatLogTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

/**
 * ฝั่งซ้ายของโซนกลาง (~35% ความกว้าง):
 * แสดงป้ายเทิร์น + จุดไฟ Action 2 ดวง, กองจั่ว, กองทิ้ง, แถบ Live Log แยกสีชัดเจน และ Modal ประวัติเหตุการณ์ทั้งหมด
 */
export default function TableCenter({
  game,
  myPlayerId,
  isSubmitting,
  onDrawCard,
}) {
  const [showFullLog, setShowFullLog] = useState(false);
  const [logFilter, setLogFilter] = useState('ALL'); // 'ALL' | 'EFFECTS'

  const playersList = game?.players || [];
  const isMyTurn = game?.currentTurnPlayerId === myPlayerId;
  const me = playersList.find((p) => p.playerId === myPlayerId);
  const currentTurnPlayer = playersList.find(
    (p) => p.playerId === game?.currentTurnPlayerId
  );
  const hasNoDraw = me?.statusEffects?.includes('no_draw_next');
  const turnMaxActions = game.turnMaxActions || 2;
  const isReducedActionTurn = turnMaxActions === 1;

  const canTapDraw =
    isMyTurn &&
    game.phase === 'ACTION_PHASE' &&
    game.actionsLeft > 0 &&
    !hasNoDraw &&
    !isSubmitting;

  const fullHistory = useMemo(
    () =>
      Array.isArray(game.eventHistory) && game.eventHistory.length > 0
        ? game.eventHistory
        : game.actionLog || [],
    [game.eventHistory, game.actionLog]
  );

  // เลือกเหตุการณ์เด่นล่าสุดมาโชว์บนแถบ Live Log (ไม่ให้ข้อความ "ถึงเทิร์นของ..." กลบเหตุการณ์โจมตีเมื่อกี้)
  const featuredLiveLog = useMemo(() => {
    if (fullHistory.length === 0) return null;
    const last = fullHistory[fullHistory.length - 1];
    if (last.type === 'turn' && fullHistory.length >= 2) {
      const prev = fullHistory[fullHistory.length - 2];
      if (prev && prev.type !== 'turn' && prev.type !== 'system') {
        return prev;
      }
    }
    return last;
  }, [fullHistory]);

  const effectLogsOnly = useMemo(
    () =>
      fullHistory.filter(
        (item) =>
          IMPACTFUL_CATEGORIES.has(item.eventCategory) ||
          item.type === 'attack' ||
          item.type === 'drug' ||
          item.type === 'therapy' ||
          item.type === 'win'
      ),
    [fullHistory]
  );

  const displayedModalLogs = useMemo(() => {
    const base = logFilter === 'EFFECTS' ? effectLogsOnly : fullHistory;
    return [...base].reverse();
  }, [logFilter, effectLogsOnly, fullHistory]);

  const tiltAngles = [-7, 5, -4, 8, -5, 4];
  const discardTilt = tiltAngles[(game.discardPileCount || 0) % tiltAngles.length];

  const renderCompactFeaturedLog = (log) => {
    if (!log) {
      return <span className="text-[10px] text-[#A5AED6] truncate">เริ่มเกมแล้ว!</span>;
    }

    const hasStructured = Boolean(log.actorName && log.impactText);
    if (!hasStructured) {
      return (
        <span className="text-[10px] font-semibold text-white truncate">
          {log.message}
        </span>
      );
    }

    const actorIsMe = log.actorId === myPlayerId;
    const targetIsMe = log.targetId === myPlayerId;
    const hasDistinctTarget =
      Boolean(log.targetName) &&
      (log.targetId !== log.actorId || log.eventCategory === 'SKIP_TURN');

    return (
      <span className="text-[10px] font-extrabold truncate inline-flex items-center gap-1 min-w-0">
        <span className="text-[#2EC4B6] shrink-0">
          {actorIsMe ? 'คุณ' : log.actorName}
        </span>
        {hasDistinctTarget && (
          <>
            <span className="text-[#A5AED6] shrink-0">➔</span>
            <span
              className={`shrink-0 ${
                targetIsMe
                  ? 'px-1 rounded bg-[#FF5A5F] text-white'
                  : 'text-[#FF5A5F]'
              }`}
            >
              {targetIsMe ? 'คุณ!' : log.targetName}
            </span>
          </>
        )}
        <span className="text-[#FFB703] truncate">{log.impactText}</span>
      </span>
    );
  };

  return (
    <>
      <div className="w-[34%] min-w-[198px] sm:min-w-[232px] max-w-[330px] h-tall:max-w-[420px] h-full min-h-0 rounded-2xl h-tall:rounded-3xl bg-[#1A1E38]/90 border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] p-1.5 sm:p-2 h-tall:p-3.5 flex flex-col justify-between gap-1 h-tall:gap-2 shrink-0 relative">
        {/* แถวบน: ป้ายเทิร์น + จุดไฟ Action */}
        <div
          className={`rounded-xl h-tall:rounded-2xl px-2 sm:px-2.5 h-tall:px-3.5 py-0.5 sm:py-1 h-tall:py-2 border-2 border-[#0B0D1A] flex items-center justify-between gap-1.5 shrink-0 ${
            isMyTurn ? 'bg-[#2EC4B6] text-[#0B0D1A]' : 'bg-[#252B4D] text-white'
          }`}
        >
          <div className="min-w-0 flex items-center gap-1">
            {isMyTurn ? (
              <span className="inline-flex items-center gap-1 text-[10.5px] sm:text-[11px] h-tall:text-sm font-extrabold text-[#0B0D1A] truncate">
                <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 h-tall:w-4 h-tall:h-4 shrink-0" />
                <span>ตาของคุณ!</span>
              </span>
            ) : (
              <span className="text-[10.5px] sm:text-[11px] h-tall:text-sm font-bold text-white truncate">
                ตา: <strong className="text-[#FFB703]">{game.currentTurnPlayerName}</strong>
              </span>
            )}

            {currentTurnPlayer?.statusEffects?.map((eff) => (
              <span
                key={eff}
                className={`inline-flex items-center gap-0.5 text-[8.5px] font-extrabold px-1.5 py-[1px] rounded-full border border-[#0B0D1A] text-white shrink-0 ${
                  eff === 'reduce_action_next' ? 'bg-[#F97316]' : 'bg-[#FF5A5F]'
                }`}
              >
                {eff === 'reduce_action_next' ? (
                  <BatteryLow className="w-2.5 h-2.5" />
                ) : (
                  <Ban className="w-2 h-2" />
                )}
                {STATUS_EFFECT_META[eff]?.shortLabel || eff}
              </span>
            ))}
          </div>

          {/* จุดไฟ Action (ปกติ 2/2 ดวง • หากติดสถานะหมดแรงโชว์ชัดว่าเหลือ 1/1 ดวง) */}
          <div className="flex items-center gap-1 shrink-0">
            {isReducedActionTurn && (
              <BatteryLow
                className={`w-3.5 h-3.5 shrink-0 ${
                  isMyTurn ? 'text-[#B91C1C]' : 'text-[#F97316]'
                }`}
              />
            )}
            <span
              className={`text-[9px] font-mono font-extrabold ${
                isReducedActionTurn
                  ? isMyTurn
                    ? 'text-[#7F1D1D]'
                    : 'text-[#FFB703]'
                  : isMyTurn
                    ? 'text-[#0B0D1A]'
                    : 'text-[#A5AED6]'
              }`}
            >
              ACT {game.actionsLeft ?? 0}/{turnMaxActions}
            </span>
            {Array.from({ length: turnMaxActions }, (_, i) => i + 1).map((pip) => {
              const active = (game.actionsLeft || 0) >= pip;
              return (
                <div
                  key={pip}
                  className={`w-4 h-2.5 rounded-full border-[1.5px] border-[#0B0D1A] transition-all ${
                    active
                      ? isReducedActionTurn
                        ? 'bg-[#F97316]'
                        : 'bg-[#FFB703]'
                      : 'bg-[#131629]/60 opacity-45'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* แถวกลาง: กองจั่ว (ซ้อนเป็นปึก) & กองทิ้ง (วางเอียง) ปรับขนาด Fluid ตามความสูงจอ */}
        <div className="flex-1 min-h-0 flex items-center justify-center gap-3 sm:gap-5 h-tall:gap-7">
          {/* กองจั่ว */}
          <div className="flex items-center gap-1.5 sm:gap-2 h-tall:gap-3">
            <button
              type="button"
              data-anim-anchor="draw-pile"
              onClick={() => {
                if (canTapDraw) onDrawCard();
              }}
              disabled={!canTapDraw}
              className={`relative fluid-card-deck focus:outline-none transition-transform shrink-0 ${
                canTapDraw ? 'cursor-pointer active:translate-y-1' : 'cursor-default'
              }`}
            >
              <div className="absolute inset-0 translate-x-[3px] translate-y-[3px] h-tall:translate-x-[5px] h-tall:translate-y-[5px] rounded-xl h-tall:rounded-2xl bg-[#131629] border-2 border-[#0B0D1A]" />
              <div className="absolute inset-0 translate-x-[1.5px] translate-y-[1.5px] h-tall:translate-x-[2.5px] h-tall:translate-y-[2.5px] rounded-xl h-tall:rounded-2xl bg-[#252B4D] border-2 border-[#0B0D1A]" />
              <div
                className={`relative w-full h-full rounded-xl h-tall:rounded-2xl overflow-hidden border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] ${
                  canTapDraw ? 'ring-2 ring-[#FFB703]' : ''
                }`}
              >
                <VintageCardBack />
                {canTapDraw && (
                  <div className="absolute inset-x-0.5 bottom-1 py-[1px] h-tall:py-0.5 rounded bg-[#FFB703] text-[#0B0D1A] border border-[#0B0D1A] font-extrabold text-[7.5px] sm:text-[8px] h-tall:text-[10.5px] text-center">
                    แตะจั่ว!
                  </div>
                )}
              </div>
            </button>

            <div className="text-left leading-tight">
              <div className="text-[9px] sm:text-[9.5px] h-tall:text-xs font-bold text-[#A5AED6]">
                กองจั่ว
              </div>
              <div className="font-mono text-xs h-tall:text-base font-extrabold text-white">
                {game.drawPileCount}
              </div>
            </div>
          </div>

          {/* กองทิ้ง */}
          <div className="flex items-center gap-1.5 sm:gap-2 h-tall:gap-3">
            <div
              data-anim-anchor="discard-pile"
              className="relative fluid-card-deck flex items-center justify-center shrink-0"
            >
              <div className="absolute inset-0 rounded-xl h-tall:rounded-2xl border-2 border-dashed border-[#3B4275] bg-[#131629]/55 flex items-center justify-center">
                {!game.topDiscard && (
                  <span className="text-[8px] h-tall:text-xs font-extrabold text-[#A5AED6]/55">
                    ว่าง
                  </span>
                )}
              </div>

              {game.discardPileCount > 1 && (
                <div
                  className="absolute inset-[1px] rounded-xl h-tall:rounded-2xl bg-[#252B4D] border-2 border-[#0B0D1A] opacity-75"
                  style={{ transform: `rotate(${-discardTilt * 0.8}deg)` }}
                />
              )}

              <AnimatePresence mode="popLayout">
                {game.topDiscard && (
                  <motion.div
                    key={`${game.topDiscard.id}_${game.discardPileCount}`}
                    initial={{ scale: 1.16, opacity: 0, rotate: 0, rotateY: 85, y: 14 }}
                    animate={{ scale: 1, opacity: 1, rotate: discardTilt, rotateY: 0, y: 0 }}
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    style={{ perspective: 600 }}
                    className="relative z-10"
                  >
                    <VintageCard card={game.topDiscard} size="deck" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="text-left leading-tight">
              <div className="text-[9px] sm:text-[9.5px] h-tall:text-xs font-bold text-[#A5AED6]">
                กองทิ้ง
              </div>
              <div className="font-mono text-xs h-tall:text-base font-extrabold text-white">
                {game.discardPileCount}
              </div>
            </div>
          </div>
        </div>

        {/* แถวล่าง: Live Log แยกสีคนทำ / คนโดน / ผลลัพธ์ (แตะเพื่อเปิดประวัติทั้งหมด) */}
        <button
          type="button"
          onClick={() => setShowFullLog(true)}
          title="แตะเพื่อดูประวัติเหตุการณ์ทั้งหมด"
          className="w-full px-2 h-tall:px-3 py-0.5 sm:py-1 h-tall:py-2 rounded-xl h-tall:rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] hover:border-[#FFB703] flex items-center justify-between gap-1.5 text-left transition shrink-0"
        >
          <div className="min-w-0 flex-1 flex items-center gap-1.5 overflow-hidden">
            <ScrollText className="w-3 h-3 sm:w-3.5 sm:h-3.5 h-tall:w-4 h-tall:h-4 text-[#FFB703] shrink-0" />
            {renderCompactFeaturedLog(featuredLiveLog)}
          </div>
          <span className="inline-flex items-center gap-0.5 text-[8.5px] sm:text-[9px] h-tall:text-xs font-extrabold px-1.5 h-tall:px-2 py-0.5 rounded-md bg-[#252B4D] text-[#FFB703] shrink-0">
            <span>ประวัติ</span>
            <ChevronUp className="w-2.5 h-2.5 h-tall:w-3.5 h-tall:h-3.5" />
          </span>
        </button>
      </div>

      {/* Modal "ประวัติเหตุการณ์ทั้งหมด" (z-40 Modal ปกติ) */}
      <AnimatePresence>
        {showFullLog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowFullLog(false)}
            className="fixed inset-0 z-40 bg-black/78 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[min(92dvw,560px)] h-tall:max-w-[min(92dvw,720px)] max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] flex flex-col overflow-hidden"
            >
              {/* หัวตาราง + ปุ่มสลับตัวกรอง */}
              <div className="px-4 py-2.5 bg-[#252B4D] border-b-2 border-[#0B0D1A] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <ScrollText className="w-4 h-4 text-[#FFB703] shrink-0" />
                  <h3 className="text-xs sm:text-sm font-extrabold text-white truncate">
                    ประวัติเหตุการณ์ทั้งหมด ({fullHistory.length})
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setLogFilter('ALL')}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border-2 border-[#0B0D1A] transition ${
                      logFilter === 'ALL'
                        ? 'bg-[#FFB703] text-[#0B0D1A]'
                        : 'bg-[#131629] text-[#A5AED6]'
                    }`}
                  >
                    ทั้งหมด ({fullHistory.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogFilter('EFFECTS')}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border-2 border-[#0B0D1A] transition ${
                      logFilter === 'EFFECTS'
                        ? 'bg-[#FF5A5F] text-white'
                        : 'bg-[#131629] text-[#A5AED6]'
                    }`}
                  >
                    เฉพาะเอฟเฟกต์ ({effectLogsOnly.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFullLog(false)}
                    className="w-7 h-7 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none flex items-center justify-center text-white ml-1"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* รายการประวัติเรียงจากใหม่ไปเก่า */}
              <div className="flex-1 overflow-y-auto thin-scroll p-3 space-y-2">
                {displayedModalLogs.length === 0 ? (
                  <div className="py-8 text-center text-xs font-bold text-[#A5AED6]">
                    ยังไม่มีประวัติในหมวดนี้
                  </div>
                ) : (
                  displayedModalLogs.map((item, idx) => {
                    const { Icon, badgeClass, label } = getLogCategoryMeta(item);
                    const hasStructured = Boolean(item.actorName && item.impactText);
                    const actorIsMe = item.actorId === myPlayerId;
                    const targetIsMe = item.targetId === myPlayerId;
                    const hasDistinctTarget =
                      Boolean(item.targetName) &&
                      (item.targetId !== item.actorId ||
                        item.eventCategory === 'SKIP_TURN');
                    const isLatest = idx === 0;

                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl p-2.5 border-2 border-[#0B0D1A] flex items-start gap-2.5 ${
                          targetIsMe &&
                          item.type === 'attack'
                            ? 'bg-[#2B1728] ring-1 ring-[#FF5A5F]'
                            : isLatest
                              ? 'bg-[#171B34] ring-1 ring-[#FFB703]/60'
                              : 'bg-[#131629]'
                        }`}
                      >
                        {/* ไอคอนประเภทเหตุการณ์ */}
                        <div
                          className={`w-8 h-8 rounded-xl border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] flex items-center justify-center shrink-0 mt-0.5 ${badgeClass}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>

                        {/* รายละเอียดแยกสี คนทำ -> คนโดน -> ผลลัพธ์ */}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`text-[10px] font-extrabold px-2 py-0.2 rounded-full border border-[#0B0D1A] ${badgeClass}`}
                              >
                                {label}
                              </span>
                              {item.turnNumber && (
                                <span className="text-[10px] font-mono font-bold text-[#A5AED6]">
                                  เทิร์น #{item.turnNumber}
                                </span>
                              )}
                              {isLatest && (
                                <span className="text-[9.5px] font-extrabold px-1.5 rounded bg-[#FFB703] text-[#0B0D1A]">
                                  ล่าสุด
                                </span>
                              )}
                            </div>

                            <span className="text-[10px] font-mono text-[#A5AED6]/75">
                              {formatLogTime(item.timestamp)}
                            </span>
                          </div>

                          {hasStructured ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5 flex-wrap text-xs font-extrabold">
                                <span className="text-[#2EC4B6]">
                                  {actorIsMe
                                    ? `คุณ (${item.actorName})`
                                    : item.actorName}
                                </span>

                                {hasDistinctTarget && (
                                  <>
                                    <ArrowRight className="w-3.5 h-3.5 text-[#FFB703] shrink-0" />
                                    <span
                                      className={
                                        targetIsMe
                                          ? 'px-1.5 py-0.2 rounded-md bg-[#FF5A5F] text-white border border-[#0B0D1A]'
                                          : 'text-[#FF5A5F]'
                                      }
                                    >
                                      {targetIsMe
                                        ? `⚠️ คุณ (${item.targetName})`
                                        : item.targetName}
                                    </span>
                                  </>
                                )}

                                {item.cardName && (
                                  <span className="text-[11px] font-bold text-[#C5CCF0]">
                                    • {item.cardName}
                                  </span>
                                )}
                              </div>

                              <div className="inline-block px-2.5 py-1 rounded-xl bg-[#1E223D] border border-[#0B0D1A] text-xs font-extrabold text-[#FFB703]">
                                {item.headline ? `${item.headline} — ` : ''}
                                <span className="text-white">{item.impactText}</span>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs font-semibold text-[#E2E8F0] leading-snug">
                              {item.message}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
