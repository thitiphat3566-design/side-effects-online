import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, X } from 'lucide-react';
import { socket } from '../../utils/socket';
import {
  REACTIONS_LIST,
  REACTIONS_BY_ID,
  REACTION_COOLDOWN_MS,
  getSavedTtsEnabled,
  saveTtsEnabled,
} from '../../utils/reactionsData';
import { playReactionAudio, unlockAudioEngine } from '../../utils/soundEffects';

export function SlySmirkIcon({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <path
        d="M6.5 9.5 L4 4 L10.5 6.5 Z"
        fill="#FF5A5F"
        stroke="#0B0D1A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M25.5 9.5 L28 4 L21.5 6.5 Z"
        fill="#FF5A5F"
        stroke="#0B0D1A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle
        cx="16"
        cy="17"
        r="11.5"
        fill="#FFB703"
        stroke="#0B0D1A"
        strokeWidth="2.2"
      />
      <path
        d="M9.5 13 L13.8 14.4"
        stroke="#0B0D1A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M22.5 11.8 L18.2 13.8"
        stroke="#0B0D1A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse cx="11.8" cy="16.4" rx="1.8" ry="1.4" fill="#0B0D1A" />
      <ellipse cx="20.2" cy="15.9" rx="1.9" ry="1.5" fill="#0B0D1A" />
      <path
        d="M10.5 21 Q16.5 24.5 22.2 19.2"
        stroke="#0B0D1A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * ระบบสติกเกอร์และเสียงแซวเพื่อนแบบเรียลไทม์สำหรับโหมดแนวนอน
 * ปุ่มกดวางอยู่มุมขวาล่างในกลุ่มปุ่มลัด เปิดถาด Popover 8 สติกเกอร์ และแสดง Speech Bubble ลอยจากชื่อผู้ส่ง
 */
export default function ReactionSystem({
  boardRef,
  roomCode,
  myPlayerId,
  soundEnabled = true,
  isTrayOpen,
  onToggleTray,
  onCooldownChange,
  onNotify,
}) {
  const [ttsEnabled, setTtsEnabled] = useState(() => getSavedTtsEnabled());
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [remainingCooldownMs, setRemainingCooldownMs] = useState(0);
  const [activeBubbles, setActiveBubbles] = useState([]);
  const bubbleSeqRef = useRef(0);
  const bubbleTimersRef = useRef(new Map());
  const soundEnabledRef = useRef(soundEnabled);
  const ttsEnabledRef = useRef(ttsEnabled);

  useEffect(() => {
    const timersMap = bubbleTimersRef.current;
    return () => {
      timersMap.forEach((timerId) => clearTimeout(timerId));
      timersMap.clear();
    };
  }, []);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    ttsEnabledRef.current = ttsEnabled;
  }, [ttsEnabled]);

  useEffect(() => {
    if (!cooldownUntil) {
      setRemainingCooldownMs(0);
      if (onCooldownChange) onCooldownChange(0);
      return undefined;
    }

    const tick = () => {
      const left = Math.max(0, cooldownUntil - Date.now());
      setRemainingCooldownMs(left);
      if (onCooldownChange) onCooldownChange(left);
      if (left <= 0) {
        setCooldownUntil(0);
      }
    };

    tick();
    const timer = setInterval(tick, 40);
    return () => clearInterval(timer);
  }, [cooldownUntil, onCooldownChange]);

  const computeBubbleAnchor = useCallback(
    (senderPlayerId) => {
      const boardEl = boardRef?.current;
      const isMe = senderPlayerId === myPlayerId;
      if (!boardEl) {
        return { xPx: null, yPx: isMe ? 210 : 72, isMe };
      }

      const boardRect = boardEl.getBoundingClientRect();
      const safeId =
        typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
          ? CSS.escape(String(senderPlayerId))
          : String(senderPlayerId).replace(/"/g, '\\"');
      const anchorEl = boardEl.querySelector(`[data-reaction-anchor="${safeId}"]`);

      if (!anchorEl) {
        return {
          xPx: boardRect.width * 0.6,
          yPx: isMe ? Math.max(120, boardRect.height * 0.5) : 72,
          isMe,
        };
      }

      const rect = anchorEl.getBoundingClientRect();
      const rawCenterX = rect.left + rect.width / 2 - boardRect.left;
      const clampedX = Math.min(
        Math.max(115, rawCenterX),
        Math.max(115, boardRect.width - 115)
      );

      const yPx = isMe
        ? Math.max(95, rect.top - boardRect.top + 18)
        : Math.max(58, rect.bottom - boardRect.top + 16);

      return { xPx: clampedX, yPx, isMe };
    },
    [boardRef, myPlayerId]
  );

  useEffect(() => {
    const onReceiveReaction = (payload) => {
      if (!payload?.reactionId) return;
      const meta = REACTIONS_BY_ID[payload.reactionId];
      if (!meta) return;

      playReactionAudio(payload.reactionId, {
        soundEnabled: soundEnabledRef.current,
        ttsEnabled: ttsEnabledRef.current,
      });

      const anchor = computeBubbleAnchor(payload.playerId);
      bubbleSeqRef.current += 1;
      const uid = `rx_bubble_${bubbleSeqRef.current}_${payload.timestamp || Date.now()}`;

      const newBubble = {
        uid,
        playerId: payload.playerId,
        playerName: payload.playerName || 'ผู้เล่น',
        meta,
        ...anchor,
      };

      setActiveBubbles((prev) => [...prev.slice(-5), newBubble]);

      const timerId = setTimeout(() => {
        bubbleTimersRef.current.delete(uid);
        setActiveBubbles((prev) => prev.filter((b) => b.uid !== uid));
      }, 2500);
      bubbleTimersRef.current.set(uid, timerId);
    };

    socket.on('receiveReaction', onReceiveReaction);
    return () => {
      socket.off('receiveReaction', onReceiveReaction);
    };
  }, [computeBubbleAnchor]);

  const handleToggleTts = () => {
    unlockAudioEngine();
    setTtsEnabled((prev) => {
      const next = !prev;
      saveTtsEnabled(next);
      return next;
    });
  };

  const handleSendReaction = (reactionId) => {
    unlockAudioEngine();
    if (remainingCooldownMs > 0) return;

    onToggleTray(false);
    setCooldownUntil(Date.now() + REACTION_COOLDOWN_MS);

    socket.emit('sendReaction', { roomCode, reactionId }, (res) => {
      if (res && res.ok === false) {
        if (res.remainingMs) {
          setCooldownUntil(Date.now() + res.remainingMs);
        }
        if (onNotify && res.code !== 'REACTION_COOLDOWN') {
          onNotify(res.message || 'ส่งสติกเกอร์ไม่สำเร็จ', 'warning');
        }
      }
    });
  };

  const isCoolingDown = remainingCooldownMs > 0;

  return (
    <>
      {/* เลเยอร์ Speech Bubble ลอยขึ้นจากชื่อผู้ส่ง (z-30) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-30">
        <AnimatePresence>
          {activeBubbles.map((bubble) => (
            <motion.div
              key={bubble.uid}
              initial={{ opacity: 0, scale: 0.55, y: 10 }}
              animate={{
                opacity: [0, 1, 1, 0],
                scale: [0.6, 1.06, 1, 0.94],
                y: bubble.isMe ? [6, -6, -22, -40] : [4, -2, -14, -28],
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 2.5,
                times: [0, 0.12, 0.76, 1],
                ease: 'easeOut',
              }}
              style={{
                left: bubble.xPx != null ? `${bubble.xPx}px` : '50%',
                top: `${bubble.yPx}px`,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              <div className="relative px-3 py-1.5 rounded-2xl bg-white text-[#0B0D1A] border-[2.5px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] min-w-[150px] max-w-[215px]">
                <div
                  className={`w-2.5 h-2.5 bg-white rotate-45 absolute left-1/2 -translate-x-1/2 ${
                    bubble.isMe
                      ? '-bottom-[6px] border-r-[2.5px] border-b-[2.5px] border-[#0B0D1A]'
                      : '-top-[6px] border-l-[2.5px] border-t-[2.5px] border-[#0B0D1A]'
                  }`}
                />

                <div className="text-[9.5px] font-extrabold text-[#8338EC] truncate">
                  {bubble.isMe ? `${bubble.playerName} (คุณ)` : bubble.playerName}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xl leading-none shrink-0">{bubble.meta.emoji}</span>
                  <span className="text-xs font-extrabold text-[#0B0D1A] leading-tight">
                    {bubble.meta.text}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {isTrayOpen && (
        <div
          onClick={() => onToggleTray(false)}
          className="fixed inset-0 z-[34] bg-transparent"
        />
      )}

      {/* ถาดสติกเกอร์ Popover 8 ปุ่ม เด้งเหนือมุมขวาล่าง (z-[35]) */}
      <AnimatePresence>
        {isTrayOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            style={{
              right: 'max(0.75rem, env(safe-area-inset-right))',
              bottom: 'max(4.75rem, calc(env(safe-area-inset-bottom) + 4.25rem))',
            }}
            className="fixed z-[35] w-full max-w-[min(92dvw,365px)] h-tall:max-w-[min(92dvw,440px)] max-h-[85dvh] overflow-y-auto thin-scroll rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] p-3 shadow-[0_7px_0_#0B0D1A]"
          >
            <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b-2 border-[#0B0D1A]">
              <span className="text-xs font-extrabold text-[#FFB703]">
                😜 แซวเพื่อนแบบเรียลไทม์
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-checked={ttsEnabled}
                  onClick={handleToggleTts}
                  className="inline-flex items-center gap-1.5 text-[10.5px] font-bold text-white"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#2EC4B6]" />
                  <span>เสียงพากย์ไทย (TTS)</span>
                  <span
                    className={`w-8 py-0.5 px-0.5 rounded-full border border-[#0B0D1A] transition-colors flex items-center ${
                      ttsEnabled
                        ? 'bg-[#2EC4B6] justify-end'
                        : 'bg-[#131629] justify-start'
                    }`}
                  >
                    <span className="w-3 h-3 rounded-full bg-white border border-[#0B0D1A]" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleTray(false)}
                  className="w-6 h-6 rounded-lg bg-[#FF5A5F] border border-[#0B0D1A] flex items-center justify-center text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {REACTIONS_LIST.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={isCoolingDown}
                  onClick={() => handleSendReaction(item.id)}
                  className="px-2.5 py-1.5 rounded-xl bg-[#262C52] hover:bg-[#2F3663] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none flex items-center gap-1.5 text-left disabled:opacity-40 transition-all"
                >
                  <span className="text-lg leading-none shrink-0">{item.emoji}</span>
                  <span className="text-[11px] font-extrabold text-white leading-tight">
                    {item.text}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
