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
        paddingTop: 'max(0.2rem, env(safe-area-inset-top))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
      className="w-full py-1 h-tall:py-2.5 border-b-[2.5px] border-[#0B0D1A] bg-[#1A1E38] shrink-0 z-10"
    >
      <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 h-tall:w-10 h-tall:h-10 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] flex items-center justify-center shrink-0 -rotate-6">
            <Pill className="w-3.5 h-3.5 sm:w-4 sm:h-4 h-tall:w-5 h-tall:h-5 text-white" />
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="text-xs sm:text-base h-tall:text-lg font-extrabold tracking-wide text-white truncate">
              SIDE EFFECTS
            </span>
            <span className="text-[9.5px] sm:text-[10px] h-tall:text-xs font-extrabold px-2 py-0.5 rounded-full bg-[#FFB703] text-[#0B0D1A] border border-[#0B0D1A] shrink-0">
              อาการข้างเคียง
            </span>
            <span className="hidden lg:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#131629] border border-[#0B0D1A] text-[10px] h-tall:text-xs font-mono text-[#A5AED6] shrink-0">
              <Fingerprint className="w-3 h-3 text-[#2EC4B6]" />
              ID: {shortId}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 h-tall:gap-2 shrink-0">
          <PwaInstallButton />

          <button
            type="button"
            onClick={onOpenRules}
            className="h-7 sm:h-8 h-tall:h-10 px-2 sm:px-2.5 h-tall:px-3.5 rounded-xl bg-[#FFB703] text-[#0B0D1A] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none inline-flex items-center gap-1 text-[11px] sm:text-xs h-tall:text-sm font-extrabold transition-all"
            title="คู่มือวิธีเล่นฉบับย่อ"
          >
            <HelpCircle className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4" />
            <span>วิธีเล่น</span>
          </button>

          <button
            type="button"
            onClick={onOpenCards}
            className="h-7 sm:h-8 h-tall:h-10 px-2 sm:px-2.5 h-tall:px-3.5 rounded-xl text-[11px] sm:text-xs h-tall:text-sm font-extrabold bg-[#252B4D] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-white inline-flex items-center gap-1 transition-all"
            title="ดูข้อมูลการ์ดสำรับมาตรฐาน 84 ใบ"
          >
            <BookOpen className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4 text-[#2EC4B6]" />
            <span className="hidden sm:inline">คลังไพ่ 84 ใบ</span>
            <span className="sm:hidden">คลังไพ่</span>
          </button>

          <div
            className={`h-7 sm:h-8 h-tall:h-10 px-2 sm:px-2.5 h-tall:px-3.5 rounded-xl text-[10.5px] sm:text-[11px] h-tall:text-xs font-extrabold border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] inline-flex items-center gap-1 ${
              isConnected ? 'bg-[#2EC4B6] text-[#0B0D1A]' : 'bg-[#FF5A5F] text-white'
            }`}
          >
            {isConnected ? (
              <>
                <Wifi className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4" />
                <span className="hidden sm:inline">ออนไลน์</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 h-tall:w-4 h-tall:h-4 animate-pulse" />
                <span className="hidden sm:inline">ออฟไลน์</span>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
