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
    <div className="flex-1 min-h-0 w-full safe-landscape-pad flex items-center justify-center overflow-hidden">
      <div className="w-full max-w-[960px] h-full max-h-[380px] py-2 grid grid-cols-12 gap-3 items-stretch">
        {/* คอลัมน์ซ้าย (5 ส่วน): โลโก้คำโปรย + ตั้งชื่อเล่น */}
        <div className="col-span-5 rounded-2xl bg-[#212645] border-[2.5px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] p-3.5 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <span className="inline-block text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#8338EC] text-white border border-[#0B0D1A]">
                PARTY CARD GAME • 2–8 คน
              </span>
              <div className="w-9 h-9 rounded-xl bg-[#FFB703] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] flex items-center justify-center shrink-0 rotate-6">
                <Sparkles className="w-4 h-4 text-[#0B0D1A]" />
              </div>
            </div>

            <h1 className="text-base sm:text-lg font-extrabold text-white leading-snug">
              รักษาให้รอด... ก่อนโดนเพื่อนยัดโรค!
            </h1>
            <p className="text-[11px] font-medium text-[#A5AED6] leading-relaxed">
              กินยารักษาโรคตัวเองให้ครบ แต่ระวังผลข้างเคียง 10 วินาทีที่เพื่อนพร้อมยัดโรคใหม่ใส่หน้า!
            </p>
          </div>

          <div className="space-y-2 pt-2">
            {errorMessage && (
              <div className="rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-bold text-white">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span className="truncate">{errorMessage}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="nickname-input"
                className="block text-xs font-extrabold text-white mb-1"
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
                className="w-full h-10 px-3 rounded-xl bg-[#131629] border-2 border-[#0B0D1A] text-white font-semibold placeholder:text-[#A5AED6]/45 text-xs sm:text-sm focus:outline-none focus:border-[#2EC4B6] transition"
              />
            </div>
          </div>
        </div>

        {/* คอลัมน์ขวา (7 ส่วน): เข้าห้องด้วยรหัส & สร้างห้องใหม่ */}
        <div className="col-span-7 flex flex-col justify-between gap-3">
          {/* กล่องเข้าห้องเพื่อน */}
          <form
            onSubmit={handleJoin}
            className="flex-1 rounded-2xl bg-[#212645] border-[2.5px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] p-3.5 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-white">เข้าห้องด้วยรหัส 4 ตัวอักษร</h2>
                <p className="text-[11px] text-[#A5AED6]">กรอกรหัสห้องที่เพื่อนส่งให้แล้วกดเข้าโต๊ะได้เลย</p>
              </div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#131629] text-[#2EC4B6] border border-[#0B0D1A]">
                JOIN ROOM
              </span>
            </div>

            <div className="flex gap-2.5 pt-2">
              <input
                type="text"
                value={roomCodeInput}
                onChange={handleCodeChange}
                placeholder="A7KP"
                maxLength={4}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                className="w-32 sm:w-36 h-11 px-3 rounded-xl bg-[#131629] border-2 border-[#0B0D1A] text-center font-mono text-lg font-extrabold tracking-[0.25em] uppercase text-[#FFB703] placeholder:text-[#A5AED6]/35 focus:outline-none focus:border-[#FFB703] transition"
              />

              <button
                type="submit"
                disabled={!isConnected || isSubmitting}
                className="flex-1 h-11 rounded-xl bg-[#2EC4B6] hover:brightness-105 text-[#0B0D1A] font-extrabold text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:pointer-events-none transition-all"
              >
                <LogIn className="w-4 h-4" />
                <span>{isSubmitting ? 'กำลังเข้า...' : 'เข้าห้องเลย!'}</span>
              </button>
            </div>
          </form>

          {/* กล่องสร้างห้องใหม่ */}
          <div className="flex-1 rounded-2xl bg-[#212645] border-[2.5px] border-[#0B0D1A] shadow-[0_5px_0_#0B0D1A] p-3.5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-white">เปิดห้องปาร์ตี้ใหม่ (เป็น Host)</h2>
                <p className="text-[11px] text-[#A5AED6]">
                  สุ่มรหัสห้อง 4 ตัวอักษรภาษาอังกฤษตัวใหญ่ ชวนแก๊งเพื่อนได้สูงสุด 8 คน
                </p>
              </div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#131629] text-[#FF5A5F] border border-[#0B0D1A]">
                HOST
              </span>
            </div>

            <button
              type="button"
              onClick={handleCreate}
              disabled={!isConnected || isSubmitting}
              className="w-full h-11 rounded-xl bg-[#FF5A5F] hover:brightness-105 text-white font-extrabold text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-2 disabled:opacity-45 disabled:pointer-events-none transition-all mt-2"
            >
              <Plus className="w-5 h-5" />
              <span>{isSubmitting ? 'กำลังสร้างห้อง...' : 'สร้างห้องใหม่!'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
