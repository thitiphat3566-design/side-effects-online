import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Check, X } from 'lucide-react';
import VintageCard from '../VintageCard';

export default function DiscardOverflowModal({
  isOpen,
  hand = [],
  maxHandSize = 6,
  canCancel = false,
  isSubmitting = false,
  onCancel,
  onConfirmDiscard,
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const requiredCount = Math.max(0, hand.length - maxHandSize);

  useEffect(() => {
    if (!isOpen) {
      setSelectedIds([]);
    }
  }, [isOpen, hand.length]);

  const toggleSelect = (cardId) => {
    setSelectedIds((prev) => {
      if (prev.includes(cardId)) {
        return prev.filter((id) => id !== cardId);
      }
      if (prev.length >= requiredCount) {
        return [...prev.slice(1), cardId];
      }
      return [...prev, cardId];
    });
  };

  if (!isOpen || requiredCount <= 0) return null;

  const isReady = selectedIds.length === requiredCount;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3"
      >
        <motion.div
          initial={{ scale: 0.93, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.93, opacity: 0 }}
          className="w-full max-w-[min(92dvw,650px)] h-tall:max-w-[min(92dvw,840px)] max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] flex flex-col overflow-hidden"
        >
          <div className="px-4 py-2.5 border-b-2 border-[#0B0D1A] bg-[#252B4D] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold px-2 py-0.5 rounded-full bg-[#FFB703] text-[#0B0D1A] border border-[#0B0D1A]">
                ไพ่เกินกำหนด!
              </span>
              <h3 className="text-sm font-extrabold text-white">
                เลือกทิ้งไพ่ {requiredCount} ใบ (ให้เหลือ {maxHandSize} ใบ)
              </h3>
            </div>

            {canCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="w-8 h-8 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none flex items-center justify-center text-white transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto thin-scroll p-2.5 sm:p-3">
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              {hand.map((card) => {
                const isSelected = selectedIds.includes(card.id);
                return (
                  <div key={card.id} className="relative">
                    <VintageCard
                      card={card}
                      size="sm"
                      selected={isSelected}
                      onClick={() => toggleSelect(card.id)}
                    />
                    {isSelected && (
                      <div className="absolute -top-1.5 -right-1.5 z-30 w-6 h-6 rounded-full bg-[#FF5A5F] border-2 border-[#0B0D1A] flex items-center justify-center text-white shadow-[0_2px_0_#0B0D1A]">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="px-4 py-2.5 border-t-2 border-[#0B0D1A] bg-[#131629] shrink-0">
            <button
              type="button"
              disabled={!isReady || isSubmitting}
              onClick={() => onConfirmDiscard(selectedIds)}
              className="w-full py-2.5 rounded-xl bg-[#FF5A5F] text-white font-extrabold text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-2 disabled:opacity-40 transition-all"
            >
              <Trash2 className="w-4 h-4" />
              <span>
                ยืนยันทิ้งไพ่ ({selectedIds.length}/{requiredCount} ใบ) และจบเทิร์น!
              </span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
