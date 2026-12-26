import { Pill, BookOpen, HelpCircle, Wifi, WifiOff, Fingerprint } from 'lucide-react';
import PwaInstallButton from './PwaInstallButton';

export default function HeaderBanner({
  playerId,
  isConnected,
  onOpenCards,
  onOpenRules,
}) {
  const shortId = playerId ? `${playerId.slice(0, 6)}…${playerId.slice(-4)}` : '—';

  return (
    <header
      style={{
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
      className="w-full h-11 border-b-[2.5px] border-[#0B0D1A] bg-[#1A1E38] shrink-0 z-30 flex items-center justify-between gap-2"
    >
      <div className="flex items-center gap-2 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] flex items-center justify-center shrink-0 -rotate-6">
          <Pill className="w-4 h-4 text-white" />
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm sm:text-base font-extrabold tracking-wide text-white truncate">
            SIDE EFFECTS
          </span>
          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#FFB703] text-[#0B0D1A] border border-[#0B0D1A] shrink-0">
            อาการข้างเคียง
          </span>
          <span className="hidden lg:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#131629] border border-[#0B0D1A] text-[10px] font-mono text-[#A5AED6]">
            <Fingerprint className="w-3 h-3 text-[#2EC4B6]" />
            ID: {shortId}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <PwaInstallButton />

        <button
          type="button"
          onClick={onOpenRules}
          className="h-8 px-2.5 rounded-xl bg-[#FFB703] text-[#0B0D1A] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none inline-flex items-center gap-1 text-xs font-extrabold transition-all"
          title="คู่มือวิธีเล่นฉบับย่อ"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>วิธีเล่น</span>
        </button>

        <button
          type="button"
          onClick={onOpenCards}
          className="h-8 px-2.5 rounded-xl text-xs font-extrabold bg-[#252B4D] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-white inline-flex items-center gap-1 transition-all"
          title="ดูข้อมูลการ์ดสำรับมาตรฐาน 84 ใบ"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#2EC4B6]" />
          <span>คลังไพ่ 84 ใบ</span>
        </button>

        <div
          className={`h-8 px-2.5 rounded-xl text-[11px] font-extrabold border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] inline-flex items-center gap-1 ${
            isConnected ? 'bg-[#2EC4B6] text-[#0B0D1A]' : 'bg-[#FF5A5F] text-white'
          }`}
        >
          {isConnected ? (
            <>
              <Wifi className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ออนไลน์</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 animate-pulse" />
              <span className="hidden sm:inline">ออฟไลน์</span>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
