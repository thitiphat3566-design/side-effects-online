import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';
import {
  getDeferredInstallPrompt,
  subscribeInstallPrompt,
  triggerNativeInstallPrompt,
  isRunningStandalonePwa,
  isIosSafariDevice,
} from '../utils/pwaInstall';

export default function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState(() =>
    getDeferredInstallPrompt()
  );
  const [isStandalone, setIsStandalone] = useState(() =>
    isRunningStandalonePwa()
  );
  const [showGuideModal, setShowGuideModal] = useState(false);
  const isIos = isIosSafariDevice();

  useEffect(() => {
    const unsub = subscribeInstallPrompt((promptEv) => {
      setDeferredPrompt(promptEv);
      setIsStandalone(isRunningStandalonePwa());
    });

    const checkMode = () => setIsStandalone(isRunningStandalonePwa());
    window.addEventListener('appinstalled', checkMode);
    return () => {
      unsub();
      window.removeEventListener('appinstalled', checkMode);
    };
  }, []);

  // หากเปิดเล่นจากไอคอนแอปบนหน้าจอโฮมอยู่แล้ว ไม่ต้องแสดงปุ่มติดตั้งซ้ำ
  if (isStandalone) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await triggerNativeInstallPrompt();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        title="ติดตั้งเกมเป็นแอปเต็มจอบนมือถือ"
        className="h-7 sm:h-8 h-tall:h-10 px-2 sm:px-2.5 h-tall:px-3.5 rounded-xl bg-[#8338EC] hover:brightness-110 text-white border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none inline-flex items-center gap-1 text-[11px] sm:text-xs h-tall:text-sm font-extrabold transition-all shrink-0"
      >
        <Download className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4" />
        <span className="hidden sm:inline">ติดตั้งลงเครื่อง</span>
        <span className="sm:hidden">ติดตั้ง</span>
      </button>

      {/* กล่องแนะนำวิธีเพิ่มลงหน้าจอโฮมสำหรับ iOS Safari (z-40 Modal ปกติ) */}
      <AnimatePresence>
        {showGuideModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowGuideModal(false)}
            className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 14 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[min(92dvw,440px)] max-h-[90dvh] overflow-y-auto thin-scroll rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] p-4 space-y-3"
            >
              <div className="flex items-center justify-between border-b-2 border-[#0B0D1A] pb-2.5">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#8338EC] border-2 border-[#0B0D1A] flex items-center justify-center">
                    <Smartphone className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      ติดตั้งเป็นแอปเล่นเต็มจอ!
                    </h3>
                    <p className="text-[11px] text-[#A5AED6]">
                      {isIos
                        ? 'สำหรับ iPhone / iPad (Safari)'
                        : 'เพิ่มไอคอนเกมไว้บนหน้าจอโฮมมือถือ'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  className="w-8 h-8 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none flex items-center justify-center text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIos ? (
                <div className="space-y-2 text-xs text-white">
                  <div className="p-2.5 rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-[#252B4D] border border-[#0B0D1A] flex items-center justify-center shrink-0 text-[#38BDF8]">
                      <Share className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-extrabold text-[#FFB703]">ขั้นที่ 1:</span>{' '}
                      แตะปุ่ม <strong>"แชร์" (Share)</strong> บนแถบเมนูของ Safari
                    </div>
                  </div>

                  <div className="p-2.5 rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-[#252B4D] border border-[#0B0D1A] flex items-center justify-center shrink-0 text-[#2EC4B6]">
                      <PlusSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-extrabold text-[#FFB703]">ขั้นที่ 2:</span>{' '}
                      เลื่อนลงแล้วกด <strong>"เพิ่มไปยังหน้าจอโฮม"</strong> (Add to Home Screen)
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] text-xs text-white space-y-1.5 leading-relaxed">
                  <p>
                    1. แตะปุ่มเมนู <strong className="text-[#FFB703]">⋮ (มุมขวาบนของเบราว์เซอร์ Chrome)</strong>
                  </p>
                  <p>
                    2. เลือกเมนู <strong className="text-[#2EC4B6]">"ติดตั้งแอป" (Install app)</strong> หรือ{' '}
                    <strong className="text-[#2EC4B6]">"เพิ่มลงในหน้าจอหลัก"</strong>
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-2.5 rounded-xl bg-[#2EC4B6] text-[#0B0D1A] font-extrabold text-xs border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none transition-all"
              >
                เข้าใจแล้ว!
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
