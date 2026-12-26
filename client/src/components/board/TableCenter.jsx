import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollText, ChevronUp, Sparkles, Ban, X } from 'lucide-react';
import VintageCard, { VintageCardBack } from '../VintageCard';
import { STATUS_EFFECT_META } from '../../utils/gameHelpers';

/**
 * ฝั่งซ้ายของโซนกลาง (~35% ความกว้าง):
 * แสดงป้ายเทิร์น + จุดไฟ Action 2 ดวง, กองจั่ว (/cards/card_back.png ซ้อนเป็นปึก), กองทิ้ง และ Live Log 1-2 บรรทัด
 */
export default function TableCenter({
  game,
  myPlayerId,
  isSubmitting,
  onDrawCard,
}) {
  const [showFullLog, setShowFullLog] = useState(false);

  const isMyTurn = game.currentTurnPlayerId === myPlayerId;
  const me = game.players.find((p) => p.playerId === myPlayerId);
  const currentTurnPlayer = game.players.find(
    (p) => p.playerId === game.currentTurnPlayerId
  );
  const hasNoDraw = me?.statusEffects?.includes('no_draw_next');

  const canTapDraw =
    isMyTurn &&
    game.phase === 'ACTION_PHASE' &&
    game.actionsLeft > 0 &&
    !hasNoDraw &&
    !isSubmitting;

  const recentLogs = (game.actionLog || []).slice(-2).reverse();
  const tiltAngles = [-7, 5, -4, 8, -5, 4];
  const discardTilt = tiltAngles[(game.discardPileCount || 0) % tiltAngles.length];

  return (
    <>
      <div className="w-[35%] min-w-[235px] max-w-[340px] h-full rounded-2xl bg-[#1A1E38]/90 border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] p-2 flex flex-col justify-between gap-1 shrink-0 relative">
        {/* แถวบน: ป้ายเทิร์น + จุดไฟ Action 2 ดวง */}
        <div
          className={`rounded-xl px-2.5 py-1 border-2 border-[#0B0D1A] flex items-center justify-between gap-1.5 shrink-0 ${
            isMyTurn ? 'bg-[#2EC4B6] text-[#0B0D1A]' : 'bg-[#252B4D] text-white'
          }`}
        >
          <div className="min-w-0 flex items-center gap-1">
            {isMyTurn ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0B0D1A] truncate">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>ตาของคุณ!</span>
              </span>
            ) : (
              <span className="text-[11px] font-bold text-white truncate">
                ตา: <strong className="text-[#FFB703]">{game.currentTurnPlayerName}</strong>
              </span>
            )}

            {currentTurnPlayer?.statusEffects?.map((eff) => (
              <span
                key={eff}
                className="inline-flex items-center gap-0.5 text-[8.5px] font-extrabold px-1.5 py-[1px] rounded-full bg-[#FF5A5F] border border-[#0B0D1A] text-white shrink-0"
              >
                <Ban className="w-2 h-2" />
                {STATUS_EFFECT_META[eff]?.shortLabel || eff}
              </span>
            ))}
          </div>

          {/* จุดไฟ Action 2 ดวง */}
          <div className="flex items-center gap-1 shrink-0">
            <span
              className={`text-[9px] font-extrabold ${
                isMyTurn ? 'text-[#0B0D1A]' : 'text-[#A5AED6]'
              }`}
            >
              ACT
            </span>
            {[1, 2].map((pip) => {
              const active = (game.actionsLeft || 0) >= pip;
              return (
                <div
                  key={pip}
                  className={`w-4 h-2.5 rounded-full border-[1.5px] border-[#0B0D1A] transition-all ${
                    active ? 'bg-[#FFB703]' : 'bg-[#131629]/60 opacity-45'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* แถวกลาง: กองจั่ว (ซ้อนเป็นปึก) & กองทิ้ง (วางเอียง) */}
        <div className="flex-1 min-h-0 flex items-center justify-center gap-5">
          {/* กองจั่ว */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (canTapDraw) onDrawCard();
              }}
              disabled={!canTapDraw}
              className={`relative w-[54px] h-[76px] focus:outline-none transition-transform ${
                canTapDraw ? 'cursor-pointer active:translate-y-1' : 'cursor-default'
              }`}
            >
              <div className="absolute inset-0 translate-x-[4px] translate-y-[4px] rounded-xl bg-[#131629] border-2 border-[#0B0D1A]" />
              <div className="absolute inset-0 translate-x-[2px] translate-y-[2px] rounded-xl bg-[#252B4D] border-2 border-[#0B0D1A]" />
              <div
                className={`relative w-full h-full rounded-xl overflow-hidden border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] ${
                  canTapDraw ? 'ring-2 ring-[#FFB703]' : ''
                }`}
              >
                <VintageCardBack />
                {canTapDraw && (
                  <div className="absolute inset-x-0.5 bottom-1 py-[1px] rounded bg-[#FFB703] text-[#0B0D1A] border border-[#0B0D1A] font-extrabold text-[8px] text-center">
                    แตะจั่ว!
                  </div>
                )}
              </div>
            </button>

            <div className="text-left leading-tight">
              <div className="text-[9.5px] font-bold text-[#A5AED6]">กองจั่ว</div>
              <div className="font-mono text-xs font-extrabold text-white">
                {game.drawPileCount}
              </div>
            </div>
          </div>

          {/* กองทิ้ง */}
          <div className="flex items-center gap-2">
            <div className="relative w-[54px] h-[76px] flex items-center justify-center">
              <div className="absolute inset-0 rounded-xl border-2 border-dashed border-[#3B4275] bg-[#131629]/55 flex items-center justify-center">
                {!game.topDiscard && (
                  <span className="text-[8px] font-extrabold text-[#A5AED6]/55">
                    ว่าง
                  </span>
                )}
              </div>

              {game.discardPileCount > 1 && (
                <div
                  className="absolute w-[52px] h-[74px] rounded-xl bg-[#252B4D] border-2 border-[#0B0D1A] opacity-75"
                  style={{ transform: `rotate(${-discardTilt * 0.8}deg)` }}
                />
              )}

              <AnimatePresence mode="popLayout">
                {game.topDiscard && (
                  <motion.div
                    key={`${game.topDiscard.id}_${game.discardPileCount}`}
                    initial={{ scale: 1.18, opacity: 0, rotate: 0, rotateY: 85, y: 18 }}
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
              <div className="text-[9.5px] font-bold text-[#A5AED6]">กองทิ้ง</div>
              <div className="font-mono text-xs font-extrabold text-white">
                {game.discardPileCount}
              </div>
            </div>
          </div>
        </div>

        {/* แถวล่าง: Live Log 1-2 บรรทัด */}
        <button
          type="button"
          onClick={() => setShowFullLog(true)}
          className="w-full px-2 py-1 rounded-xl bg-[#131629] border border-[#0B0D1A] flex items-center justify-between gap-1.5 text-left hover:border-[#FFB703]/60 transition shrink-0"
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            {recentLogs.length === 0 ? (
              <div className="text-[10px] text-[#A5AED6] truncate">เริ่มเกมแล้ว!</div>
            ) : (
              recentLogs.slice(0, 1).map((log) => (
                <div
                  key={log.id}
                  className="text-[10px] font-semibold text-white truncate flex items-center gap-1"
                >
                  <ScrollText className="w-3 h-3 text-[#FFB703] shrink-0" />
                  <span className="truncate">{log.message}</span>
                </div>
              ))
            )}
          </div>
          <ChevronUp className="w-3 h-3 text-[#FFB703] shrink-0" />
        </button>
      </div>

      {/* Modal ดูประวัติ Live Log ย้อนหลัง 15 รายการ */}
      <AnimatePresence>
        {showFullLog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowFullLog(false)}
            className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[480px] max-h-[82dvh] rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] flex flex-col overflow-hidden"
            >
              <div className="px-4 py-2.5 bg-[#252B4D] border-b-2 border-[#0B0D1A] flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#FFB703]">
                  บันทึกเหตุการณ์ล่าสุด ({game.actionLog?.length || 0}/15)
                </span>
                <button
                  type="button"
                  onClick={() => setShowFullLog(false)}
                  className="w-7 h-7 rounded-lg bg-[#FF5A5F] border-2 border-[#0B0D1A] flex items-center justify-center text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto thin-scroll p-3 space-y-1.5">
                {[...(game.actionLog || [])].reverse().map((item) => (
                  <div
                    key={item.id}
                    className="text-xs font-medium px-3 py-1.5 rounded-xl bg-[#131629] border border-[#0B0D1A] text-white"
                  >
                    {item.message}
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
