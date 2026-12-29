import { useState, useEffect, useRef } from 'react';
import {
  Copy,
  Check,
  Crown,
  Users,
  Play,
  LogOut,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

async function copyTextSafe(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function WaitingRoom({
  room,
  myPlayerId,
  isSubmitting,
  onStartGame,
  onLeaveRoom,
}) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (!room) return null;

  const players = room.players || [];
  const minPlayers = room.minPlayers || 2;
  const maxPlayers = room.maxPlayers || 8;
  const isHost = room.hostId === myPlayerId;
  const playerCount = players.length;
  const canStart = isHost && playerCount >= minPlayers;

  const handleCopyCode = async () => {
    const ok = await copyTextSafe(room.code || '');
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    }
  };

  const seats = Array.from({ length: maxPlayers }, (_, seatIndex) => {
    const occupant = players.find((p) => p.seatIndex === seatIndex) || null;
    return {
      seatIndex,
      seatNumber: seatIndex + 1,
      occupant,
    };
  });

  return (
    <div className="flex-1 min-h-0 min-w-0 w-full overflow-y-auto touch-pan-y thin-scroll safe-landscape-pad">
      <div className="min-h-full w-full max-w-5xl h-tall:max-w-6xl mx-auto flex items-center justify-center py-1.5 h-tall:py-6">
        <div className="w-full grid grid-cols-12 gap-2.5 sm:gap-3.5 h-tall:gap-6 items-stretch min-h-0">
          {/* คอลัมน์ซ้าย (4 ส่วน): บัตรรหัสห้อง + คัดลอกรหัส + ออกจากห้อง */}
          <div className="col-span-4 min-w-0 rounded-2xl h-tall:rounded-3xl bg-[#212645] border-[2.5px] h-tall:border-[3px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] p-3 h-tall:p-6 flex flex-col justify-between gap-2.5">
            <div className="space-y-2 h-tall:space-y-3.5">
              <div className="flex items-center justify-between gap-1 flex-wrap">
                <span className="text-[11px] sm:text-xs h-tall:text-sm font-extrabold text-[#A5AED6]">
                  รหัสห้องปาร์ตี้
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] h-tall:text-xs font-extrabold border-2 border-[#0B0D1A] ${
                    playerCount >= minPlayers
                      ? 'bg-[#2EC4B6] text-[#0B0D1A]'
                      : 'bg-[#FFB703] text-[#0B0D1A]'
                  }`}
                >
                  <Users className="w-3 h-3 h-tall:w-3.5 h-tall:h-3.5" />
                  <span>
                    {playerCount}/{maxPlayers} คน
                  </span>
                </span>
              </div>

              <div className="rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] p-2.5 sm:p-3 h-tall:p-5 text-center space-y-2 h-tall:space-y-3">
                <div className="font-mono text-xl sm:text-3xl h-tall:text-4xl font-extrabold tracking-[0.24em] text-[#FFB703] select-all">
                  {room.code}
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className={`w-full h-8 sm:h-9 h-tall:h-11 rounded-xl font-extrabold text-[11px] sm:text-xs h-tall:text-sm inline-flex items-center justify-center gap-1.5 border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none transition-all ${
                    copied ? 'bg-[#2EC4B6] text-[#0B0D1A]' : 'bg-[#8338EC] text-white'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4" />
                      <span>คัดลอกรหัสแล้ว!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4" />
                      <span>คัดลอกรหัสห้อง</span>
                    </>
                  )}
                </button>
              </div>

              <p className="hidden h-tall:block text-xs text-[#A5AED6] leading-relaxed">
                ส่งรหัสห้อง 4 ตัวอักษรนี้ให้เพื่อนกรอกเข้าโต๊ะ เมื่อครบอย่างน้อย 2 คนแล้วกดเริ่มเกมได้เลย!
              </p>
            </div>

            <button
              type="button"
              onClick={onLeaveRoom}
              disabled={isSubmitting}
              className="w-full h-8 sm:h-9 h-tall:h-11 rounded-xl bg-[#281C33] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-[#FF5A5F] font-extrabold text-[11px] sm:text-xs h-tall:text-sm inline-flex items-center justify-center gap-1.5 transition-all"
            >
              <LogOut className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4" />
              <span>ออกจากห้อง</span>
            </button>
          </div>

          {/* คอลัมน์ขวา (8 ส่วน): รายชื่อผู้เล่นในห้อง 8 ที่นั่ง + แถบปุ่มเริ่มเกม */}
          <div className="col-span-8 min-w-0 flex flex-col justify-between gap-2 sm:gap-2.5 h-tall:gap-4">
            <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-4 gap-1.5 sm:gap-2 h-tall:gap-3">
              {seats.map(({ seatNumber, occupant }) => {
                if (!occupant) {
                  return (
                    <div
                      key={seatNumber}
                      className="px-2.5 sm:px-3 py-1.5 h-tall:py-3 rounded-2xl border-2 border-dashed border-[#3B4275] bg-[#181C36]/65 flex items-center justify-between text-[11px] sm:text-xs h-tall:text-sm text-[#A5AED6]/55 min-w-0"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 sm:w-7 sm:h-7 h-tall:w-9 h-tall:h-9 rounded-xl bg-[#131629] border border-[#3B4275] font-mono text-[10.5px] sm:text-[11px] h-tall:text-xs font-bold flex items-center justify-center shrink-0">
                          #{seatNumber}
                        </span>
                        <span className="truncate">ที่นั่งว่าง</span>
                      </div>
                    </div>
                  );
                }

                const isMe = occupant.playerId === myPlayerId;

                return (
                  <div
                    key={seatNumber}
                    className={`px-2.5 sm:px-3 py-1.5 h-tall:py-3 rounded-2xl border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] flex items-center justify-between gap-2 min-w-0 ${
                      isMe ? 'bg-[#28315E]' : 'bg-[#212645]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-6 h-6 sm:w-7 sm:h-7 h-tall:w-9 h-tall:h-9 rounded-xl font-mono text-[10.5px] sm:text-xs h-tall:text-sm font-extrabold flex items-center justify-center shrink-0 border-2 border-[#0B0D1A] ${
                          occupant.isHost
                            ? 'bg-[#FFB703] text-[#0B0D1A]'
                            : isMe
                              ? 'bg-[#2EC4B6] text-[#0B0D1A]'
                              : 'bg-[#131629] text-white'
                        }`}
                      >
                        #{seatNumber}
                      </div>

                      <div className="min-w-0 flex items-center gap-1 sm:gap-1.5 flex-wrap">
                        <span className="font-extrabold text-xs sm:text-sm h-tall:text-base text-white truncate max-w-[92px] sm:max-w-[125px] h-tall:max-w-[170px]">
                          {occupant.name}
                        </span>

                        {isMe && (
                          <span className="text-[9px] sm:text-[9.5px] h-tall:text-xs font-extrabold px-1.5 py-0.5 rounded-full bg-[#2EC4B6] text-[#0B0D1A] border border-[#0B0D1A] shrink-0">
                            คุณ
                          </span>
                        )}

                        {occupant.isHost && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] sm:text-[9.5px] h-tall:text-xs font-extrabold px-1.5 py-0.5 rounded-full bg-[#FFB703] text-[#0B0D1A] border border-[#0B0D1A] shrink-0">
                            <Crown className="w-2.5 h-2.5 h-tall:w-3 h-tall:h-3" />
                            HOST
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`w-2.5 h-2.5 h-tall:w-3 h-tall:h-3 rounded-full shrink-0 border border-[#0B0D1A] ${
                        occupant.connected ? 'bg-[#2EC4B6]' : 'bg-[#FF5A5F] animate-ping'
                      }`}
                      title={occupant.connected ? 'ออนไลน์' : 'หลุดการเชื่อมต่อ'}
                    />
                  </div>
                );
              })}
            </div>

            {/* แถบปุ่มเริ่มเกม (ด้านล่างของคอลัมน์ขวา) */}
            {isHost ? (
              <div className="flex items-center gap-2 shrink-0">
                {playerCount < minPlayers && (
                  <div className="px-3 h-9 sm:h-10 h-tall:h-12 rounded-xl bg-[#FFB703] text-[#0B0D1A] border-2 border-[#0B0D1A] inline-flex items-center gap-1.5 text-[11px] h-tall:text-sm font-extrabold shrink-0">
                    <AlertCircle className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4 shrink-0" />
                    <span>ต้องมีอย่างน้อย {minPlayers} คน</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onStartGame}
                  disabled={!canStart || isSubmitting}
                  className={`flex-1 min-w-0 h-9 sm:h-10 h-tall:h-12 rounded-xl font-extrabold text-xs sm:text-sm h-tall:text-base border-2 border-[#0B0D1A] inline-flex items-center justify-center gap-2 transition-all ${
                    canStart
                      ? 'bg-[#2EC4B6] text-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none'
                      : 'bg-[#252B4D] text-[#A5AED6]/55 cursor-not-allowed'
                  }`}
                >
                  <Play className="w-4 h-4 h-tall:w-5 h-tall:h-5 fill-current shrink-0" />
                  <span className="truncate">
                    {isSubmitting
                      ? 'กำลังสับไพ่...'
                      : canStart
                        ? `เริ่มเกมเลย! (${playerCount} คน)`
                        : 'รอเพื่อนเข้าห้อง...'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="w-full h-9 sm:h-10 h-tall:h-12 px-3 rounded-xl bg-[#131629] border-2 border-[#0B0D1A] flex items-center justify-center gap-2 text-xs h-tall:text-sm font-bold text-white shrink-0">
                <Sparkles className="w-4 h-4 text-[#FFB703] animate-bounce shrink-0" />
                <span className="truncate">
                  {playerCount < minPlayers
                    ? `รอผู้เล่นครบ ${minPlayers} คน...`
                    : 'รอ Host กดเริ่มเกม...'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
