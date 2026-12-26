import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, Pill, Sparkles } from 'lucide-react';

export default function PortraitRotateOverlay() {
  const [isPortrait, setIsPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
  const [dismissedManually, setDismissedManually] = useState(false);

  useEffect(() => {
    const checkOrientation = () => {
      const portraitNow = window.innerHeight > window.innerWidth;
      setIsPortrait(portraitNow);
      if (!portraitNow) {
        setDismissedManually(false);
      }
    };

    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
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
          className="fixed inset-0 z-[120] bg-medical-grid flex flex-col items-center justify-center p-6 text-center"
        >
          {/* การ์ดตัวการ์ตูนมือถือหมุนตะแคง */}
          <div className="w-full max-w-[330px] rounded-3xl bg-[#212645] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] p-6 flex flex-col items-center gap-4">
            <div className="relative w-28 h-28 flex items-center justify-center">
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
                className="w-14 h-22 h-[86px] rounded-2xl bg-[#FFB703] border-[3px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] p-1.5 flex flex-col items-center justify-between"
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
              <h2 className="text-lg font-extrabold text-white leading-snug">
                หมุนมือถือเป็นแนวนอนเพื่อเล่นเกม
              </h2>
              <p className="text-xs font-medium text-[#A5AED6] leading-relaxed">
                ปลดล็อกการหมุนหน้าจอ แล้วตะแคงมือถือเพื่อเปิดโต๊ะบอร์ดเกมเต็มจอแบบเห็นไพ่ชัดเต็มตา!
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
