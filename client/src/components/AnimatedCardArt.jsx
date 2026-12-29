import { motion } from 'framer-motion';

/**
 * ระบุคีย์แอนิเมชันเฉพาะตัวของการ์ดแต่ละใบ
 */
export function resolveCardAnimationProfile(card) {
  if (!card) return 'none';

  if (card.type === 'DISORDER') {
    return card.disorderKey || 'none';
  }
  if (card.type === 'EPISODE') {
    return card.targetDisorder || 'mania';
  }
  if (card.type === 'DRUG') {
    const isPde5 =
      card.drugKey === 'pde5_inhibitor' ||
      String(card.nameEn || '').toLowerCase().includes('pde5');
    return isPde5 ? 'pde5_rocket' : 'drug_aura';
  }
  if (card.type === 'THERAPY') return 'therapy_halo';
  if (card.type === 'RELAPSE') return 'relapse_spin';
  if (card.type === 'MISDIAGNOSIS') return 'misdiagnosis_swap';

  return 'none';
}

/**
 * Motion Props ของตัวภาพอาร์ตเวิร์กตามเอกลักษณ์ของการ์ดแต่ละใบ
 */
function getArtworkMotionProps(profile) {
  switch (profile) {
    // 1. tremors / ep_tremors: สั่นถี่ยิบ
    case 'tremors':
      return {
        animate: {
          x: [-3.5, 3.5, -4, 4, -2.5, 2.5, 0],
          y: [1.5, -2, 2, -1.5, 1, -1, 0],
          rotate: [-1.4, 1.4, -1.8, 1.6, -1, 1, 0],
          scale: 1.05,
        },
        transition: { duration: 0.28, repeat: Infinity, ease: 'linear' },
      };

    // 2. depression / ep_depression: ลอยหม่นลงช้าๆ
    case 'depression':
      return {
        animate: {
          y: [-2, 7, -2],
          scale: [1.03, 1.0, 1.03],
        },
        transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
      };

    // 3. anxiety / ep_anxiety: เต้นตุบๆ ถี่ขึ้นเหมือนหัวใจตื่นตระหนก
    case 'anxiety':
      return {
        animate: {
          scale: [1.02, 1.09, 1.03, 1.11, 1.02],
        },
        transition: {
          duration: 0.65,
          times: [0, 0.18, 0.34, 0.52, 1],
          repeat: Infinity,
          ease: 'easeInOut',
        },
      };

    // 4. mania / ep_mania: หมุนเอียงเร็วๆ + ซูมกระตุก
    case 'mania':
      return {
        animate: {
          rotate: [0, -5.5, 6.5, -4.5, 5.5, 0],
          scale: [1.03, 1.12, 0.99, 1.14, 1.03],
        },
        transition: { duration: 0.72, repeat: Infinity, ease: 'easeInOut' },
      };

    // 5. paranoia / ep_paranoia: แพนสอดส่องซ้าย-ขวาอย่างหวาดระแวง
    case 'paranoia':
      return {
        animate: {
          scale: 1.1,
          x: [-8, 8, -4, 7, -8],
          y: [0, -2, 2, -1, 0],
        },
        transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
      };

    // 6. impotence / ep_impotence: เอียงคอตกหดตัวลงช้าๆ
    case 'impotence':
      return {
        style: { transformOrigin: '50% 90%' },
        animate: {
          rotate: [0, 7, 10, 7, 0],
          scaleY: [1.02, 0.92, 0.89, 0.93, 1.02],
          y: [0, 6, 9, 6, 0],
        },
        transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
      };

    // 7. gambling / ep_gambling: เด้งเขย่าแบบตู้สล็อต
    case 'gambling':
      return {
        animate: {
          y: [0, -10, 5, -7, 3, 0],
          scale: [1.03, 1.07, 0.99, 1.05, 1.03],
        },
        transition: { duration: 0.78, repeat: Infinity, ease: 'easeInOut' },
      };

    // 8. anorexia / ep_anorexia: เอียงแกว่งซ้ายขวาเหมือนตราชั่ง
    case 'anorexia':
      return {
        style: { transformOrigin: '50% 35%' },
        animate: {
          rotate: [-8, 8, -8],
          scale: 1.05,
        },
        transition: { duration: 1.75, repeat: Infinity, ease: 'easeInOut' },
      };

    // 9. การ์ดยาทั่วไป: ลอยขึ้นพร้อมพลังบำบัด
    case 'drug_aura':
      return {
        animate: {
          y: [3, -5, 3],
          scale: [1.02, 1.06, 1.02],
        },
        transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' },
      };

    // 10. pde5_inhibitor: พุ่งดีดขึ้นบนเหมือนจรวด!
    case 'pde5_rocket':
      return {
        animate: {
          y: [8, 4, -14, -4, 8],
          scale: [0.98, 1.09, 1.12, 1.04, 0.98],
        },
        transition: {
          duration: 0.92,
          times: [0, 0.2, 0.48, 0.75, 1],
          repeat: Infinity,
          ease: 'easeOut',
        },
      };

    // 11. therapy: ลอยนุ่มๆ สงบนิ่งท่ามกลางรัศมีสีทอง
    case 'therapy_halo':
      return {
        animate: {
          y: [-4, 4, -4],
          scale: [1.02, 1.06, 1.02],
        },
        transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
      };

    // 12. relapse: เด้งหมุนย้อนกลับแบบการ์ตูน
    case 'relapse_spin':
      return {
        animate: {
          rotate: [0, -13, 5, -9, 0],
          scale: [1.02, 1.1, 0.97, 1.07, 1.02],
        },
        transition: { duration: 1.05, repeat: Infinity, ease: 'easeInOut' },
      };

    // 13. misdiagnosis: พลิกสลับทิศซ้าย-ขวาแบบการ์ตูน
    case 'misdiagnosis_swap':
      return {
        animate: {
          rotateY: [0, 24, -24, 0],
          x: [-5, 5, -5, 0],
          scale: [1.02, 1.07, 1.07, 1.02],
        },
        transition: { duration: 1.15, repeat: Infinity, ease: 'easeInOut' },
      };

    default:
      return {};
  }
}

