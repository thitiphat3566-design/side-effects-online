import { motion, AnimatePresence } from 'framer-motion';
import VintageCard from '../VintageCard';

const EPISODE_FALLBACK_MAP = [
  { match: 'ซึมเศร้า', key: 'depression', name: 'อาการกำเริบ: ซึมเศร้า' },
  { match: 'ติดพนัน', key: 'gambling', name: 'อาการกำเริบ: ติดพนัน' },
  { match: 'วิตกกังวล', key: 'anxiety', name: 'อาการกำเริบ: วิตกกังวล' },
  { match: 'หวาดระแวง', key: 'paranoia', name: 'อาการกำเริบ: หวาดระแวง' },
  { match: 'คลุ้มคลั่ง', key: 'mania', name: 'อาการกำเริบ: คลุ้มคลั่ง' },
  { match: 'ตัวสั่น', key: 'tremors', name: 'อาการกำเริบ: ตัวสั่น' },
  { match: 'คลั่งผอม', key: 'anorexia', name: 'อาการกำเริบ: คลั่งผอม' },
  { match: 'นกเขาไม่ขัน', key: 'impotence', name: 'อาการกำเริบ: นกเขาไม่ขัน' },
];

function findNewlySlappedDisorderCard(game, prevGame) {
  if (!game?.players || !prevGame?.players) return null;
  for (const p of game.players) {
    const oldP = prevGame.players.find((op) => op.playerId === p.playerId);
    if (oldP && p.disorders.length > oldP.disorders.length) {
      const oldIds = new Set(oldP.disorders.map((d) => d.instanceId));
      const added = p.disorders.find((d) => !oldIds.has(d.instanceId));
      if (added) return added;
    }
  }
  return null;
}

/**
 * สร้างข้อมูลฉาก Cut-in (~1.2 วินาที) พร้อมการ์ดจริงเพื่อให้ <AnimatedCardArt /> ขยับตามเอกลักษณ์
 * รองรับครบทั้ง: กินยา / จิตบำบัด / ฟาดอาการกำเริบ / อาการทรุด(ดื้อยา) / วินิจฉัยผิด / ยัดโรคสำเร็จ
 */
