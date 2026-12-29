import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  Sparkles,
  Crosshair,
  Hand,
  Check,
  ChevronRight,
} from 'lucide-react';
import VintageCard from '../VintageCard';

// เหตุการณ์จากการ์ดสีม่วงและตอนโดนยัดโรคข้างเคียง: ห้ามมีตัวนับเวลาปิดอัตโนมัติ ให้ผู้เล่นกด "รับทราบ" เอง
const MANUAL_DISMISS_EVENT_TYPES = new Set([
  'EPISODE',
  'RELAPSE',
  'MISDIAGNOSIS',
  'SLAP_SIDE_EFFECT',
  'SKIP_TURN',
]);

const HEAVY_ATTACK_TYPES = new Set([
  'EPISODE',
  'RELAPSE',
  'MISDIAGNOSIS',
  'SLAP_SIDE_EFFECT',
  'SKIP_TURN',
]);

const TAP_GUARD_MS = 500; // หน่วงกันมือลั่น 0.5 วินาทีแรกหลังเด้งขึ้นมา
const THERAPY_AUTO_DISMISS_MS = 3000; // การ์ดบำบัด (THERAPY) ปิดอัตโนมัติใน 3.0 วินาที

/**
 * คืนค่าระยะเวลาปิดอัตโนมัติ (ms) หรือ null หากต้องรอให้ผู้เล่นกด "รับทราบ" เอง
 * - การ์ดสีม่วง (EPISODE, RELAPSE, MISDIAGNOSIS), โดนยัดโรคข้างเคียง (SLAP_SIDE_EFFECT), ข้ามเทิร์น (SKIP_TURN): null (ไม่มีนับถอยหลัง)
 * - การ์ดบำบัด (THERAPY): 3000 ms (3.0 วินาที)
 */
export function getAutoDismissDurationMs(event) {
  if (!event) return null;
  if (MANUAL_DISMISS_EVENT_TYPES.has(event.type)) {
    return null;
  }
  return THERAPY_AUTO_DISMISS_MS;
}