const RAIN_DROPS = [
  { left: '14%', delay: '0s', height: '18px' },
  { left: '28%', delay: '0.25s', height: '22px' },
  { left: '44%', delay: '0.12s', height: '16px' },
  { left: '58%', delay: '0.45s', height: '24px' },
  { left: '72%', delay: '0.18s', height: '20px' },
  { left: '86%', delay: '0.36s', height: '17px' },
];

/**
 * <AnimatedCardArt />
 * หุ้มภาพ .png (หรือ Fallback SVG) ของการ์ด:
 * - เมื่อ animated === false: แสดงภาพนิ่งประหยัดพลังงาน ลื่น 60fps บนโต๊ะ/ในมือ
 * - เมื่อ animated === true: ขยับภาพและซ้อนเลเยอร์เอฟเฟกต์ตามเอกลักษณ์ของแต่ละใบ
 */
export default function AnimatedCardArt({
  card,
  animated = false,
  isActive = false,
  children,
}) {
  const active = Boolean(animated || isActive);
  if (!active || !card) {
    return <div className="absolute inset-0 overflow-hidden">{children}</div>;
  }

  const profile = resolveCardAnimationProfile(card);
  const motionProps = getArtworkMotionProps(profile);

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none"
      style={{ perspective: 700 }}
    >
      {/* รัศมีสีทองหมุนวนด้านหลัง/รอบภาพสำหรับการ์ดจิตบำบัด */}
      {profile === 'therapy_halo' && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
          style={{
            background:
              'conic-gradient(from 0deg, transparent 0deg, rgba(255,183,3,0.45) 30deg, transparent 60deg, rgba(255,209,92,0.45) 120deg, transparent 150deg, rgba(255,183,3,0.45) 210deg, transparent 240deg, rgba(255,209,92,0.45) 300deg, transparent 330deg)',
          }}
          className="absolute -inset-12 z-10 mix-blend-screen pointer-events-none"
        />
      )}

      {/* ตัวภาพการ์ดที่ขยับตาม Motion Profile */}
      <motion.div className="absolute inset-0" {...motionProps}>
        {children}
      </motion.div>

      {/* ==================== Overlay Effects เฉพาะทาง ==================== */}

      {/* 1. tremors: เส้นสั่นสะเทือนคอมิกซ้าย-ขวา */}
      {profile === 'tremors' && (
        <motion.svg
          viewBox="0 0 100 140"
          animate={{ opacity: [0.35, 1, 0.4, 0.95] }}
          transition={{ duration: 0.22, repeat: Infinity }}
          className="absolute inset-0 w-full h-full z-10"
        >
          <path
            d="M8 32 Q3 50 8 68 M13 38 Q9 50 13 62 M92 32 Q97 50 92 68 M87 38 Q91 50 87 62"
            fill="none"
            stroke="#FFB703"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </motion.svg>
      )}

      {/* 2. depression: เม็ดฝนตกในกรอบการ์ด + หมอกครึ้ม */}
      {profile === 'depression' && (
        <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#1E293B]/45 via-transparent to-transparent">
          {RAIN_DROPS.map((drop) => (
            <span
              key={drop.left}
              style={{
                left: drop.left,
                height: drop.height,
                animationDelay: drop.delay,
              }}
              className="card-rain-drop absolute top-0 w-[2px] rounded-full bg-sky-200/80 shadow-[0_0_6px_#38BDF8]"
            />
          ))}
        </div>
      )}

      {/* 3. anxiety: ขอบแดงกะพริบถี่ */}
      {profile === 'anxiety' && (
        <motion.div
          animate={{ opacity: [0.15, 0.9, 0.2, 0.95, 0.15] }}
          transition={{ duration: 0.65, repeat: Infinity }}
          style={{
            boxShadow: 'inset 0 0 0 5px #FF5A5F, inset 0 0 28px rgba(255, 90, 95, 0.85)',
          }}
          className="absolute inset-0 z-10 rounded-[inherit]"
        />
      )}

      {/* 4. mania: ประกายสายฟ้าฟาดแวบวาบ */}
      {profile === 'mania' && (
        <motion.svg
          viewBox="0 0 100 140"
          animate={{ opacity: [0, 1, 0, 0.95, 0] }}
          transition={{ duration: 0.55, repeat: Infinity }}
          className="absolute inset-0 w-full h-full z-10"
        >
          <path
            d="M18 14 L10 32 L20 32 L12 50 M84 18 L75 36 L86 36 L76 56"
            fill="none"
            stroke="#FFB703"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.svg>
      )}

      {/* 5. paranoia: ลำแสงไฟฉายกวาดสอดส่องซ้าย-ขวา */}
      {profile === 'paranoia' && (
        <motion.div
          animate={{ x: ['-45%', '45%', '-45%'] }}
          transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            background:
              'radial-gradient(ellipse 46% 65% at 50% 42%, rgba(255,245,190,0.42) 0%, rgba(131,56,236,0.12) 55%, rgba(8,10,22,0.52) 100%)',
          }}
          className="absolute -inset-x-10 inset-y-0 z-10 mix-blend-hard-light"
        />
      )}

      {/* 7. gambling: ไฟแฟลชสลับสีสไตล์ตู้สล็อตคาสิโน */}
      {profile === 'gambling' && (
        <div className="absolute inset-0 z-10 rounded-[inherit] casino-flash-overlay" />
      )}

      {/* 9. การ์ดยาทั่วไป: แสงออร่าเขียวมิ้นต์พุ่งขึ้น */}
      {profile === 'drug_aura' && (
        <div className="absolute inset-0 z-10">
          <div
            style={{
              background:
                'linear-gradient(0deg, rgba(46,196,182,0.55) 0%, rgba(46,196,182,0.15) 45%, transparent 100%)',
            }}
            className="card-mint-aura absolute inset-x-0 bottom-0 h-2/3"
          />
        </div>
      )}

      {/* 10. pde5_inhibitor: เส้นความเร็ว + ไอพ่นจรวดพุ่งขึ้นบน! */}
      {profile === 'pde5_rocket' && (
        <motion.div
          animate={{ opacity: [0.45, 1, 0.45], y: [6, -6, 6] }}
          transition={{ duration: 0.45, repeat: Infinity }}
          style={{
            background:
              'linear-gradient(0deg, rgba(255,183,3,0.75) 0%, rgba(46,196,182,0.45) 35%, transparent 75%)',
          }}
          className="absolute inset-x-0 bottom-0 h-1/2 z-10 mix-blend-screen"
        />
      )}

      {/* 12 & 13. relapse / misdiagnosis: ประกายแฟลชสีม่วงนีออน */}
      {(profile === 'relapse_spin' || profile === 'misdiagnosis_swap') && (
        <motion.div
          animate={{ opacity: [0.2, 0.75, 0.2] }}
          transition={{ duration: 0.8, repeat: Infinity }}
          style={{
            boxShadow: 'inset 0 0 0 4px #A66BFF, inset 0 0 24px rgba(131, 56, 236, 0.7)',
          }}
          className="absolute inset-0 z-10 rounded-[inherit]"
        />
      )}
    </div>
  );
}
