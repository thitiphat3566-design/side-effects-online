import { useEffect, useState, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, ShieldCheck, Timer, PartyPopper, Pill } from 'lucide-react';
import VintageCard, { CardArtThumbnail } from '../VintageCard';
import { DISORDER_NAMES_TH } from '../../utils/gameHelpers';
import { playHeartbeatPulseSfx } from '../../utils/soundEffects';

export default function SideEffectOverlay({
  game,
  myPlayerId,
  soundEnabled = true,
  isSubmitting,
  onSlapSideEffect,
  onPassSideEffect,
}) {
  const win = game?.phase === 'SIDE_EFFECT_WINDOW' ? game.sideEffectWindow : null;
  const [remainingMs, setRemainingMs] = useState(10000);
  const [selectedSlapCardId, setSelectedSlapCardId] = useState('');
  const localDeadlineRef = useRef(0);

  // ซิงค์เวลาถอยหลังโดยอิง remainingMs / serverNow จาก Server เพื่อกันนาฬิกามือถือเพี้ยนและรองรับ Reconnect กลางคัน
  useEffect(() => {
    if (!win?.endsAt) return undefined;

    if (typeof win.remainingMs === 'number') {
      localDeadlineRef.current = Date.now() + Math.max(0, win.remainingMs);
    } else if (typeof win.serverNow === 'number') {
      const clockOffset = Date.now() - win.serverNow;
      localDeadlineRef.current = win.endsAt + clockOffset;
    } else {
      localDeadlineRef.current = win.endsAt;
    }

    const updateTimer = () => {
      const left = Math.max(0, localDeadlineRef.current - Date.now());
      setRemainingMs(left);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 50);
    return () => clearInterval(interval);
  }, [win?.windowId, win?.endsAt, win?.remainingMs, win?.serverNow]);

  const slappableCards = useMemo(() => {
    if (!win || !game?.myHand) return [];
    const allowedIds = new Set(win.canSlapCardIds || []);
    return game.myHand.filter((c) => allowedIds.has(c.id));
  }, [win, game?.myHand]);

  useEffect(() => {
    if (slappableCards.length > 0) {
      setSelectedSlapCardId((prev) =>
        slappableCards.some((c) => c.id === prev) ? prev : slappableCards[0].id
      );
    } else {
      setSelectedSlapCardId('');
    }
  }, [slappableCards]);

  const activeSlapCard =
    slappableCards.find((c) => c.id === selectedSlapCardId) || slappableCards[0] || null;

  const isUrgent = Boolean(win && remainingMs <= 3000);
  const soundRef = useRef(soundEnabled);
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (!win) return undefined;
    playHeartbeatPulseSfx(soundRef.current, isUrgent);
    const intervalMs = isUrgent ? 450 : 1000;
    const timer = setInterval(() => {
      if (localDeadlineRef.current - Date.now() > 80) {
        playHeartbeatPulseSfx(soundRef.current, isUrgent);
      }
    }, intervalMs);
    return () => clearInterval(timer);
  }, [Boolean(win), isUrgent, win?.endsAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!win) return null;

  const isDrugTaker = win.drugPlayerId === myPlayerId;
  const hasPassed = Boolean(win.hasViewerPassed);
  const totalDuration = win.durationMs || 10000;
  const progressPct = Math.min(100, Math.max(0, (remainingMs / totalDuration) * 100));
  const secondsText = (remainingMs / 1000).toFixed(1);
  const totalOpponents = Math.max(
    1,
    typeof win.onlineOpponentCount === 'number' && win.onlineOpponentCount > 0
      ? win.onlineOpponentCount
      : (game.players?.length || 2) - 1
  );
  const passedCount =
    typeof win.passedOnlineCount === 'number'
      ? win.passedOnlineCount
      : win.passedPlayerIds?.length || 0;

  const treatedDisorderName =
    win.targetDisorderName ||
    DISORDER_NAMES_TH[win.targetDisorderKey || win.drugCard?.treats] ||
    win.drugCard?.treats ||
    'ไม่ระบุ';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-60 bg-[#131629]/84 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3 overflow-hidden"
      >
        {/* ขอบจอนีออนเหลือง-แดงกะพริบสไตล์ปาร์ตี้ */}
        <div
          className={`fixed inset-0 pointer-events-none z-0 ${
            isUrgent ? 'heartbeat-vignette-urgent' : 'heartbeat-vignette-normal'
          }`}
        />

        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-[min(92dvw,680px)] h-tall:max-w-[min(92dvw,820px)] max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] overflow-hidden flex flex-col"
        >
          {/* แถบเวลานีออนเหลือง-แดงวิ่งถอยหลัง 10 วินาที */}
          <div className="w-full h-3 bg-[#131629] border-b-[2.5px] border-[#0B0D1A] overflow-hidden p-0.5 shrink-0">
            <div
              className={`h-full rounded-full neon-party-bar transition-[width] duration-75 ${
                isUrgent ? 'animate-pulse brightness-110' : ''
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex-1 min-h-0 p-3 sm:p-3.5 flex flex-row items-center gap-3.5 sm:gap-4 overflow-y-auto thin-scroll">
            {/* ซ้าย: โชว์ภาพการ์ดยาที่กิน (พร้อมแอนิเมชัน <AnimatedCardArt />) + ป้ายโรคที่รักษาเสมอ */}
            <div className="shrink-0 flex flex-col items-center gap-1.5">
              <div className="rounded-2xl ring-2 ring-[#2EC4B6]">
                <VintageCard
                  card={win.drugCard}
                  size="cutin"
                  isActive={true}
                />
              </div>

              <div className="px-2.5 py-1 rounded-xl bg-[#2EC4B6] text-[#0B0D1A] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] inline-flex items-center gap-1 text-[11px] font-extrabold max-w-[155px]">
                <Pill className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">รักษา: โรค{treatedDisorderName}</span>
              </div>
            </div>

            {/* ขวา: ชื่อคนกินยา + โรคที่รักษา + รายการผลข้างเคียง + ปุ่มยัดโรคทันที */}
            <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#FFB703] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] flex items-center justify-center shrink-0 -rotate-6">
                    <PartyPopper className="w-5 h-5 text-[#0B0D1A]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase text-[#FFB703]">
                      💊 จังหวะผลข้างเคียง 10 วินาที!
                    </div>
                    <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                      {isDrugTaker ? (
                        <>
                          คุณกิน <span className="text-[#2EC4B6]">{win.drugCard?.name}</span>!
                        </>
                      ) : (
                        <>
                          <span className="text-[#FFB703]">{win.drugPlayerName}</span> กิน
                          <span className="text-[#2EC4B6]"> {win.drugCard?.name}</span>!
                        </>
                      )}
                    </h3>
                    <div className="text-[11px] font-bold text-[#D6DCFA] truncate">
                      แปะรักษา <strong className="text-[#2EC4B6]">โรค{treatedDisorderName}</strong>
                    </div>
                  </div>
                </div>

                <div
                  className={`px-2.5 py-1 rounded-xl font-mono text-sm sm:text-base font-extrabold border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] inline-flex items-center gap-1 shrink-0 ${
                    isUrgent
                      ? 'bg-[#FF5A5F] text-white animate-bounce'
                      : 'bg-[#FFB703] text-[#0B0D1A]'
                  }`}
                >
                  <Timer className="w-4 h-4" />
                  <span>{secondsText}s</span>
                </div>
              </div>

              {/* กล่องแสดงรายการผลข้างเคียงของยานี้ชัดเจน */}
              <div className="rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] p-2.5 space-y-1.5">
                <div className="text-[11px] font-semibold text-[#A5AED6]">
                  ผลข้างเคียงที่ยัดใส่{' '}
                  <strong className="text-white">
                    {isDrugTaker ? 'คุณ' : win.drugPlayerName}
                  </strong>{' '}
                  ได้:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(win.drugCard?.sideEffects || []).map((seKey) => {
                    const eligible = (win.eligibleDisorderKeys || []).includes(seKey);
                    const inMyHand = slappableCards.some((c) => c.disorderKey === seKey);
                    return (
                      <span
                        key={seKey}
                        className={`text-xs px-2.5 py-0.5 rounded-full border-2 border-[#0B0D1A] font-extrabold ${
                          eligible
                            ? inMyHand
                              ? 'bg-[#FFB703] text-[#0B0D1A] ring-2 ring-[#FF5A5F]'
                              : 'bg-[#FF5A5F] text-white'
                            : 'bg-[#252B4D] text-[#A5AED6]/60 line-through'
                        }`}
                      >
                        โรค{DISORDER_NAMES_TH[seKey] || seKey}
                        {!eligible ? ' (มีแล้ว)' : inMyHand ? ' ★ คุณมี!' : ''}
                      </span>
                    );
                  })}
                </div>
              </div>

              {isDrugTaker ? (
                <div className="rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] p-2.5 text-center space-y-0.5">
                  <p className="text-xs sm:text-sm font-extrabold text-[#2EC4B6]">
                    ภาวนาให้รอด! รอลุ้นว่าเพื่อนจะมีโรคยัดไหม...
                  </p>
                  <p className="text-xs font-semibold text-[#A5AED6]">
                    เพื่อนกดผ่านแล้ว {passedCount} / {totalOpponents} คน
                  </p>
                </div>
              ) : activeSlapCard ? (
                <div className="space-y-1.5">
                  {slappableCards.length > 1 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10.5px] font-bold text-[#A5AED6]">
                        เลือกใบที่จะยัด:
                      </span>
                      {slappableCards.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedSlapCardId(c.id)}
                          className={`px-2.5 py-0.5 rounded-xl text-[11px] font-extrabold border-2 border-[#0B0D1A] ${
                            c.id === activeSlapCard?.id
                              ? 'bg-[#FFB703] text-[#0B0D1A]'
                              : 'bg-[#131629] text-[#A5AED6]'
                          }`}
                        >
                          โรค{c.name}
                        </button>
                      ))}
                    </div>
                  )}

                  <motion.button
                    type="button"
                    animate={!hasPassed ? { scale: [1, 1.025, 1] } : { scale: 1 }}
                    transition={{ duration: 0.85, repeat: Infinity, ease: 'easeInOut' }}
                    disabled={isSubmitting || hasPassed}
                    onClick={() => onSlapSideEffect(activeSlapCard.id)}
                    className="w-full py-2.5 sm:py-3 px-3 rounded-2xl bg-[#FF5A5F] hover:brightness-105 text-white font-extrabold text-sm sm:text-base border-[3px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] active:translate-y-1 active:shadow-[0_1px_0_#0B0D1A] inline-flex items-center justify-center gap-2.5 disabled:opacity-45 transition-all"
                  >
                    <div className="w-7 h-9 rounded-lg overflow-hidden border-2 border-[#0B0D1A] bg-[#2D1F3D] shrink-0">
                      <CardArtThumbnail card={activeSlapCard} />
                    </div>
                    <Zap className="w-5 h-5 fill-current text-[#FFB703] shrink-0" />
                    <span className="truncate">ยัดโรค{activeSlapCard.name}เลย!</span>
                  </motion.button>

                  <button
                    type="button"
                    disabled={isSubmitting || hasPassed}
                    onClick={onPassSideEffect}
                    className="w-full py-1.5 rounded-xl bg-[#2A3059] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-[#A5AED6] hover:text-white text-xs font-extrabold disabled:opacity-50 transition-all"
                  >
                    {hasPassed ? 'กดผ่านแล้ว • รอเพื่อนคนอื่น...' : 'ใจดีปล่อยผ่าน'}
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="px-3 py-1.5 rounded-xl bg-[#131629] border-2 border-[#0B0D1A] text-xs font-semibold text-[#A5AED6] text-center">
                    ในมือคุณไม่มีการ์ดโรคที่ตรงกับผลข้างเคียงของยานี้
                  </div>

                  <button
                    type="button"
                    disabled={isSubmitting || hasPassed}
                    onClick={onPassSideEffect}
                    className={`w-full py-2 rounded-xl font-extrabold text-sm inline-flex items-center justify-center gap-2 border-2 border-[#0B0D1A] transition-all ${
                      hasPassed
                        ? 'bg-[#131629] text-[#2EC4B6]'
                        : 'bg-[#2EC4B6] text-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {hasPassed
                        ? `กดผ่านแล้ว (${passedCount}/${totalOpponents})`
                        : 'กดผ่าน!'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
