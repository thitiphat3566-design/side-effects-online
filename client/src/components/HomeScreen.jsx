import { useState } from 'react';
import { Plus, LogIn, Sparkles, ShieldAlert } from 'lucide-react';

export default function HomeScreen({
  initialName,
  isConnected,
  isSubmitting,
  errorMessage,
  onClearError,
  onCreateRoom,
  onJoinRoom,
}) {
  const [nickname, setNickname] = useState(initialName || '');
  const [roomCodeInput, setRoomCodeInput] = useState('');

  const handleCreate = (e) => {
    e.preventDefault();
    onCreateRoom(nickname);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    onJoinRoom(roomCodeInput, nickname);
  };

  const handleCodeChange = (e) => {
    if (errorMessage) onClearError();
    const cleaned = e.target.value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    setRoomCodeInput(cleaned);
  };

  const handleNameChange = (e) => {
    if (errorMessage) onClearError();
    setNickname(e.target.value.slice(0, 20));
  };

  return (
    <div className="flex-1 min-h-0 min-w-0 w-full overflow-y-auto touch-pan-y thin-scroll safe-landscape-pad">
      <div className="min-h-full w-full max-w-5xl h-tall:max-w-6xl mx-auto flex items-center justify-center py-1.5 h-tall:py-6">
        <div className="w-full grid grid-cols-12 gap-2.5 sm:gap-3.5 h-tall:gap-6 items-stretch min-h-0">
          {/* คอลัมน์ซ้าย (5 ส่วน): โลโก้คำโปรย + ตั้งชื่อเล่น */}
          <div className="col-span-5 min-w-0 rounded-2xl h-tall:rounded-3xl bg-[#212645] border-[2.5px] h-tall:border-[3px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] p-3 sm:p-3.5 h-tall:p-6 flex flex-col justify-between gap-2.5">
            <div className="space-y-1.5 h-tall:space-y-3">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-block text-[9.5px] sm:text-[10px] h-tall:text-xs font-extrabold px-2.5 py-0.5 h-tall:px-3 h-tall:py-1 rounded-full bg-[#8338EC] text-white border border-[#0B0D1A]">
                  PARTY CARD GAME • 2–8 คน
                </span>
                <div className="w-8 h-8 sm:w-9 sm:h-9 h-tall:w-11 h-tall:h-11 rounded-xl bg-[#FFB703] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] flex items-center justify-center shrink-0 rotate-6">
                  <Sparkles className="w-4 h-4 h-tall:w-5 h-tall:h-5 text-[#0B0D1A]" />
                </div>
              </div>

              <h1 className="text-sm sm:text-lg h-tall:text-2xl font-extrabold text-white leading-snug">
                รักษาให้รอด... ก่อนโดนเพื่อนยัดโรค!
              </h1>
              <p className="text-[10.5px] sm:text-[11px] h-tall:text-sm font-medium text-[#A5AED6] leading-relaxed">
                กินยารักษาโรคตัวเองให้ครบ แต่ระวังผลข้างเคียง 10 วินาทีที่เพื่อนพร้อมยัดโรคใหม่ใส่หน้า!
              </p>
            </div>

            <div className="space-y-2 h-tall:space-y-3">
              {errorMessage && (
                <div className="rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] h-tall:text-xs font-bold text-white">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span className="truncate">{errorMessage}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="nickname-input"
                  className="block text-[11px] sm:text-xs h-tall:text-sm font-extrabold text-white mb-1 h-tall:mb-1.5"
                >
                  ชื่อเล่นของคุณ <span className="text-[#FF5A5F]">*</span>
                </label>
                <input
                  id="nickname-input"
                  type="text"
                  value={nickname}
                  onChange={handleNameChange}
                  placeholder="เช่น หมอเถื่อน, นนท์สายยัด..."
                  maxLength={20}
                  autoComplete="off"
                  className="w-full h-9 sm:h-10 h-tall:h-12 px-3 h-tall:px-4 rounded-xl bg-[#131629] border-2 border-[#0B0D1A] text-white font-semibold placeholder:text-[#A5AED6]/45 text-xs sm:text-sm h-tall:text-base focus:outline-none focus:border-[#2EC4B6] transition"
                />
              </div>
            </div>
          </div>

          {/* คอลัมน์ขวา (7 ส่วน): เข้าห้องด้วยรหัส & สร้างห้องใหม่ */}
          <div className="col-span-7 min-w-0 flex flex-col justify-between gap-2.5 sm:gap-3 h-tall:gap-5">
            {/* กล่องเข้าห้องเพื่อน */}
            <form
              onSubmit={handleJoin}
              className="flex-1 rounded-2xl h-tall:rounded-3xl bg-[#212645] border-[2.5px] h-tall:border-[3px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] p-3 sm:p-3.5 h-tall:p-6 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm h-tall:text-lg font-extrabold text-white truncate">
                    เข้าห้องด้วยรหัส 4 ตัวอักษร
                  </h2>
                  <p className="text-[10.5px] sm:text-[11px] h-tall:text-sm text-[#A5AED6] truncate">
                    กรอกรหัสห้องที่เพื่อนส่งให้แล้วกดเข้าโต๊ะได้เลย
                  </p>
                </div>
                <span className="text-[9.5px] sm:text-[10px] h-tall:text-xs font-extrabold px-2 py-0.5 rounded-full bg-[#131629] text-[#2EC4B6] border border-[#0B0D1A] shrink-0">
                  JOIN ROOM
                </span>
              </div>

              <div className="flex gap-2 sm:gap-2.5 h-tall:gap-3.5">
                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={handleCodeChange}
                  placeholder="A7KP"
                  maxLength={4}
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-28 sm:w-36 h-tall:w-44 h-9 sm:h-11 h-tall:h-13 px-2.5 sm:px-3 rounded-xl bg-[#131629] border-2 border-[#0B0D1A] text-center font-mono text-base sm:text-lg h-tall:text-2xl font-extrabold tracking-[0.22em] uppercase text-[#FFB703] placeholder:text-[#A5AED6]/35 focus:outline-none focus:border-[#FFB703] transition shrink-0"
                />

                <button
                  type="submit"
                  disabled={!isConnected || isSubmitting}
                  className="flex-1 min-w-0 h-9 sm:h-11 h-tall:h-13 px-3 rounded-xl bg-[#2EC4B6] hover:brightness-105 text-[#0B0D1A] font-extrabold text-xs sm:text-sm h-tall:text-base border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-1.5 sm:gap-2 disabled:opacity-45 disabled:pointer-events-none transition-all"
                >
                  <LogIn className="w-4 h-4 h-tall:w-5 h-tall:h-5 shrink-0" />
                  <span className="truncate">
                    {isSubmitting ? 'กำลังเข้า...' : 'เข้าห้องเลย!'}
                  </span>
                </button>
              </div>
            </form>

            {/* กล่องสร้างห้องใหม่ */}
            <div className="flex-1 rounded-2xl h-tall:rounded-3xl bg-[#212645] border-[2.5px] h-tall:border-[3px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] p-3 sm:p-3.5 h-tall:p-6 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-sm h-tall:text-lg font-extrabold text-white truncate">
                    เปิดห้องปาร์ตี้ใหม่ (เป็น Host)
                  </h2>
                  <p className="text-[10.5px] sm:text-[11px] h-tall:text-sm text-[#A5AED6] truncate">
                    สุ่มรหัสห้อง 4 ตัวอักษรภาษาอังกฤษตัวใหญ่ ชวนแก๊งเพื่อนได้สูงสุด 8 คน
                  </p>
                </div>
                <span className="text-[9.5px] sm:text-[10px] h-tall:text-xs font-extrabold px-2 py-0.5 rounded-full bg-[#131629] text-[#FF5A5F] border border-[#0B0D1A] shrink-0">
                  HOST
                </span>
              </div>

              <button
                type="button"
                onClick={handleCreate}
                disabled={!isConnected || isSubmitting}
                className="w-full h-9 sm:h-11 h-tall:h-13 rounded-xl bg-[#FF5A5F] hover:brightness-105 text-white font-extrabold text-xs sm:text-sm h-tall:text-base border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:pointer-events-none transition-all"
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5 h-tall:w-6 h-tall:h-6 shrink-0" />
                <span>{isSubmitting ? 'กำลังสร้างห้อง...' : 'สร้างห้องใหม่!'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
