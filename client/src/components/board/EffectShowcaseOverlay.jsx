import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Crosshair,
  Hand,
} from 'lucide-react';
import VintageCard from '../VintageCard';

const HEAVY_EVENT_TYPES = new Set([
  'EPISODE',
  'RELAPSE',
  'MISDIAGNOSIS',
  'SLAP_SIDE_EFFECT',
  'SKIP_TURN',
]);

const TAP_GUARD_MS = 500; // หน่วงกันมือลั่น 0.5 วินาทีแรกหลังเด้งขึ้นมา

/**
 * คำนวณระยะเวลาแสดงผลตามประเภทเอฟเฟกต์:
 * - เอฟเฟกต์หนัก / โดนแกล้ง (Episode, Relapse, Misdiagnosis, โดนยัดโรค, ข้ามเทิร์น): 4.0 วินาที
 * - เอฟเฟกต์ทั่วไป (Therapy): 3.0 วินาที
 */
export function getShowcaseDurationMs(event) {
  if (!event) return 3000;
  if (HEAVY_EVENT_TYPES.has(event.type)) return 4000;
  return 3000;
}

function getEventVisualStyle(event, isTargetingMe) {
  if (event?.type === 'THERAPY') {
    return {
      panelBg: 'bg-[#1E2A2F]',
      outerRing: 'ring-2 ring-[#2EC4B6]/60',
      headlineColor: 'text-[#2EC4B6]',
      impactBoxClass: 'bg-[#2EC4B6] text-[#0B0D1A]',
      progressBarClass: 'bg-[#2EC4B6]',
      categoryTag: '💚 จิตบำบัด',
      categoryTagClass: 'bg-[#FFB703] text-[#0B0D1A]',
    };
  }

  if (isTargetingMe) {
    return {
      panelBg: 'bg-[#2B1728]',
      outerRing: 'ring-4 ring-[#FF5A5F]',
      headlineColor: 'text-white',
      impactBoxClass: 'bg-[#FFB703] text-[#0B0D1A]',
      progressBarClass: 'bg-[#FF5A5F]',
      categoryTag:
        event?.type === 'SLAP_SIDE_EFFECT'
          ? '⚡ ผลข้างเคียง'
          : event?.type === 'SKIP_TURN'
            ? '⏭️ ข้ามเทิร์น'
            : event?.type === 'RELAPSE'
              ? '🔄 อาการทรุด'
              : event?.type === 'MISDIAGNOSIS'
                ? '🔀 สลับโรค'
                : '💀 อาการกำเริบ',
      categoryTagClass: 'bg-[#FF5A5F] text-white',
    };
  }

  if (event?.type === 'SLAP_SIDE_EFFECT') {
    return {
      panelBg: 'bg-[#2A1A2D]',
      outerRing: 'ring-2 ring-[#FF5A5F]/75',
      headlineColor: 'text-[#FFB703]',
      impactBoxClass: 'bg-[#FF5A5F] text-white',
      progressBarClass: 'bg-[#FFB703]',
      categoryTag: '⚡ ยัดผลข้างเคียง!',
      categoryTagClass: 'bg-[#FF5A5F] text-white',
    };
  }

  return {
    panelBg: 'bg-[#231C42]',
    outerRing: 'ring-2 ring-[#8338EC]',
    headlineColor: 'text-[#FFB703]',
    impactBoxClass: 'bg-[#FFB703] text-[#0B0D1A]',
    progressBarClass: 'bg-[#A855F7]',
    categoryTag:
      event?.type === 'SKIP_TURN'
        ? '⏭️ ข้ามเทิร์น'
        : event?.type === 'RELAPSE'
          ? '🔄 อาการทรุด'
          : event?.type === 'MISDIAGNOSIS'
            ? '🔀 วินิจฉัยผิดพลาด'
            : '💀 อาการกำเริบ',
    categoryTagClass: 'bg-[#8338EC] text-white',
  };
}

/**
 * EffectShowcaseOverlay:
 * - แสดงผลทีละเหตุการณ์จากคิว (Event Queue) ไม่ทับกัน
 * - พักการแสดงชั่วคราวหากเกมเข้าสู่ช่วง SIDE_EFFECT_WINDOW เพื่อไม่ให้บังหน้าต่างนับถอยหลัง 10 วิ
 * - แตะเพื่อปิดทันที (Tap to Dismiss) หลังผ่านช่วงกันมือลั่น 0.5 วินาทีแรก
 * - เลย์เอาต์แนวนอน 2 คอลัมน์ อ่านจบในเสี้ยววินาทีสำหรับจอมือถือ Landscape
 */
