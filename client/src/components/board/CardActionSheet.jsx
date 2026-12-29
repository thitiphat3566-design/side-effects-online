import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  RefreshCw,
  Check,
  AlertCircle,
  Sparkles,
  Pill,
  Skull,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import VintageCard from '../VintageCard';
import {
  evaluateCardPlayability,
  canSwapDisorderPair,
  DISORDER_NAMES_TH,
} from '../../utils/gameHelpers';

/**
 * Landscape 2-Column Card Detail & Target Selection Modal
 * - ฝั่งซ้าย: โชว์การ์ดขนาดใหญ่พร้อมแอนิเมชันเคลื่อนไหวตามเอกลักษณ์ (<AnimatedCardArt />)
 * - ฝั่งขวา: คำอธิบายเต็ม + ปุ่มเลือกเป้าหมายแบบกันกดพลาด
 */
export default function CardActionSheet({
  card,
  game,
  myPlayerId,
  forceDiscardDrawMode = false,
  isSubmitting = false,
  onClose,
  onPlayDrug,
  onPlayTherapy,
  onPlayEpisode,
  onPlayRelapse,
  onPlayMisdiagnosis,
  onDiscardAndDraw,
}) {
  const [selectedMyDisorderId, setSelectedMyDisorderId] = useState('');
  const [selectedTargetPlayerId, setSelectedTargetPlayerId] = useState('');
  const [selectedTargetDisorderId, setSelectedTargetDisorderId] = useState('');

  const me = game?.players?.find((p) => p.playerId === myPlayerId);
  const opponents = (game?.players || []).filter((p) => p.playerId !== myPlayerId);
  const isMyTurn = game?.currentTurnPlayerId === myPlayerId;
  const canUseTurnAction =
    isMyTurn && game?.phase === 'ACTION_PHASE' && (game?.actionsLeft || 0) > 0;
  const canDiscardDraw =
    canUseTurnAction && !me?.statusEffects?.includes('no_draw_next');

  const evaluation = card ? evaluateCardPlayability(card, game, myPlayerId) : null;

  useEffect(() => {
    if (!card || !me) return;
    setSelectedMyDisorderId('');
    setSelectedTargetPlayerId('');
    setSelectedTargetDisorderId('');

    if (card.type === 'DRUG') {
      const match = (me.disorders || []).find(
        (d) => d.disorderKey === card.treats && d.treatedBy === null
      );
      if (match) setSelectedMyDisorderId(match.instanceId);
    } else if (card.type === 'THERAPY') {
      const valid = (me.disorders || []).find(
        (d) => d.disorderKey !== 'tremors' && d.canTherapy !== false
      );
      if (valid) setSelectedMyDisorderId(valid.instanceId);
    } else if (card.type === 'EPISODE') {
      const validOpp = opponents.find((opp) =>
        (opp.disorders || []).some(
          (d) => d.disorderKey === card.targetDisorder && d.treatedBy === null
        )
      );
      if (validOpp) setSelectedTargetPlayerId(validOpp.playerId);
    } else if (card.type === 'RELAPSE') {
      for (const opp of opponents) {
        const treated = (opp.disorders || []).find((d) => d.treatedBy !== null);
        if (treated) {
          setSelectedTargetPlayerId(opp.playerId);
          setSelectedTargetDisorderId(treated.instanceId);
          break;
        }
      }
    } else if (card.type === 'MISDIAGNOSIS') {
      const firstUntreated = (me.disorders || []).find((d) => d.treatedBy === null);
      if (firstUntreated) {
        setSelectedMyDisorderId(firstUntreated.instanceId);
      }
    }
  }, [card?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const mySelectedDisorderObj = me?.disorders?.find(
    (d) => d.instanceId === selectedMyDisorderId
  );

  return (
    <AnimatePresence>
      {card && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[min(92dvw,670px)] h-tall:max-w-[min(92dvw,820px)] max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#1E223D] border-[3px] border-[#0B0D1A] shadow-[0_8px_0_#0B0D1A] flex flex-col overflow-hidden"
          >
            {/* หัว Modal */}
            <div className="py-1.5 sm:py-2 px-3.5 sm:px-4 flex items-center justify-between border-b-2 border-[#0B0D1A] bg-[#252B4D] shrink-0">
              <span className="text-xs h-tall:text-sm font-extrabold text-[#FFB703] truncate">
                {forceDiscardDrawMode
                  ? '🔄 โหมดทิ้งไพ่แล้วจั่วใหม่'
                  : `🃏 ${card.name} (${card.nameEn})`}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none flex items-center justify-center text-white transition-all shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* เนื้อหาแบ่งซ้าย (การ์ดเคลื่อนไหว) - ขวา (ตัวเลือกเป้าหมาย) */}
            <div className="flex-1 min-h-0 flex flex-row gap-3 sm:gap-4 p-2.5 sm:p-3.5 h-tall:p-5 overflow-hidden">
              {/* ซ้าย: การ์ดขนาดใหญ่พร้อมแอนิเมชันมีชีวิต */}
              <div className="shrink-0 flex items-center justify-center">
                <VintageCard
                  card={card}
                  size="lg"
                  animated={true}
                  playable={evaluation?.playable}
                />
              </div>

              {/* ขวา: คำอธิบาย + เลือกเป้าหมาย */}
              <div className="flex-1 min-w-0 overflow-y-auto thin-scroll pr-1 flex flex-col justify-between gap-2.5">
                <div className="space-y-2.5">
                  <div className="rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] p-2.5 text-xs text-white leading-relaxed">
                    {card.description}
                  </div>

                  {forceDiscardDrawMode && canDiscardDraw && (
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => onDiscardAndDraw([card.id])}
                      className="w-full py-3 rounded-2xl bg-[#FFB703] text-[#0B0D1A] font-extrabold text-xs sm:text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-2 transition-all"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>ยืนยันทิ้ง "{card.name}" แล้วจั่วใหม่ 1 ใบ!</span>
                    </button>
                  )}

                  {evaluation?.playable ? (
                    <div className="rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] p-3 space-y-2.5">
                      {/* 1. DRUG */}
                      {card.type === 'DRUG' && (
                        <>
                          <div className="text-xs font-extrabold text-[#2EC4B6] flex items-center gap-1.5">
                            <Pill className="w-4 h-4" />
                            <span>เลือกโรคของคุณที่จะแปะยารักษา:</span>
                          </div>
                          <div className="grid grid-cols-1 gap-1.5">
                            {(me?.disorders || [])
                              .filter(
                                (d) => d.disorderKey === card.treats && d.treatedBy === null
                              )
                              .map((d) => {
                                const active = selectedMyDisorderId === d.instanceId;
                                return (
                                  <button
                                    key={d.instanceId}
                                    type="button"
                                    onClick={() => setSelectedMyDisorderId(d.instanceId)}
                                    className={`p-2 rounded-xl border-2 border-[#0B0D1A] text-left flex items-center justify-between text-xs font-extrabold transition-all ${
                                      active
                                        ? 'bg-[#2EC4B6] text-[#0B0D1A]'
                                        : 'bg-[#212645] text-[#A5AED6]'
                                    }`}
                                  >
                                    <span>โรค{d.name}</span>
                                    {active && <Check className="w-4 h-4" />}
                                  </button>
                                );
                              })}
                          </div>
                          <button
                            type="button"
                            disabled={!selectedMyDisorderId || isSubmitting}
                            onClick={() => onPlayDrug(card.id, selectedMyDisorderId)}
                            className="w-full py-3 rounded-xl bg-[#2EC4B6] hover:brightness-105 text-[#0B0D1A] font-extrabold text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-2 disabled:opacity-45 transition-all"
                          >
                            <Pill className="w-4 h-4" />
                            <span>กินยารักษาโรคนี้! (1 Action)</span>
                          </button>
                        </>
                      )}

                      {/* 2. THERAPY */}
                      {card.type === 'THERAPY' && (
                        <>
                          <div className="text-xs font-extrabold text-[#FFB703] flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4" />
                            <span>เลือกโรคของคุณเพื่อบำบัดถาวร:</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {(me?.disorders || []).map((d) => {
                              const forbidden =
                                d.disorderKey === 'tremors' || d.canTherapy === false;
                              const active = selectedMyDisorderId === d.instanceId;
                              return (
                                <button
                                  key={d.instanceId}
                                  type="button"
                                  disabled={forbidden}
                                  onClick={() => setSelectedMyDisorderId(d.instanceId)}
                                  className={`p-2 rounded-xl border-2 border-[#0B0D1A] text-left text-xs transition-all ${
                                    forbidden
                                      ? 'bg-[#1A1E38]/50 text-[#A5AED6]/40 cursor-not-allowed'
                                      : active
                                        ? 'bg-[#FFB703] text-[#0B0D1A]'
                                        : 'bg-[#212645] text-white'
                                  }`}
                                >
                                  <div className="font-extrabold truncate">{d.name}</div>
                                  <div className="text-[9.5px] opacity-80">
                                    {forbidden ? 'ห้ามบำบัด!' : 'เลือกบำบัด'}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            disabled={!selectedMyDisorderId || isSubmitting}
                            onClick={() => onPlayTherapy(card.id, selectedMyDisorderId)}
                            className="w-full py-3 rounded-xl bg-[#FFB703] text-[#0B0D1A] font-extrabold text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-2 disabled:opacity-45 transition-all"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>ใช้จิตบำบัดรักษาถาวร! (1 Action)</span>
                          </button>
                        </>
                      )}

                      {/* 3. EPISODE */}
                      {card.type === 'EPISODE' && (
                        <>
                          <div className="text-xs font-extrabold text-[#A66BFF] flex items-center gap-1.5">
                            <Skull className="w-4 h-4" />
                            <span>
                              เลือกเพื่อนที่ป่วยโรค
                              {DISORDER_NAMES_TH[card.targetDisorder] || card.targetDisorder}:
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {opponents.map((opp) => {
                              const eligible = (opp.disorders || []).some(
                                (d) =>
                                  d.disorderKey === card.targetDisorder &&
                                  d.treatedBy === null
                              );
                              const active = selectedTargetPlayerId === opp.playerId;
                              return (
                                <button
                                  key={opp.playerId}
                                  type="button"
                                  disabled={!eligible}
                                  onClick={() => setSelectedTargetPlayerId(opp.playerId)}
                                  className={`p-2 rounded-xl border-2 border-[#0B0D1A] flex items-center justify-between text-xs font-extrabold transition-all ${
                                    !eligible
                                      ? 'bg-[#1A1E38]/50 text-[#A5AED6]/40 cursor-not-allowed'
                                      : active
                                        ? 'bg-[#8338EC] text-white'
                                        : 'bg-[#212645] text-white'
                                  }`}
                                >
                                  <span className="truncate">{opp.name}</span>
                                  {eligible && active && (
                                    <Check className="w-3.5 h-3.5 text-[#FFB703] shrink-0" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            disabled={!selectedTargetPlayerId || isSubmitting}
                            onClick={() => onPlayEpisode(card.id, selectedTargetPlayerId)}
                            className="w-full py-3 rounded-xl bg-[#8338EC] text-white font-extrabold text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-2 disabled:opacity-45 transition-all"
                          >
                            <Skull className="w-4 h-4" />
                            <span>ฟาดอาการกำเริบใส่เลย! (1 Action)</span>
                          </button>
                        </>
                      )}

                      {/* 4. RELAPSE */}
                      {card.type === 'RELAPSE' && (
                        <>
                          <div className="text-xs font-extrabold text-[#A66BFF] flex items-center gap-1.5">
                            <RotateCcw className="w-4 h-4" />
                            <span>เลือกโรคที่แปะยาของเพื่อนเพื่อกระชากยาออก:</span>
                          </div>
                          <div className="space-y-1.5 max-h-28 overflow-y-auto thin-scroll">
                            {opponents.flatMap((opp) =>
                              (opp.disorders || [])
                                .filter((d) => d.treatedBy !== null)
                                .map((d) => {
                                  const active =
                                    selectedTargetPlayerId === opp.playerId &&
                                    selectedTargetDisorderId === d.instanceId;
                                  return (
                                    <button
                                      key={d.instanceId}
                                      type="button"
                                      onClick={() => {
                                        setSelectedTargetPlayerId(opp.playerId);
                                        setSelectedTargetDisorderId(d.instanceId);
                                      }}
                                      className={`w-full p-2 rounded-xl border-2 border-[#0B0D1A] flex items-center justify-between text-left text-xs transition-all ${
                                        active
                                          ? 'bg-[#8338EC] text-white'
                                          : 'bg-[#212645] text-white'
                                      }`}
                                    >
                                      <span className="font-extrabold truncate">
                                        {opp.name} — โรค{d.name} ({d.treatedBy?.name})
                                      </span>
                                      {active && (
                                        <Check className="w-4 h-4 text-[#FFB703] shrink-0" />
                                      )}
                                    </button>
                                  );
                                })
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={
                              !selectedTargetPlayerId ||
                              !selectedTargetDisorderId ||
                              isSubmitting
                            }
                            onClick={() =>
                              onPlayRelapse(
                                card.id,
                                selectedTargetPlayerId,
                                selectedTargetDisorderId
                              )
                            }
                            className="w-full py-3 rounded-xl bg-[#8338EC] text-white font-extrabold text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-2 disabled:opacity-45 transition-all"
                          >
                            <RotateCcw className="w-4 h-4" />
                            <span>กระชากยาออก! (1 Action)</span>
                          </button>
                        </>
                      )}

                      {/* 5. MISDIAGNOSIS */}
                      {card.type === 'MISDIAGNOSIS' && (
                        <>
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-extrabold text-[#A66BFF]">
                              1) เลือกโรคของคุณ:
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {(me?.disorders || [])
                                .filter((d) => d.treatedBy === null)
                                .map((d) => {
                                  const active = selectedMyDisorderId === d.instanceId;
                                  return (
                                    <button
                                      key={d.instanceId}
                                      type="button"
                                      onClick={() => {
                                        setSelectedMyDisorderId(d.instanceId);
                                        setSelectedTargetPlayerId('');
                                        setSelectedTargetDisorderId('');
                                      }}
                                      className={`px-2.5 py-1 rounded-lg border-2 border-[#0B0D1A] text-[11px] font-extrabold ${
                                        active
                                          ? 'bg-[#FF5A5F] text-white'
                                          : 'bg-[#212645] text-white'
                                      }`}
                                    >
                                      โรค{d.name}
                                    </button>
                                  );
                                })}
                            </div>
                          </div>

                          {mySelectedDisorderObj && (
                            <div className="space-y-1">
                              <div className="text-[11px] font-extrabold text-[#A66BFF]">
                                2) เลือกโรคของเพื่อนที่จะสลับ:
                              </div>
                              <div className="space-y-1 max-h-24 overflow-y-auto thin-scroll">
                                {opponents.flatMap((opp) =>
                                  (opp.disorders || [])
                                    .filter((d) => d.treatedBy === null)
                                    .map((oppD) => {
                                      const check = canSwapDisorderPair(
                                        me,
                                        mySelectedDisorderObj,
                                        opp,
                                        oppD
                                      );
                                      const active =
                                        selectedTargetPlayerId === opp.playerId &&
                                        selectedTargetDisorderId === oppD.instanceId;
                                      return (
                                        <button
                                          key={oppD.instanceId}
                                          type="button"
                                          disabled={!check.valid}
                                          onClick={() => {
                                            setSelectedTargetPlayerId(opp.playerId);
                                            setSelectedTargetDisorderId(oppD.instanceId);
                                          }}
                                          className={`w-full p-1.5 rounded-lg border-2 border-[#0B0D1A] flex items-center justify-between text-left text-[11px] ${
                                            !check.valid
                                              ? 'bg-[#1A1E38]/50 text-[#A5AED6]/40 cursor-not-allowed'
                                              : active
                                                ? 'bg-[#8338EC] text-white'
                                                : 'bg-[#212645] text-white'
                                          }`}
                                        >
                                          <span className="font-bold truncate">
                                            {opp.name} — โรค{oppD.name}
                                            {!check.valid ? ` (${check.reason})` : ''}
                                          </span>
                                          {active && (
                                            <Check className="w-3.5 h-3.5 text-[#FFB703] shrink-0" />
                                          )}
                                        </button>
                                      );
                                    })
                                )}
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={
                              !selectedMyDisorderId ||
                              !selectedTargetPlayerId ||
                              !selectedTargetDisorderId ||
                              isSubmitting
                            }
                            onClick={() =>
                              onPlayMisdiagnosis(
                                card.id,
                                selectedMyDisorderId,
                                selectedTargetPlayerId,
                                selectedTargetDisorderId
                              )
                            }
                            className="w-full py-2.5 rounded-xl bg-[#8338EC] text-white font-extrabold text-xs sm:text-sm border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] active:translate-y-1 active:shadow-none inline-flex items-center justify-center gap-1.5 disabled:opacity-45 transition-all"
                          >
                            <Shuffle className="w-4 h-4" />
                            <span>ยืนยันสลับโรค! (1 Action)</span>
                          </button>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] p-2.5 flex items-start gap-2 text-xs font-semibold text-[#A5AED6]">
                      <AlertCircle className="w-4 h-4 text-[#FFB703] shrink-0 mt-0.5" />
                      <span>{evaluation?.reason}</span>
                    </div>
                  )}
                </div>

                {!forceDiscardDrawMode && canDiscardDraw && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => onDiscardAndDraw([card.id])}
                    className="w-full py-2.5 rounded-xl bg-[#252B4D] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-0.5 active:shadow-none text-[#FFB703] font-extrabold text-xs inline-flex items-center justify-center gap-1.5 transition-all shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>ทิ้งใบนี้แล้วจั่วใหม่ 1 ใบ (หรือกดปุ่ม "ทิ้งแล้วจั่ว" เพื่อเลือก 2 ใบ)</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