function getEventVisualStyle(event, isTargetingMe) {
  if (event?.type === 'THERAPY') {
    return {
      panelBg: 'bg-[#1E2A2F]',
      outerRing: 'ring-2 ring-[#2EC4B6]/60',
      headlineColor: 'text-[#2EC4B6]',
      impactBoxClass: 'bg-[#2EC4B6] text-[#0B0D1A]',
      progressBarClass: 'bg-[#2EC4B6]',
      confirmBtnClass: 'bg-[#2EC4B6] text-[#0B0D1A]',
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
      confirmBtnClass: 'bg-[#FF5A5F] text-white',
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
      confirmBtnClass: 'bg-[#FFB703] text-[#0B0D1A]',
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
    confirmBtnClass: 'bg-[#2EC4B6] text-[#0B0D1A]',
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
 * EffectShowcaseOverlay (Client-Only Queue):
 * - แสดงผลทีละเหตุการณ์จากคิว (Event Queue) โดยไม่บล็อกหรือหยุดเกมฝั่ง Server
 * - การ์ดสีม่วง (EPISODE, RELAPSE, MISDIAGNOSIS) และโดนยัดโรคข้างเคียง: ไม่มีตัวนับเวลาและไม่มี Progress Bar
 *   ค้างไว้ให้อ่านสบายๆ จนกว่าจะกดปุ่ม "รับทราบ" / "ถัดไป (เหลืออีก X)" หรือแตะพื้นที่ด้านนอก (หลัง 0.5 วิกันมือลั่น)
 * - การ์ดบำบัด (THERAPY): ปิดอัตโนมัติใน 3.0 วินาที พร้อม Progress Bar (หรือกดปิดเองได้)
 * - พักการแสดงชั่วคราวหากเกมเข้าสู่ช่วง SIDE_EFFECT_WINDOW เพื่อไม่ให้บังหน้าต่างนับถอยหลัง 10 วิของยา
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
  const autoDismissMs = getAutoDismissDurationMs(visibleEvent);
  const isManualOnly = autoDismissMs === null;
  const remainingQueueCount = Math.max(0, queueLength - 1);

  useEffect(() => {
    if (!visibleEvent?.id) {
      setCanDismiss(false);
      return undefined;
    }

    setCanDismiss(false);

    const guardTimer = setTimeout(() => {
      setCanDismiss(true);
    }, TAP_GUARD_MS);

    let autoCloseTimer = null;
    if (typeof autoDismissMs === 'number' && autoDismissMs > 0) {
      autoCloseTimer = setTimeout(() => {
        if (onDismiss) onDismiss(visibleEvent.id);
      }, autoDismissMs);
    }

    return () => {
      clearTimeout(guardTimer);
      if (autoCloseTimer) clearTimeout(autoCloseTimer);
    };
  }, [visibleEvent?.id, autoDismissMs, onDismiss]);

  const isHeavyAttack = Boolean(
    visibleEvent && HEAVY_ATTACK_TYPES.has(visibleEvent.type)
  );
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

  const handleDismissNow = () => {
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

      {/* ป้าย Cut-in แนวนอน 2 คอลัมน์ พร้อมระบบคิวฝั่ง Client (z-50) */}
      <AnimatePresence mode="wait">
        {visibleEvent && (
          <motion.div
            key={visibleEvent.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={handleDismissNow}
            className={`fixed inset-0 z-50 bg-[#0B0D1A]/75 backdrop-blur-[3px] flex items-center justify-center p-2.5 sm:p-3 select-none ${
              canDismiss ? 'cursor-pointer' : 'cursor-default'
            }`}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: -12 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-[min(92dvw,590px)] h-tall:max-w-[min(92dvw,720px)] max-h-[90dvh] overflow-y-auto thin-scroll rounded-3xl ${visual.panelBg} ${visual.outerRing} border-[3.5px] border-[#0B0D1A] shadow-[0_10px_0_#0B0D1A] flex flex-col cursor-default`}
            >
              {/* เนื้อหา 2 คอลัมน์ซ้าย-ขวา (เหมาะกับจอมือถือแนวนอน) */}
              <div className="p-3.5 sm:p-4 h-tall:p-5 flex flex-row items-center gap-3.5 sm:gap-4 h-tall:gap-5">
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

                {/* ฝั่งขวา: ข้อมูลชัดเจน 3 บรรทัด อ่านง่ายสบายตา */}
                <div className="flex-1 min-w-0 flex flex-col justify-center gap-2 sm:gap-2.5">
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
                      <span className="text-[#2EC4B6] truncate max-w-[115px] h-tall:max-w-[160px]">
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
                            className={`truncate max-w-[115px] h-tall:max-w-[160px] ${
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
                        className={`text-[10px] h-tall:text-xs font-extrabold px-2 py-0.5 rounded-full border border-[#0B0D1A] ${visual.categoryTagClass}`}
                      >
                        {visual.categoryTag}
                      </span>
                      {visibleEvent.card?.name && (
                        <span className="text-[11px] h-tall:text-xs font-bold text-[#C5CCF0] truncate">
                          การ์ด: {visibleEvent.card.name}
                        </span>
                      )}
                    </div>
                    <h2
                      className={`text-lg sm:text-2xl h-tall:text-3xl font-extrabold tracking-wide leading-tight drop-shadow-[0_2px_0_#0B0D1A] ${visual.headlineColor}`}
                    >
                      {visibleEvent.headline}
                    </h2>
                  </div>

                  {/* บรรทัดที่ 3: กล่องไฮไลต์สีตัดกันแสดงผลลัพธ์ (impactText) ตัวใหญ่ชัดเจน */}
                  <div
                    className={`w-full rounded-2xl px-3.5 py-2.5 h-tall:py-3 border-[2.5px] border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] flex items-center gap-2 ${visual.impactBoxClass}`}
                  >
                    {isTargetingMe && (
                      <AlertTriangle className="w-5 h-5 shrink-0" />
                    )}
                    <span className="text-sm sm:text-lg h-tall:text-xl font-extrabold leading-snug">
                      {visibleEvent.impactText}
                    </span>
                  </div>
                </div>
              </div>

              {/* แถบล่าง:
                  - การ์ดสีม่วง & ยัดผลข้างเคียง: ไม่มี Progress Bar / ไม่มีตัวนับเวลา ค้างจนกว่าจะกดปุ่ม "รับทราบ" หรือ "ถัดไป (เหลืออีก X)"
                  - การ์ดบำบัด (THERAPY): แสดง Progress Bar ปิดอัตโนมัติใน 3 วิ พร้อมปุ่มกดปิดเองได้ */}
              <div className="bg-[#131629] border-t-2 border-[#0B0D1A] px-3.5 py-2 flex flex-col gap-1.5">
                {!isManualOnly && autoDismissMs && (
                  <div className="w-full h-1.5 rounded-full bg-[#252B4D] overflow-hidden">
                    <motion.div
                      key={`bar_${visibleEvent.id}`}
                      initial={{ scaleX: 1 }}
                      animate={{ scaleX: 0 }}
                      transition={{
                        duration: autoDismissMs / 1000,
                        ease: 'linear',
                      }}
                      style={{ transformOrigin: 'left' }}
                      className={`h-full w-full rounded-full ${visual.progressBarClass}`}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 text-[10.5px] sm:text-xs font-bold truncate transition-opacity ${
                      canDismiss ? 'text-[#D6DCFA] opacity-100' : 'text-[#A5AED6]/45'
                    }`}
                  >
                    <Hand className="w-3.5 h-3.5 text-[#FFB703] shrink-0" />
                    <span className="truncate">
                      {!canDismiss
                        ? 'กำลังแสดงเอฟเฟกต์...'
                        : isManualOnly
                          ? 'แตะพื้นที่ด้านนอก หรือกดปุ่มเพื่อปิด'
                          : 'ปิดอัตโนมัติใน 3 วิ (หรือแตะเพื่อปิด)'}
                    </span>
                  </span>

                  <button
                    type="button"
                    disabled={!canDismiss}
                    onClick={handleDismissNow}
                    className={`shrink-0 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-xl font-extrabold text-xs sm:text-sm border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none inline-flex items-center gap-1.5 transition-all disabled:opacity-45 disabled:pointer-events-none ${
                      remainingQueueCount > 0
                        ? 'bg-[#FFB703] text-[#0B0D1A]'
                        : visual.confirmBtnClass
                    }`}
                  >
                    {remainingQueueCount > 0 ? (
                      <>
                        <span>ถัดไป (เหลืออีก {remainingQueueCount})</span>
                        <ChevronRight className="w-4 h-4 shrink-0" />
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 shrink-0" />
                        <span>รับทราบ</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
