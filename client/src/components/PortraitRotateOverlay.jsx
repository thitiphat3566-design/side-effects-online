import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Pill, Sparkles } from 'lucide-react';

function checkIsPortraitViewport() {
  if (typeof window === 'undefined') return false;
  const widthLessThanHeight = window.innerWidth < window.innerHeight;
  if (!widthLessThanHeight) return false;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(orientation: portrait)').matches && widthLessThanHeight;
  }
  return widthLessThanHeight;
}

export default function PortraitRotateOverlay() {
  const [isPortrait, setIsPortrait] = useState(() => checkIsPortraitViewport());
  const [dismissedManually, setDismissedManually] = useState(false);

  useEffect(() => {
    let settleTimer = null;

    const evaluateOrientation = () => {
      const portraitNow = checkIsPortraitViewport();
      setIsPortrait(portraitNow);
      if (!portraitNow) {
        setDismissedManually(false);
      }
    };

    const handleOrientationEvent = () => {
      evaluateOrientation();
      requestAnimationFrame(evaluateOrientation);
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = setTimeout(evaluateOrientation, 140);
    };

    evaluateOrientation();
    window.addEventListener('resize', handleOrientationEvent);
    window.addEventListener('orientationchange', handleOrientationEvent);

    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(orientation: portrait)')
        : null;
    if (mql) {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', handleOrientationEvent);
      } else if (typeof mql.addListener === 'function') {
        mql.addListener(handleOrientationEvent);
      }
    }

    return () => {
      if (settleTimer) clearTimeout(settleTimer);
      window.removeEventListener('resize', handleOrientationEvent);
      window.removeEventListener('orientationchange', handleOrientationEvent);
      if (mql) {
        if (typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', handleOrientationEvent);
        } else if (typeof mql.removeListener === 'function') {
          mql.removeListener(handleOrientationEvent);
        }
      }
    };
  }, []);

  const visible = isPortrait && !dismissedManually;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-100 bg-medical-grid safe-landscape-pad flex flex-col items-center justify-center p-4 text-center overflow-y-auto"
        >
          {/* การ์ดตัวการ์ตูนมือถือหมุนตะแคง */}
          <div className="w-full max-w-[min(92dvw,340px)] max-h-[90dvh] overflow-y-auto thin-scroll rounded-3xl bg-[#212645] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] p-5 sm:p-6 flex flex-col items-center gap-4">
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center shrink-0">
              {/* เม็ดยาลอยตกแต่ง */}
              <motion.div
                animate={{ y: [-4, 4, -4], rotate: [-12, 12, -12] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute -top-1 -left-1 w-8 h-8 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] flex items-center justify-center"
              >
                <Pill className="w-4 h-4 text-white" />
              </motion.div>

              <motion.div
                animate={{ y: [4, -4, 4], rotate: [10, -10, 10] }}
                transition={{ duration: 2.2, repeat: Infinity }}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-[#2EC4B6] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] flex items-center justify-center"
              >
                <Sparkles className="w-4 h-4 text-[#0B0D1A]" />
              </motion.div>

              {/* ไอคอนโทรศัพท์หมุนจากแนวตั้ง -> แนวนอน */}
              <motion.div
                animate={{ rotate: [0, -90, -90, 0] }}
                transition={{
                  duration: 2.4,
                  times: [0, 0.38, 0.72, 1],
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="w-14 h-[86px] rounded-2xl bg-[#FFB703] border-[3px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] p-1.5 flex flex-col items-center justify-between"
              >
                <div className="w-4 h-1 rounded-full bg-[#0B0D1A]" />
                <RotateCcw className="w-6 h-6 text-[#0B0D1A]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#0B0D1A]" />
              </motion.div>
            </div>

            <div className="space-y-1.5">
              <span className="inline-block text-[10.5px] font-extrabold px-3 py-0.5 rounded-full bg-[#8338EC] text-white border border-[#0B0D1A]">
                LANDSCAPE MODE
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                หมุนมือถือเป็นแนวนอนเพื่อเล่นเกม
              </h2>
              <p className="text-xs font-medium text-[#A5AED6] leading-relaxed">
                ปลดล็อกการหมุนหน้าจอ แล้วตะแคงมือถือหรือแท็บเล็ตเพื่อเปิดโต๊ะบอร์ดเกมเต็มจอแบบเห็นไพ่ชัดเต็มตา!
              </p>
            </div>

            <button
              type="button"
              onClick={() => setDismissedManually(true)}
              className="mt-1 text-[11px] font-bold text-[#A5AED6]/75 underline hover:text-white"
            >
              ดำเนินการต่อชั่วคราว (สำหรับจอคอมแนวแคบ)
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
