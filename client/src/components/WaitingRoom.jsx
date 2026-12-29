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
    <div className="flex-1 min-h-0 w-full safe-landscape-pad flex items-center justify-center overflow-hidden">
      <div className="w-full max-w-[1024px] h-full max-h-[390px] py-2 grid grid-cols-12 gap-3 items-stretch">
        {/* คอลัมน์ซ้าย (4 ส่วน): บัตรรหัสห้อง + ปุ่มเริ่มเกม/ออกห้อง */}
        <div className="col-span-4 rounded-2xl bg-[#212645] border-[2.5px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] p-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-extrabold text-[#A5AED6]">รหัสห้องปาร์ตี้</span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold border-2 border-[#0B0D1A] ${
                  playerCount >= room.minPlayers
                    ? 'bg-[#2EC4B6] text-[#0B0D1A]'
                    : 'bg-[#FFB703] text-[#0B0D1A]'
                }`}
              >
                <Users className="w-3 h-3" />
                <span>
                  {playerCount}/{room.maxPlayers} คน
                </span>
              </span>
            </div>

            <div className="rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] p-3 text-center space-y-2">
              <div className="font-mono text-2xl sm:text-3xl font-extrabold tracking-[0.26em] text-[#FFB703] select-all">
                {room.code}
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className={`w-full h-9 rounded-xl font-extrabold text-xs inline-flex items-center justify-center gap-1.5 border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none transition-all ${
                  copied ? 'bg-[#2EC4B6] text-[#0B0D1A]' : 'bg-[#8338EC] text-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>คัดลอกรหัสแล้ว!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>คัดลอกรหัสห้อง</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            {isHost ? (
              <>
                {playerCount < room.minPlayers && (
                  <div className="flex items-center justify-center gap-1 text-[10.5px] font-bold text-[#0B0D1A] bg-[#FFB703] border-2 border-[#0B0D1A] rounded-xl py-1.5 px-2 text-center">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>ต้องมีอย่างน้อย {room.minPlayers} คน</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onStartGame}
                  disabled={!canStart || isSubmitting}
                  className={`w-full h-11 rounded-xl font-extrabold text-sm border-2 border-[#0B0D1A] inline-flex items-center justify-center gap-1.5 transition-all ${
                    canStart
                      ? 'bg-[#2EC4B6] text-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none'
                      : 'bg-[#252B4D] text-[#A5AED6]/55 cursor-not-allowed'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>
                    {isSubmitting
                      ? 'กำลังสับไพ่...'
                      : canStart
                        ? `เริ่มเกม! (${playerCount} คน)`
                        : 'รอเพื่อนเข้า...'}
                  </span>
                </button>
              </>
            ) : (
              <div className="w-full py-2.5 px-2.5 rounded-xl bg-[#131629] border-2 border-[#0B0D1A] flex items-center justify-center gap-1.5 text-[11px] font-bold text-white text-center">
                <Sparkles className="w-3.5 h-3.5 text-[#FFB703] animate-bounce shrink-0" />
                <span>
                  {playerCount < room.minPlayers
                    ? `รอครบ ${room.minPlayers} คน...`
                    : 'รอ Host กดเริ่มเกม...'}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={onLeaveRoom}
              disabled={isSubmitting}
              className="w-full h-9 rounded-xl bg-[#281C33] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-[#FF5A5F] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>ออกจากห้อง</span>
            </button>
          </div>
        </div>

        {/* คอลัมน์ขวา (8 ส่วน): ตารางที่นั่ง 2 คอลัมน์ x 4 แถว (ครบ 8 คนในจอเดียว ไม่ต้องเลื่อน!) */}
        <div className="col-span-8 grid grid-cols-2 grid-rows-4 gap-2">
          {seats.map(({ seatNumber, occupant }) => {
            if (!occupant) {
              return (
                <div
                  key={seatNumber}
                  className="px-3 rounded-2xl border-2 border-dashed border-[#3B4275] bg-[#181C36]/65 flex items-center justify-between text-xs text-[#A5AED6]/55"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-xl bg-[#131629] border border-[#3B4275] font-mono text-[11px] font-bold flex items-center justify-center">
                      #{seatNumber}
                    </span>
                    <span>ที่นั่งว่าง</span>
                  </div>
                </div>
              );
            }

            const isMe = occupant.playerId === myPlayerId;

            return (
              <div
                key={seatNumber}
                className={`px-3 rounded-2xl border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] flex items-center justify-between gap-2 ${
                  isMe ? 'bg-[#28315E]' : 'bg-[#212645]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-xl font-mono text-xs font-extrabold flex items-center justify-center shrink-0 border-2 border-[#0B0D1A] ${
                      occupant.isHost
                        ? 'bg-[#FFB703] text-[#0B0D1A]'
                        : isMe
                          ? 'bg-[#2EC4B6] text-[#0B0D1A]'
                          : 'bg-[#131629] text-white'
                    }`}
                  >
                    #{seatNumber}
                  </div>

                  <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                    <span className="font-extrabold text-xs sm:text-sm text-white truncate max-w-[110px]">
                      {occupant.name}
                    </span>

                    {isMe && (
                      <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#2EC4B6] text-[#0B0D1A] border border-[#0B0D1A]">
                        คุณ
                      </span>
                    )}

                    {occupant.isHost && (
                      <span className="inline-flex items-center gap-0.5 text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#FFB703] text-[#0B0D1A] border border-[#0B0D1A]">
                        <Crown className="w-2.5 h-2.5" />
                        HOST
                      </span>
                    )}
                  </div>
                </div>

                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 border border-[#0B0D1A] ${
                    occupant.connected ? 'bg-[#2EC4B6]' : 'bg-[#FF5A5F] animate-ping'
                  }`}
                  title={occupant.connected ? 'ออนไลน์' : 'หลุดการเชื่อมต่อ'}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
