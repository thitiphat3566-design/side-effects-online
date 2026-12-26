import {
  CheckCircle2,
  Layers,
  RotateCcw,
  LogOut,
  BookOpen,
  Crown,
  Lock,
  ScrollText,
} from 'lucide-react';
import CardIcon from './CardIcon';

export default function GameStartedScreen({
  room,
  game,
  myPlayerId,
  onOpenCards,
  onReturnToLobby,
  onLeaveRoom,
}) {
  const isHost = room.hostId === myPlayerId;
  const summary = room.gameSummary;
  const myHand = game?.myHand || [];
  const players = game?.players || [];
  const actionLog = game?.actionLog || [];

  return (
    <div className="flex-1 flex flex-col justify-between px-4 py-4 gap-4">
      <div className="space-y-3.5">
        {/* สถานะโต๊ะและกองไพ่จาก Game Engine */}
        <div className="dossier-card rounded-2xl p-4 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-clinical-mint to-clinical-crimsonBright" />

          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5 text-clinical-mintBright text-xs font-mono">
              <CheckCircle2 className="w-4 h-4" />
              <span>ROOM {room.code}</span>
            </div>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#0C1014] border border-clinical-border text-clinical-muted">
              {game?.phase || summary?.phase || 'ACTION_PHASE'}
            </span>
          </div>

          <h2 className="text-base font-bold text-clinical-bone">
            เทิร์นของ:{' '}
            <span className="text-clinical-mintBright">
              {game?.currentTurnPlayerName || summary?.currentTurnPlayerName || 'กำลังโหลด...'}
            </span>
          </h2>

          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="rounded-xl bg-[#0C0F12] border border-clinical-mint/40 p-2 text-center">
              <div className="font-mono text-base font-extrabold text-clinical-mintBright">
                {game?.actionsLeft ?? summary?.actionsLeft ?? 2}
              </div>
              <div className="text-[10px] text-clinical-muted">Actions คงเหลือ</div>
            </div>
            <div className="rounded-xl bg-[#0C0F12] border border-clinical-border p-2 text-center">
              <div className="font-mono text-base font-extrabold text-clinical-bone">
                {game?.drawPileCount ?? summary?.drawPileCount ?? '—'}
              </div>
              <div className="text-[10px] text-clinical-muted">กองจั่ว (Draw)</div>
            </div>
            <div className="rounded-xl bg-[#0C0F12] border border-clinical-crimson/40 p-2 text-center">
              <div className="font-mono text-base font-extrabold text-clinical-crimsonBright">
                {game?.discardPileCount ?? summary?.discardPileCount ?? 0}
              </div>
              <div className="text-[10px] text-clinical-muted">กองทิ้ง (Discard)</div>
            </div>
          </div>
        </div>

        {/* โรคหงายหน้าผู้เล่นแต่ละคน (ข้อมูลสาธารณะ) */}
        {players.length > 0 && (
          <div className="dossier-card rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-clinical-bone inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-clinical-mint" />
                โรคประจำตัวผู้ป่วยบนโต๊ะ
              </span>
              <span className="font-mono text-[10px] text-clinical-muted">
                {players.length} PLAYERS
              </span>
            </div>

            <div className="space-y-2">
              {players.map((p) => {
                const isMe = p.playerId === myPlayerId;
                return (
                  <div
                    key={p.playerId}
                    className={`p-2.5 rounded-xl border space-y-1.5 ${
                      p.isCurrentTurn
                        ? 'bg-[#13201C] border-clinical-mint/60'
                        : 'bg-[#0D1115] border-clinical-border'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-clinical-mint">
                          #{p.seatNumber}
                        </span>
                        <span className="font-semibold text-clinical-bone">{p.name}</span>
                        {isMe && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-clinical-mint/20 text-clinical-mintBright">
                            คุณ
                          </span>
                        )}
                        {p.isHost && <Crown className="w-3 h-3 text-amber-300" />}
                      </div>
                      <span className="font-mono text-[11px] text-clinical-muted">
                        ไพ่ในมือ: {p.handCount} ใบ
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {p.disorders.map((d) => (
                        <span
                          key={d.instanceId}
                          className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md border"
                          style={{
                            borderColor: `${d.color}88`,
                            backgroundColor: `${d.color}22`,
                            color: '#E6E2D8',
                          }}
                        >
                          <CardIcon name={d.icon} className="w-3 h-3" />
                          <span>{d.name}</span>
                          {d.treatedBy && (
                            <span className="text-clinical-mintBright font-bold">
                              (แปะยาแล้ว)
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ไพ่ในมือส่วนตัว (Server-Authoritative: เห็นเฉพาะเจ้าของ Socket) */}
        <div className="dossier-card rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-clinical-bone inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-clinical-mint" />
              ไพ่ในมือของคุณ ({myHand.length} ใบ • ซ่อนจากผู้เล่นอื่น)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {myHand.map((card) => (
              <div
                key={card.id}
                className="p-2 rounded-lg bg-[#0C1014] border border-clinical-border flex items-center gap-2"
                style={{ borderLeftWidth: '3px', borderLeftColor: card.color }}
              >
                <CardIcon
                  name={card.icon}
                  className="w-4 h-4 shrink-0"
                  style={{ color: card.color }}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-clinical-bone truncate">
                    {card.name}
                  </div>
                  <div className="font-mono text-[9px] text-clinical-muted truncate">
                    {card.type}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Log ล่าสุด 15 รายการ */}
        {actionLog.length > 0 && (
          <div className="dossier-card rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-clinical-bone inline-flex items-center gap-1.5">
                <ScrollText className="w-3.5 h-3.5 text-clinical-crimsonBright" />
                บันทึกเหตุการณ์สด (Action Log)
              </span>
              <span className="font-mono text-[10px] text-clinical-muted">
                {actionLog.length}/15
              </span>
            </div>

            <div className="max-h-28 overflow-y-auto thin-scroll space-y-1 text-[11px]">
              {[...actionLog].reverse().map((item) => (
                <div
                  key={item.id}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0B0E11] border border-clinical-border/60 text-clinical-bone"
                >
                  {item.message}
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenCards}
          className="w-full h-10 rounded-xl bg-clinical-card border border-clinical-mint/40 text-clinical-mintBright font-semibold text-xs inline-flex items-center justify-center gap-2 hover:bg-clinical-mint/10 active:scale-[0.98] transition"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>เปิดแฟ้มข้อมูลการ์ดทั้ง 88 ใบ</span>
        </button>
      </div>

      <div className="space-y-2">
        {isHost && (
          <button
            type="button"
            onClick={onReturnToLobby}
            className="w-full h-11 rounded-xl bg-clinical-mint text-[#07150F] font-bold text-xs inline-flex items-center justify-center gap-2 hover:bg-clinical-mintBright active:scale-[0.98] shadow-mintGlow transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>กลับสู่หน้า Lobby</span>
          </button>
        )}

        <button
          type="button"
          onClick={onLeaveRoom}
          className="w-full h-10 rounded-xl bg-[#161012] border border-clinical-crimson/60 text-red-300 font-semibold text-xs inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>ออกจากห้อง</span>
        </button>
      </div>
    </div>
  );
}
