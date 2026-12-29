import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, X } from 'lucide-react';
import VintageCard from '../VintageCard';

const MAX_DISCARD_DRAW = 2;

/**
 * Modal เลือกไพ่ในมือ 1 ถึง 2 ใบ เพื่อทิ้งและจั่วใหม่เท่าจำนวนที่ทิ้ง (เสีย 1 Action)
 */
export default function DiscardAndDrawModal({
  isOpen,
  hand = [],
  isSubmitting = false,
  onCancel,
  onConfirmDiscardDraw,
}) {
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    if (!isOpen) {
      setSelectedIds([]);
    }
  }, [isOpen]);

  // ล้าง id ที่ไม่อยู่ในมือเผื่อกรณี state เปลี่ยน
  useEffect(() => {
    if (!isOpen) return;
    const validSet = new Set(hand.map((c) => c.id));
    setSelectedIds((prev) => prev.filter((id) => validSet.has(id)));
  }, [hand, isOpen]);

  const toggleSelect = (cardId) => {
    setSelectedIds((prev) => {
      if (prev.includes(cardId)) {
        return prev.filter((id) => id !== cardId);
      }
      if (prev.length >= MAX_DISCARD_DRAW) {
        return [...prev.slice(1), cardId];
      }
      return [...prev, cardId];
    });
  };

  if (!isOpen) return null;

  const selectedCount = selectedIds.length;
  const maxSelectable = Math.min(MAX_DISCARD_DRAW, hand.length);
  const canConfirm = selectedCount >= 1 && selectedCount <= MAX_DISCARD_DRAW && !isSubmitting;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onCancel}
        className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3"
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.93, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[min(92dvw,660px)] h-tall:max-w-[min(92dvw,840px)] max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] flex flex-col overflow-hidden"
        >
          {/* หัว Modal พร้อมป้ายตัวนับ "เลือกแล้ว X/2 ใบ" */}
          <div className="px-4 py-2.5 border-b-2 border-[#0B0D1A] bg-[#252B4D] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <div className="w-7 h-7 rounded-xl bg-[#FFB703] border-2 border-[#0B0D1A] flex items-center justify-center shrink-0">
                <RefreshCw className="w-3.5 h-3.5 text-[#0B0D1A]" />
              </div>
              <h3 className="text-xs sm:text-sm font-extrabold text-white truncate">
                ทิ้งไพ่แล้วจั่วใหม่ (เลือกได้ 1–2 ใบ)
              </h3>
              <span
                className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border-2 border-[#0B0D1A] shrink-0 ${
                  selectedCount > 0
                    ? 'bg-[#FFB703] text-[#0B0D1A]'
                    : 'bg-[#131629] text-[#A5AED6]'
                }`}
              >
                เลือกแล้ว {selectedCount}/{maxSelectable || MAX_DISCARD_DRAW} ใบ
              </span>
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="w-8 h-8 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none flex items-center justify-center text-white shrink-0 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* พื้นที่เลือกไพ่ในมือ พร้อมกรอบไฮไลต์และเลขลำดับ 1, 2 */}
          <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto thin-scroll p-2.5 sm:p-3.5 space-y-2">
            <p className="text-[11px] font-semibold text-[#A5AED6] text-center">
              แตะเลือกไพ่ที่ต้องการทิ้ง <strong className="text-[#FFB703]">1 หรือ 2 ใบ</strong>{' '}
              ระบบจะจั่วไพ่ใบใหม่คืนเท่าจำนวนที่ทิ้ง (เสีย 1 Action)
            </p>

            {hand.length === 0 ? (
              <div className="py-8 text-center text-xs font-bold text-[#A5AED6]">
                ไม่มีไพ่ในมือให้ทิ้ง — กดแตะที่กองจั่วเพื่อจั่วไพ่แทนได้เลย!
              </div>
            ) : (
              <div className="flex items-center justify-center gap-3 flex-wrap pt-2 pb-1">
                {hand.map((card) => {
                  const orderIdx = selectedIds.indexOf(card.id);
                  const isSelected = orderIdx !== -1;

                  return (
                    <motion.div
                      key={card.id}
                      animate={{
                        y: isSelected ? -6 : 0,
                        scale: isSelected ? 1.04 : 1,
                      }}
                      transition={{ duration: 0.18 }}
                      className={`relative rounded-2xl ${
                        isSelected ? 'ring-4 ring-[#FFB703]' : ''
                      }`}
                    >
                      <VintageCard
                        card={card}
                        size="sm"
                        selected={isSelected}
                        onClick={() => toggleSelect(card.id)}
                      />

                      {isSelected && (
                        <div className="absolute -top-2 -right-2 z-30 w-6 h-6 rounded-full bg-[#FFB703] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] flex items-center justify-center font-mono text-xs font-extrabold text-[#0B0D1A]">
                          {orderIdx + 1}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* แถบปุ่ม "ยกเลิก" และ "ทิ้งและจั่วใหม่ X ใบ" */}
          <div className="px-4 py-2.5 border-t-2 border-[#0B0D1A] bg-[#131629] flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl bg-[#262C52] hover:bg-[#303766] text-white font-extrabold text-xs sm:text-sm border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none transition-all shrink-0"
            >
              ยกเลิก
            </button>

            <button
              type="button"
              disabled={!canConfirm}
              onClick={() => onConfirmDiscardDraw(selectedIds)}
              className="flex-1 py-2.5 px-3 rounded-xl bg-[#FFB703] hover:brightness-105 text-[#0B0D1A] font-extrabold text-xs sm:text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:pointer-events-none transition-all"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>
                {selectedCount > 0
                  ? `ทิ้งและจั่วใหม่ ${selectedCount} ใบ (ใช้ 1 Action)`
                  : 'เลือกไพ่ 1–2 ใบก่อนยืนยัน'}
              </span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