export default function EffectShowcaseOverlay({
  event,
  queueLength = 0,
  myPlayerId,
  isPaused = false,
  redFlashActive = false,
  onDismiss,
}) {
  const [canDismiss, setCanDismiss] = useState(false);
  const visibleEvent = isPaused ? null : event;
  const durationMs = getShowcaseDurationMs(visibleEvent);

  useEffect(() => {
    if (!visibleEvent?.id) {
      setCanDismiss(false);
      return undefined;
    }

    setCanDismiss(false);

    const guardTimer = setTimeout(() => {
      setCanDismiss(true);
    }, TAP_GUARD_MS);

    const autoCloseTimer = setTimeout(() => {
      if (onDismiss) onDismiss(visibleEvent.id);
    }, durationMs);

    return () => {
      clearTimeout(guardTimer);
      clearTimeout(autoCloseTimer);
    };
  }, [visibleEvent?.id, durationMs, onDismiss]);

  const isHeavyAttack = Boolean(visibleEvent && HEAVY_EVENT_TYPES.has(visibleEvent.type));
  const isTargetingMe = Boolean(
    visibleEvent && isHeavyAttack && visibleEvent.targetId === myPlayerId
  );
  const isActorMe = Boolean(visibleEvent && visibleEvent.actorId === myPlayerId);
  const isSelfAction = Boolean(
    visibleEvent &&
      visibleEvent.actorId &&
      visibleEvent.actorId === visibleEvent.targetId &&
      visibleEvent.type !== 'SKIP_TURN'
  );

  const actorLabel = isActorMe
    ? `คุณ (${visibleEvent?.actorName || 'ฉัน'})`
    : visibleEvent?.actorName || 'ระบบ';
  const targetLabel =
    visibleEvent?.targetId === myPlayerId
      ? `คุณ (${visibleEvent?.targetName || 'ฉัน'})`
      : visibleEvent?.targetName || 'เป้าหมาย';

  const visual = getEventVisualStyle(visibleEvent, isTargetingMe);

  const handleBackdropTap = () => {
    if (!visibleEvent || !canDismiss) return;
    if (onDismiss) onDismiss(visibleEvent.id);
  };

  return (
    <>
      {/* ขอบจอแวบสีแดงเมื่อเกิดการโจมตี */}
      <AnimatePresence>
        {redFlashActive && (
          <motion.div
            key="comic-edge-flash"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.92, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.52, ease: 'easeOut' }}
            style={{
              boxShadow:
                'inset 0 0 0 8px #FF5A5F, inset 0 0 60px rgba(255, 90, 95, 0.8)',
            }}
            className="fixed inset-0 z-[49] pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* ป้าย Cut-in แนวนอน 2 คอลัมน์ พร้อมระบบคิวและ Tap to Dismiss (z-50) */}
      <AnimatePresence mode="wait">
        {visibleEvent && (
          <motion.div
            key={visibleEvent.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleBackdropTap}
            className={`fixed inset-0 z-50 bg-[#0B0D1A]/75 backdrop-blur-[3px] flex items-center justify-center p-2.5 sm:p-3 select-none ${
              canDismiss ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: -12 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className={`w-full max-w-[min(92dvw,590px)] h-tall:max-w-[min(92dvw,720px)] max-h-[90dvh] overflow-y-auto thin-scroll rounded-3xl ${visual.panelBg} ${visual.outerRing} border-[3.5px] border-[#0B0D1A] shadow-[0_10px_0_#0B0D1A] flex flex-col`}
            >
              {/* เนื้อหา 2 คอลัมน์ซ้าย-ขวา (เหมาะกับจอมือถือแนวนอน) */}
              <div className="p-3.5 sm:p-4 flex flex-row items-center gap-3.5 sm:gap-4">
                {/* ฝั่งซ้าย: ภาพการ์ดขยับได้ (<AnimatedCardArt isActive={true} />) */}
                {visibleEvent.card && (
                  <motion.div
                    initial={{ rotate: -8, scale: 0.86 }}
                    animate={{ rotate: -3, scale: 1 }}
                    transition={{ duration: 0.28, ease: 'easeOut' }}
                    className="shrink-0"
                  >
                    <VintageCard
                      card={visibleEvent.card}
                      size="cutin"
                      isActive={true}
                    />
                  </motion.div>
                )}

                {/* ฝั่งขวา: ข้อมูลชัดเจน 3 บรรทัด อ่านจบในเสี้ยววินาที */}
                <div className="flex-1 min-w-0 flex flex-col justify-center gap-2.5">
                  {/* บรรทัดที่ 1: ป้ายบอกคนทำ ➔ คนโดน (พร้อมป้ายเตือนสีแดงสว่างเมื่อเราโดนเอง!) */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isTargetingMe && (
                      <motion.span
                        animate={{ scale: [1, 1.06, 1] }}
                        transition={{ duration: 0.65, repeat: Infinity }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#FF5A5F] text-white font-extrabold text-xs sm:text-sm border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A]"
                      >
                        <span>⚠️ คุณโดนเต็มๆ!</span>
                      </motion.span>
                    )}

                    {!isTargetingMe && isActorMe && isHeavyAttack && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xl bg-[#2EC4B6] text-[#0B0D1A] font-extrabold text-[11px] border-2 border-[#0B0D1A]">
                        <Crosshair className="w-3 h-3" />
                        <span>คุณโจมตี!</span>
                      </span>
                    )}

                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#131629] border-2 border-[#0B0D1A] text-xs font-extrabold max-w-full">
                      <span className="text-[#2EC4B6] truncate max-w-[110px]">
                        {actorLabel}
                      </span>
                      {isSelfAction ? (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-[#FFB703] shrink-0" />
                          <span className="text-[#FFB703] shrink-0">รักษาตัวเอง</span>
                        </>
                      ) : (
                        <>
                          <ArrowRight className="w-3.5 h-3.5 text-[#FFB703] shrink-0" />
                          <span
                            className={`truncate max-w-[110px] ${
                              isTargetingMe ? 'text-[#FF5A5F]' : 'text-[#FFB703]'
                            }`}
                          >
                            {targetLabel}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* บรรทัดที่ 2: ชื่อการ์ด / หัวข้อเหตุการณ์ตัวใหญ่หนา (headline) */}
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-[#0B0D1A] ${visual.categoryTagClass}`}
                      >
                        {visual.categoryTag}
                      </span>
                      {visibleEvent.card?.name && (
                        <span className="text-[11px] font-bold text-[#C5CCF0] truncate">
                          การ์ด: {visibleEvent.card.name}
                        </span>
                      )}
                    </div>
                    <h2
                      className={`text-lg sm:text-2xl font-extrabold tracking-wide leading-tight drop-shadow-[0_2px_0_#0B0D1A] ${visual.headlineColor}`}
                    >
                      {visibleEvent.headline}
                    </h2>
                  </div>

                  {/* บรรทัดที่ 3: กล่องไฮไลต์สีตัดกันแสดงผลลัพธ์ (impactText) ตัวใหญ่ชัดเจน */}
                  <div
                    className={`w-full rounded-2xl px-3.5 py-2.5 border-[2.5px] border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] flex items-center gap-2 ${visual.impactBoxClass}`}
                  >
                    {isTargetingMe && (
                      <AlertTriangle className="w-5 h-5 shrink-0" />
                    )}
                    <span className="text-sm sm:text-lg font-extrabold leading-snug">
                      {visibleEvent.impactText}
                    </span>
                  </div>
                </div>
              </div>

              {/* แถบล่าง: Progress Bar วิ่งถอยหลัง + ข้อความ "แตะหน้าจอเพื่อปิด" */}
              <div className="bg-[#131629] border-t-2 border-[#0B0D1A] px-3.5 py-1.5 flex flex-col gap-1">
                <div className="w-full h-1.5 rounded-full bg-[#252B4D] overflow-hidden">
                  <motion.div
                    key={`bar_${visibleEvent.id}`}
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{
                      duration: durationMs / 1000,
                      ease: 'linear',
                    }}
                    style={{ transformOrigin: 'left' }}
                    className={`h-full w-full rounded-full ${visual.progressBarClass}`}
                  />
                </div>

                <div className="flex items-center justify-between text-[10.5px] font-bold">
                  <span
                    className={`inline-flex items-center gap-1 transition-opacity ${
                      canDismiss ? 'text-[#D6DCFA] opacity-100' : 'text-[#A5AED6]/45'
                    }`}
                  >
                    <Hand className="w-3 h-3 text-[#FFB703]" />
                    <span>
                      {canDismiss ? 'แตะหน้าจอเพื่อปิด' : 'อ่านผลเอฟเฟกต์สักครู่...'}
                    </span>
                  </span>

                  <div className="flex items-center gap-2">
                    {queueLength > 1 && (
                      <span className="px-2 py-0.2 rounded-full bg-[#8338EC] text-white text-[10px] font-extrabold border border-[#0B0D1A]">
                        รอแสดงอีก +{queueLength - 1}
                      </span>
                    )}
                    <span className="font-mono text-[10px] text-[#A5AED6]">
                      {(durationMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
