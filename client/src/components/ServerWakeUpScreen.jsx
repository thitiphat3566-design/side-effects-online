import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Pill, Coffee } from 'lucide-react';
import { SERVER_URL, socket } from '../utils/socket';

const FUNNY_WAKE_TIPS = [
  'คุณหมอกำลังชงกาแฟดำแก้วที่ 3 รอแป๊บนึงนะ...',
  'พยาบาลกำลังนับเม็ดยาให้ครบ 84 ใบ...',
  'กำลังไขกุญแจเปิดประตูห้องปาร์ตี้จิตเวช...',
  'เซิร์ฟเวอร์เพิ่งตื่นนอน กำลังบิดขี้เกียจอยู่จ้า...',
];

export default function ServerWakeUpScreen() {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    // ยิง ping ไปที่ /api/health เบาๆ เพื่อช่วยปลุกเซิร์ฟเวอร์ Render ให้ตื่นเร็วขึ้น
    fetch(`${SERVER_URL}/api/health`).catch(() => {});

    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleManualRetry = () => {
    setIsRetrying(true);
    fetch(`${SERVER_URL}/api/health`).catch(() => {});
    try {
      if (socket.connected) return;
      socket.disconnect();
      socket.connect();
    } finally {
      setTimeout(() => setIsRetrying(false), 900);
    }
  };

  const currentTip =
    FUNNY_WAKE_TIPS[Math.floor(elapsedSec / 5) % FUNNY_WAKE_TIPS.length];

  return (
    <div className="flex-1 min-h-0 min-w-0 w-full overflow-y-auto touch-pan-y safe-landscape-pad flex items-center justify-center">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-[min(92dvw,540px)] h-tall:max-w-[640px] rounded-3xl bg-[#212645] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] p-4 sm:p-5 h-tall:p-6 flex flex-row items-center gap-4"
      >
        {/* ไอคอนการ์ตูนคุณหมอกาแฟ + เม็ดยากระโดด */}
        <div className="shrink-0 relative w-20 h-20 rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] flex items-center justify-center">
          <motion.div
            animate={{ y: [-5, 4, -5], rotate: [-12, 12, -12] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            className="w-12 h-12 rounded-2xl bg-[#FFB703] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] flex items-center justify-center"
          >
            <Coffee className="w-6 h-6 text-[#0B0D1A]" />
          </motion.div>

          <motion.div
            animate={{ scale: [1, 1.2, 1], rotate: [0, 20, 0] }}
            transition={{ duration: 1.1, repeat: Infinity }}
            className="absolute -top-2 -right-2 w-7 h-7 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] flex items-center justify-center"
          >
            <Pill className="w-3.5 h-3.5 text-white" />
          </motion.div>
        </div>

        {/* ข้อความปลุกคลินิก + ปุ่มลองเชื่อมต่อใหม่ */}
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#8338EC] text-white border border-[#0B0D1A]">
              WAKING UP CLINIC • {elapsedSec}s
            </span>
          </div>

          <h2 className="text-sm sm:text-base font-extrabold text-white leading-snug">
            กำลังปลุกคุณหมอและเปิดคลินิก...
          </h2>
          <p className="text-xs font-medium text-[#A5AED6] leading-relaxed">
            (อาจใช้เวลา 20–30 วิในครั้งแรก หากเซิร์ฟเวอร์เพิ่งตื่น) •{' '}
            <span className="text-[#2EC4B6]">{currentTip}</span>
          </p>

          <div className="pt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={handleManualRetry}
              disabled={isRetrying}
              className="px-3.5 py-2 rounded-xl bg-[#2EC4B6] hover:brightness-105 text-[#0B0D1A] font-extrabold text-xs border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none inline-flex items-center gap-1.5 transition-all"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`}
              />
              <span>{isRetrying ? 'กำลังเรียกคุณหมอ...' : 'ลองเชื่อมต่อใหม่'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
