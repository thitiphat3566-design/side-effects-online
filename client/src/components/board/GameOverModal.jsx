import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Trophy, Play, RotateCcw, Eye, LogOut } from 'lucide-react';
import { playVictoryFanfareSfx } from '../../utils/soundEffects';

export default function GameOverModal({
  game,
  isHost,
  myPlayerId,
  soundEnabled = true,
  isSubmitting = false,
  onPlayAgain,
  onReturnToLobby,
  onLeaveRoom,
}) {
  const [minimized, setMinimized] = useState(false);
  const celebratedGameKeyRef = useRef('');

  const isGameOver = game?.phase === 'GAME_OVER' && Boolean(game?.winner);
  const gameKey = isGameOver
    ? `${game.startedAt || game.roomCode || 'room'}_${game.winner.playerId}`
    : '';

  useEffect(() => {
    if (!isGameOver) {
      setMinimized(false);
    }
  }, [isGameOver]);

  useEffect(() => {
    if (!isGameOver || !gameKey || celebratedGameKeyRef.current === gameKey) {
      return undefined;
    }
    celebratedGameKeyRef.current = gameKey;

    playVictoryFanfareSfx(soundEnabled);

    const colors = ['#FFB703', '#2EC4B6', '#FF5A5F', '#8338EC', '#FFFFFF'];
    const timers = [];

    const fireBurst = (opts) => {
      try {
        confetti({
          zIndex: 45,
          disableForReducedMotion: true,
          colors,
          ...opts,
        });
      } catch {
        // ignore
      }
    };

    fireBurst({
      particleCount: 60,
      spread: 72,
      origin: { x: 0.5, y: 0.45 },
    });

    timers.push(
      setTimeout(() => {
        fireBurst({
          particleCount: 40,
          angle: 60,
          spread: 54,
          origin: { x: 0.08, y: 0.68 },
        });
        fireBurst({
          particleCount: 40,
          angle: 120,
          spread: 54,
          origin: { x: 0.92, y: 0.68 },
        });
      }, 320)
    );

    timers.push(
      setTimeout(() => {
        fireBurst({
          particleCount: 50,
          spread: 88,
          startVelocity: 30,
          origin: { x: 0.5, y: 0.32 },
        });
      }, 720)
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [isGameOver, gameKey, soundEnabled]);

  if (!isGameOver) return null;

  const isMeWinner = game.winner.playerId === myPlayerId;

  const rankedPlayers = [...(game.players || [])].sort((a, b) => {
    if (a.playerId === game.winner.playerId) return -1;
    if (b.playerId === game.winner.playerId) return 1;
    const aUntreated = (a.disorders || []).filter((d) => d.treatedBy === null).length;
    const bUntreated = (b.disorders || []).filter((d) => d.treatedBy === null).length;
    return aUntreated - bUntreated;
  });

  if (minimized) {
    return (
      <div className="fixed top-2 left-1/2 -translate-x-1/2 z-30 max-w-[90dvw]">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="px-4 py-1.5 rounded-full bg-[#FFB703] text-[#0B0D1A] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none font-extrabold text-xs inline-flex items-center gap-1.5 truncate transition-all"
        >
          <Trophy className="w-4 h-4 shrink-0" />
          <span className="truncate">ผู้ชนะ: {game.winner.name} (แตะเปิดสรุปผล)</span>
        </button>
      </div>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-3"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-[min(92dvw,650px)] h-tall:max-w-[min(92dvw,800px)] max-h-[90dvh] overflow-y-auto thin-scroll rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] p-3.5 sm:p-4 h-tall:p-6 grid grid-cols-12 gap-3.5 sm:gap-4 items-center"
        >
          {/* ซ้าย (5 ส่วน): ถ้วยรางวัล + ปุ่มเล่นรอบใหม่ */}
          <div className="col-span-5 flex flex-col items-center text-center gap-2.5">
            <motion.div
              initial={{ scale: 0.6, rotate: -12 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 18 }}
              className="w-14 h-14 rounded-2xl bg-[#FFB703] border-[2.5px] border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] flex items-center justify-center"
            >
              <Trophy className="w-8 h-8 text-[#0B0D1A]" />
            </motion.div>

            <div className="space-y-0.5">
              <span className="inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#8338EC] text-white border border-[#0B0D1A]">
                WINNER WINNER!
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                {isMeWinner ? '🎉 คุณชนะเกมนี้!' : `🏆 ${game.winner.name} ชนะ!`}
              </h2>
            </div>

            <div className="w-full space-y-1.5 pt-1">
              {isHost ? (
                <>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onPlayAgain}
                    className="w-full py-2.5 rounded-xl bg-[#2EC4B6] hover:brightness-105 text-[#0B0D1A] font-extrabold text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-1.5 disabled:opacity-50 transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{isSubmitting ? 'กำลังสับไพ่...' : 'เล่นรอบใหม่!'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={onReturnToLobby}
                    className="w-full py-2 rounded-xl bg-[#252B4D] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-[#FFB703] font-extrabold text-xs inline-flex items-center justify-center gap-1 transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>กลับหน้า Lobby</span>
                  </button>
                </>
              ) : (
                <div className="py-2 px-2.5 rounded-xl bg-[#131629] border-2 border-[#0B0D1A] text-[11px] font-bold text-[#A5AED6]">
                  รอ Host กด <strong className="text-[#2EC4B6]">"เล่นรอบใหม่"</strong>
                </div>
              )}

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setMinimized(true)}
                  className="flex-1 py-2 rounded-xl bg-[#252B4D] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-all"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>ดูโต๊ะ</span>
                </button>

                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="flex-1 py-2 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-all"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>ออก</span>
                </button>
              </div>
            </div>
          </div>

          {/* ขวา (7 ส่วน): ตารางสรุปจำนวนโรคที่เหลือของทุกคน */}
          <div className="col-span-7 rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] p-3 space-y-1.5 text-left max-h-[260px] overflow-y-auto thin-scroll">
            <div className="text-[11px] font-extrabold text-[#A5AED6] px-1">
              สรุปจำนวนโรคที่เหลือของผู้เล่นทุกคน
            </div>
            {rankedPlayers.map((p) => {
              const disorders = p.disorders || [];
              const untreatedCount = disorders.filter((d) => d.treatedBy === null).length;
              const treatedCount = disorders.filter((d) => d.treatedBy !== null).length;
              const isWin = p.playerId === game.winner.playerId;
              return (
                <div
                  key={p.playerId}
                  className={`px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs border-2 border-[#0B0D1A] ${
                    isWin
                      ? 'bg-[#FFB703] text-[#0B0D1A] font-extrabold'
                      : 'bg-[#212645] text-white font-semibold'
                  }`}
                >
                  <div className="min-w-0 truncate">
                    <span className="font-mono text-[11px] mr-1.5">#{p.seatNumber}</span>
                    <span>{p.name}</span>
                    {p.playerId === myPlayerId && (
                      <span
                        className={`ml-1.5 text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full border border-[#0B0D1A] ${
                          isWin ? 'bg-white text-[#0B0D1A]' : 'bg-[#2EC4B6] text-[#0B0D1A]'
                        }`}
                      >
                        คุณ
                      </span>
                    )}
                  </div>

                  <div className="shrink-0 text-[11px] font-extrabold text-right">
                    {isWin ? (
                      <span>หายดีครบ! ✨</span>
                    ) : (
                      <span className="text-[#FF5A5F]">
                        ป่วย {untreatedCount}
                        {treatedCount > 0 ? ` • แปะยา ${treatedCount}` : ''}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
