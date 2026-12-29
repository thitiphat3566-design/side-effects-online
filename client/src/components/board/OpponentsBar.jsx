import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Crown,
  Layers,
  Pill,
  Ban,
  SkipForward,
  BatteryLow,
  X,
  Eye,
  Volume2,
  VolumeX,
  HelpCircle,
  BookOpen,
  RotateCcw,
  LogOut,
  Wifi,
  WifiOff,
} from 'lucide-react';
import VintageCard, { CardArtThumbnail } from '../VintageCard';
import { STATUS_EFFECT_META } from '../../utils/gameHelpers';

function StatusIcon({ effectKey }) {
  if (effectKey === 'skip_turn') return <SkipForward className="w-2.5 h-2.5" />;
  if (effectKey === 'reduce_action_next') return <BatteryLow className="w-3 h-3" />;
  return <Ban className="w-2.5 h-2.5" />;
}

export default function OpponentsBar({
  opponents = [],
  roomCode,
  isHost,
  isConnected,
  soundEnabled,
  onToggleSound,
  onOpenRules,
  onOpenCards,
  onReturnToLobby,
  onRequestLeave,
}) {
  const [inspectedOpponentId, setInspectedOpponentId] = useState(null);
  const inspectedOpponent =
    opponents.find((o) => o.playerId === inspectedOpponentId) || null;

  return (
    <>
      {/* แถวบน: ซ้าย = รายชื่อเพื่อนแนวนอนเลื่อนลื่น (touch-pan-x) | ขวา = ปุ่มไอคอนระบบ */}
      <header className="h-full min-h-0 min-w-0 w-full flex items-center justify-between gap-1.5 sm:gap-2 h-tall:gap-3 z-10">
        {/* แถบเพื่อนเลื่อนแนวนอน */}
        <div className="flex-1 min-w-0 h-full flex items-center gap-1.5 sm:gap-2 h-tall:gap-3 overflow-x-auto touch-pan-x overscroll-x-contain no-scrollbar px-0.5 py-0.5">
          {opponents.map((opp) => {
            const initials = (opp.name || '?').slice(0, 2).toUpperCase();
            return (
              <button
                key={opp.playerId}
                data-reaction-anchor={opp.playerId}
                data-anim-anchor={`opponent-${opp.playerId}`}
                type="button"
                onClick={() => setInspectedOpponentId(opp.playerId)}
                className={`relative h-full min-h-0 shrink-0 min-w-[160px] sm:min-w-[180px] h-tall:min-w-[238px] max-w-[225px] h-tall:max-w-[295px] rounded-2xl h-tall:rounded-3xl px-2 sm:px-2.5 h-tall:px-3.5 py-1 h-tall:py-2 text-left border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none flex flex-col justify-between gap-0.5 transition-all ${
                  opp.isCurrentTurn
                    ? 'bg-[#2C3363] ring-2 ring-[#FFB703]'
                    : 'bg-[#212645] hover:bg-[#262C50]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div
                      className={`relative w-5 h-5 sm:w-6 sm:h-6 h-tall:w-8 h-tall:h-8 rounded-lg h-tall:rounded-xl flex items-center justify-center font-extrabold text-[8.5px] sm:text-[9.5px] h-tall:text-xs shrink-0 border-[1.5px] border-[#0B0D1A] ${
                        opp.isCurrentTurn
                          ? 'bg-[#FFB703] text-[#0B0D1A]'
                          : 'bg-[#8338EC] text-white'
                      }`}
                    >
                      {initials}
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 h-tall:w-2.5 h-tall:h-2.5 rounded-full border border-[#0B0D1A] ${
                          opp.connected ? 'bg-[#2EC4B6]' : 'bg-[#FF5A5F]'
                        }`}
                      />
                    </div>

                    <span className="text-[10.5px] sm:text-[11px] h-tall:text-sm font-extrabold text-white truncate max-w-[70px] sm:max-w-[82px] h-tall:max-w-[115px]">
                      {opp.name}
                    </span>
                    {opp.isHost && (
                      <Crown className="w-3 h-3 h-tall:w-3.5 h-tall:h-3.5 text-[#FFB703] shrink-0" />
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {opp.statusEffects?.map((eff) => {
                      const meta = STATUS_EFFECT_META[eff];
                      return (
                        <span
                          key={eff}
                          title={meta?.fullLabel || eff}
                          className={`inline-flex items-center gap-0.5 text-[7.5px] sm:text-[8px] h-tall:text-[10px] px-1 h-tall:px-1.5 py-[1px] rounded border ${
                            meta?.colorClass || 'bg-[#FF5A5F] border-[#0B0D1A] text-white'
                          }`}
                        >
                          <StatusIcon effectKey={eff} />
                          <span>{meta?.shortLabel || eff}</span>
                        </span>
                      );
                    })}

                    <div className="flex items-center gap-0.5 px-1.5 h-tall:px-2 py-[1px] rounded-lg bg-[#131629] border border-[#0B0D1A]">
                      <Layers className="w-2.5 h-2.5 h-tall:w-3.5 h-tall:h-3.5 text-[#FFB703]" />
                      <span className="font-mono text-[9.5px] sm:text-[10px] h-tall:text-xs font-extrabold text-white">
                        {opp.handCount}
                      </span>
                    </div>
                  </div>
                </div>

                {/* แถวชิปโรคหน้าโต๊ะเพื่อน */}
                <div className="flex items-center gap-1 overflow-x-auto touch-pan-x no-scrollbar min-w-0">
                  {(opp.disorders || []).length === 0 ? (
                    <span className="text-[8.5px] sm:text-[9px] h-tall:text-xs font-extrabold text-[#2EC4B6]">
                      ✨ หายดีครบ!
                    </span>
                  ) : (
                    (opp.disorders || []).map((d) => {
                      const isTreated = Boolean(d.treatedBy);
                      return (
                        <div
                          key={d.instanceId}
                          className={`shrink-0 inline-flex items-center gap-1 px-1.5 h-tall:px-2 py-[1px] h-tall:py-0.5 rounded-md border border-[#0B0D1A] text-[8px] sm:text-[8.5px] h-tall:text-[11px] font-bold ${
                            isTreated
                              ? 'bg-[#2EC4B6] text-[#0B0D1A]'
                              : 'bg-[#FF5A5F] text-white'
                          }`}
                        >
                          <div className="w-3 h-3 h-tall:w-4 h-tall:h-4 rounded-[2px] overflow-hidden shrink-0 bg-[#131629]">
                            <CardArtThumbnail card={d} />
                          </div>
                          <span className="truncate max-w-[44px] h-tall:max-w-[64px]">
                            {d.name}
                          </span>
                          {isTreated && (
                            <span className="px-1 rounded bg-[#0B0D1A] text-[#2EC4B6] font-extrabold text-[6.5px] h-tall:text-[8.5px] leading-tight">
                              RX
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* มุมขวาบน: ป้ายรหัสห้อง + ปุ่มไอคอน (เปิด/ปิดเสียง, คลังไพ่, คู่มือ "?", ออกจากห้อง) */}
        <div className="shrink-0 h-full min-h-0 flex items-center gap-1 sm:gap-1.5 h-tall:gap-2 bg-[#1A1E38] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] rounded-2xl h-tall:rounded-3xl px-1.5 sm:px-2 h-tall:px-3 py-1">
          <div className="flex items-center gap-1 px-1.5 sm:px-2 h-tall:px-2.5 py-0.5 h-tall:py-1 rounded-lg bg-[#131629] border border-[#0B0D1A]">
            <span className="font-mono text-[9.5px] sm:text-[10px] h-tall:text-xs font-extrabold text-[#FFB703]">
              {roomCode}
            </span>
            {isConnected ? (
              <Wifi className="w-3 h-3 h-tall:w-3.5 h-tall:h-3.5 text-[#2EC4B6]" />
            ) : (
              <WifiOff className="w-3 h-3 h-tall:w-3.5 h-tall:h-3.5 text-[#FF5A5F] animate-pulse" />
            )}
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'ปิดเสียง' : 'เปิดเสียง'}
            className={`w-7 h-7 sm:w-8 sm:h-8 h-tall:w-10 h-tall:h-10 rounded-xl border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none inline-flex items-center justify-center transition-all ${
              soundEnabled
                ? 'bg-[#2EC4B6] text-[#0B0D1A]'
                : 'bg-[#252B4D] text-[#A5AED6]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 h-tall:w-5 h-tall:h-5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 h-tall:w-5 h-tall:h-5" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCards}
            title="คลังการ์ด 84 ใบ"
            className="w-7 h-7 sm:w-8 sm:h-8 h-tall:w-10 h-tall:h-10 rounded-xl bg-[#252B4D] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-[#2EC4B6] inline-flex items-center justify-center transition-all"
          >
            <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 h-tall:w-5 h-tall:h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenRules}
            title="คู่มือวิธีเล่นฉบับย่อ (?)"
            className="w-7 h-7 sm:w-8 sm:h-8 h-tall:w-10 h-tall:h-10 rounded-xl bg-[#FFB703] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-[#0B0D1A] inline-flex items-center justify-center transition-all"
          >
            <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 h-tall:w-5 h-tall:h-5" />
          </button>

          {isHost && (
            <button
              type="button"
              onClick={onReturnToLobby}
              title="กลับหน้า Lobby"
              className="w-7 h-7 sm:w-8 sm:h-8 h-tall:w-10 h-tall:h-10 rounded-xl bg-[#252B4D] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-[#A5AED6] hover:text-white inline-flex items-center justify-center transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4 h-tall:w-5 h-tall:h-5" />
            </button>
          )}

          <button
            type="button"
            onClick={onRequestLeave}
            title="ออกจากห้อง"
            className="w-7 h-7 sm:w-8 sm:h-8 h-tall:w-10 h-tall:h-10 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-white inline-flex items-center justify-center transition-all"
          >
            <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 h-tall:w-5 h-tall:h-5" />
          </button>
        </div>
      </header>

      {/* Modal ขยายดูการ์ดโรคของเพื่อน (z-40 Modal ปกติ) */}
      <AnimatePresence>
        {inspectedOpponent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspectedOpponentId(null)}
            className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[min(92dvw,620px)] h-tall:max-w-[min(92dvw,820px)] max-h-[90dvh] overflow-y-auto thin-scroll rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] p-3.5 sm:p-4 h-tall:p-5 space-y-3"
            >
              <div className="flex items-center justify-between border-b-2 border-[#0B0D1A] pb-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#FFB703] border-2 border-[#0B0D1A] flex items-center justify-center">
                    <Eye className="w-4 h-4 text-[#0B0D1A]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                      <span>โรคหน้าโต๊ะของ: {inspectedOpponent.name}</span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#131629] border border-[#0B0D1A] text-[#FFB703]">
                        ที่นั่ง #{inspectedOpponent.seatNumber}
                      </span>
                    </h3>
                    <p className="text-[11px] font-medium text-[#A5AED6]">
                      ถือไพ่ในมือ {inspectedOpponent.handCount ?? 0} ใบ • โรคบนโต๊ะ{' '}
                      {(inspectedOpponent.disorders || []).length} ใบ
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedOpponentId(null)}
                  className="w-8 h-8 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none flex items-center justify-center text-white transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {inspectedOpponent.statusEffects?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {inspectedOpponent.statusEffects.map((eff) => {
                    const meta = STATUS_EFFECT_META[eff];
                    return (
                      <div
                        key={eff}
                        className={`px-2.5 py-1 rounded-xl border-2 border-[#0B0D1A] inline-flex items-center gap-1.5 text-xs ${
                          meta?.colorClass || 'bg-[#FF5A5F] text-white font-bold'
                        }`}
                      >
                        <StatusIcon effectKey={eff} />
                        <span>{meta?.fullLabel || eff}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-center gap-3 flex-wrap py-1">
                {(inspectedOpponent.disorders || []).map((d) => (
                  <div key={d.instanceId} className="flex flex-col items-center gap-1">
                    <VintageCard
                      card={d}
                      size="sm"
                      animated={true}
                      treatedBy={d.treatedBy}
                    />
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-[#0B0D1A] ${
                        d.treatedBy
                          ? 'bg-[#2EC4B6] text-[#0B0D1A]'
                          : 'bg-[#FF5A5F] text-white'
                      }`}
                    >
                      {d.treatedBy ? `แปะ: ${d.treatedBy.name}` : 'ยังป่วยอยู่'}
                    </span>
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