export function buildDramaticCutIn(logEntry, game, prevGame) {
  if (!logEntry?.message) return null;
  const msg = logEntry.message;

  // 1. กินยา (Drug)
  if (msg.startsWith('💊')) {
    const drugCard = game?.sideEffectWindow?.drugCard || {
      id: 'cutin_drug',
      type: 'DRUG',
      drugKey: 'antidepressant',
      name: 'ยารักษาโรค',
      nameEn: 'Medicine',
      treats: 'depression',
    };
    return {
      id: logEntry.id,
      isAttack: false,
      headline: 'กินยารักษาโรค!',
      detail: msg.replace(/^💊\s*/, ''),
      bgClass: 'bg-[#1D424F]',
      accentText: 'text-[#2EC4B6]',
      card: drugCard,
    };
  }

  // 2. จิตบำบัด (Therapy)
  if (msg.startsWith('💚')) {
    return {
      id: logEntry.id,
      isAttack: false,
      headline: 'จิตบำบัด! หายขาดถาวร!',
      detail: msg.replace(/^💚\s*/, ''),
      bgClass: 'bg-[#3A2E14]',
      accentText: 'text-[#FFB703]',
      card: {
        id: 'cutin_therapy',
        type: 'THERAPY',
        name: 'จิตบำบัด',
        nameEn: 'Therapy',
        description: 'รักษาโรคหายขาดถาวร',
      },
    };
  }

  // 3. อาการกำเริบ (Episode)
  if (msg.startsWith('💀')) {
    let headline = 'อาการกำเริบ!';
    if (msg.includes('ข้ามเทิร์น')) headline = 'อาการกำเริบ! ข้ามเทิร์น!';
    else if (msg.includes('สุ่มทิ้งไพ่')) headline = 'อาการกำเริบ! สุ่มทิ้งไพ่!';
    else if (msg.includes('ทิ้งการ์ดยา')) headline = 'อาการกำเริบ! ทิ้งยาทั้งหมด!';
    else if (msg.includes('ขโมยไพ่')) headline = 'อาการกำเริบ! ขโมยไพ่!';
    else if (msg.includes('สลับไพ่ทั้งมือ')) headline = 'อาการกำเริบ! สลับไพ่ทั้งมือ!';
    else if (msg.includes('เสียไพ่สุ่ม')) headline = 'อาการกำเริบ! เสียไพ่ + ห้ามกินยา!';
    else if (msg.includes('ห้ามจั่วไพ่')) headline = 'อาการกำเริบ! ห้ามจั่วไพ่!';
    else if (msg.includes('ห้ามกินยา')) headline = 'อาการกำเริบ! ห้ามกินยา!';

    let epCard =
      game?.topDiscard?.type === 'EPISODE' ? game.topDiscard : null;
    if (!epCard) {
      const guessed =
        EPISODE_FALLBACK_MAP.find((item) => msg.includes(item.match)) ||
        EPISODE_FALLBACK_MAP[4];
      epCard = {
        id: `episode_${guessed.key}`,
        type: 'EPISODE',
        targetDisorder: guessed.key,
        name: guessed.name,
        nameEn: `Episode: ${guessed.key}`,
      };
    }

    return {
      id: logEntry.id,
      isAttack: true,
      headline,
      detail: msg.replace(/^💀\s*/, ''),
      bgClass: 'bg-[#8338EC]',
      accentText: 'text-[#FFB703]',
      card: epCard,
    };
  }

  // 4. อาการทรุด / ดื้อยา (Relapse)
  if (msg.startsWith('🔄')) {
    return {
      id: logEntry.id,
      isAttack: true,
      headline: 'อาการทรุด! กระชากยาหลุด!',
      detail: msg.replace(/^🔄\s*/, ''),
      bgClass: 'bg-[#8338EC]',
      accentText: 'text-[#FFB703]',
      card: {
        id: 'cutin_relapse',
        type: 'RELAPSE',
        name: 'อาการทรุด',
        nameEn: 'Relapse',
      },
    };
  }

  // 5. ยัดโรคผลข้างเคียงสำเร็จ (Slap Side Effect)
  if (msg.startsWith('⚡')) {
    const slappedCard = findNewlySlappedDisorderCard(game, prevGame) || {
      id: 'cutin_disorder',
      type: 'DISORDER',
      disorderKey: 'mania',
      name: 'อาการข้างเคียง',
      nameEn: 'Side Effect',
    };

    return {
      id: logEntry.id,
      isAttack: true,
      headline: 'โดนยัดผลข้างเคียงเต็มๆ!',
      detail: msg.replace(/^⚡\s*/, ''),
      bgClass: 'bg-[#FF5A5F]',
      accentText: 'text-[#FFB703]',
      card: slappedCard,
    };
  }

  // 6. วินิจฉัยผิดพลาด (Misdiagnosis)
  if (msg.startsWith('🔀')) {
    const misCard =
      game?.topDiscard?.type === 'MISDIAGNOSIS'
        ? game.topDiscard
        : {
            id: 'cutin_misdiagnosis',
            type: 'MISDIAGNOSIS',
            name: 'วินิจฉัยผิดพลาด',
            nameEn: 'Misdiagnosis',
          };

    return {
      id: logEntry.id,
      isAttack: true,
      headline: 'วินิจฉัยผิด! สลับโรค!',
      detail: msg.replace(/^🔀\s*/, ''),
      bgClass: 'bg-[#8338EC]',
      accentText: 'text-[#2EC4B6]',
      card: misCard,
    };
  }

  return null;
}

export default function DramaticCutIn({ cutIn, redFlashActive }) {
  return (
    <>
      {/* ขอบจอแวบสีปะการังสดเมื่อเกิดการโจมตี */}
      <AnimatePresence>
        {redFlashActive && (
          <motion.div
            key="comic-edge-flash"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.9, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            style={{
              boxShadow: 'inset 0 0 0 8px #FF5A5F, inset 0 0 55px rgba(255, 90, 95, 0.75)',
            }}
            className="fixed inset-0 z-[61] pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* ฉาก Cut-in กลางจอ (~1.2 วินาที) โชว์การ์ดเคลื่อนไหวตามเอกลักษณ์คู่กับแบนเนอร์ */}
      <AnimatePresence>
        {cutIn && (
          <div className="fixed inset-0 z-[62] pointer-events-none flex items-center justify-center px-4">
            <motion.div
              key={cutIn.id}
              initial={{ opacity: 0, scale: 0.82, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.88, y: -14 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3.5 max-w-[560px]"
            >
              {cutIn.card && (
                <motion.div
                  initial={{ rotate: -8, scale: 0.85 }}
                  animate={{ rotate: -3, scale: 1 }}
                  className="shrink-0"
                >
                  <VintageCard card={cutIn.card} size="cutin" animated={true} />
                </motion.div>
              )}

              <div
                className={`rounded-2xl ${cutIn.bgClass} border-[3px] border-[#0B0D1A] shadow-[0_7px_0_#0B0D1A] px-4 py-3 min-w-[230px] max-w-[360px]`}
              >
                <div
                  className={`text-base sm:text-lg font-extrabold tracking-wide drop-shadow-[0_2px_0_#0B0D1A] leading-tight ${cutIn.accentText}`}
                >
                  {cutIn.headline}
                </div>
                <div className="text-xs font-bold text-white leading-snug mt-1">
                  {cutIn.detail}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
