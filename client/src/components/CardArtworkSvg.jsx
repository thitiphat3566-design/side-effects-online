/**
 * Playful Cel-Shaded Cartoon SVG Illustrations (Bold Ink Outlines & Flat Pop Colors)
 * ใช้เป็นภาพ Fallback อัตโนมัติเมื่อยังไม่มีไฟล์ .png ใน /client/public/cards/
 */

const INK = '#0B0D1A';

function PopBackdrop({ fill = '#1E223D', accent = '#FF5A5F' }) {
  return (
    <g>
      <circle cx="50" cy="50" r="43" fill={fill} stroke={INK} strokeWidth="4" />
      <circle cx="50" cy="50" r="37" fill="none" stroke={accent} strokeWidth="2.5" opacity="0.55" />
    </g>
  );
}

function DisorderSvg({ disorderKey }) {
  switch (disorderKey) {
    // 1. ซึมเศร้า: เมฆการ์ตูนหน้าเศร้า + หยดน้ำตาสีฟ้าสด
    case 'depression':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#24294D" accent="#FF5A5F" />
          <path
            d="M27 52 C21 52 18 46 21 40 C23 35 28 34 32 35 C35 26 46 23 54 27 C61 23 71 27 73 35 C79 35 83 41 81 47 C79 51 75 52 71 52 Z"
            fill="#6C8AE4"
            stroke={INK}
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          {/* ไฮไลต์การ์ตูน */}
          <path d="M36 31 Q45 27 52 30" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          {/* หยดน้ำตาสีฟ้าสด */}
          {[35, 50, 65].map((x, idx) => (
            <path
              key={x}
              d={`M${x} ${59 + (idx % 2) * 5} C${x - 5} ${67 + (idx % 2) * 5} ${x - 4} ${73 + (idx % 2) * 5} ${x} ${73 + (idx % 2) * 5} C${x + 4} ${73 + (idx % 2) * 5} ${x + 5} ${67 + (idx % 2) * 5} ${x} ${59 + (idx % 2) * 5} Z`}
              fill="#38BDF8"
              stroke={INK}
              strokeWidth="2.8"
            />
          ))}
        </svg>
      );

    // 2. วิตกกังวล: ดวงตาการ์ตูนเบิกโต ม่านตาหมุนติ้ว + สายฟ้าตกใจ
    case 'anxiety':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#2A2344" accent="#FFB703" />
          <path d="M48 14 L44 23 L52 23 L48 30" fill="none" stroke="#FFB703" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="50" cy="54" rx="29" ry="20" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
          <circle cx="50" cy="54" r="12" fill="#FF5A5F" stroke={INK} strokeWidth="3.2" />
          <path
            d="M50 54 m-2 0 a2.5 2.5 0 1 0 5 0 a5.5 5.5 0 1 0 -11 0 a8.5 8.5 0 1 0 17 0"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    // 3. คลุ้มคลั่ง: ระเบิดพลังการ์ตูนแฉกเหลือง-แดงสุดเดือด
    case 'mania':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#311C38" accent="#FF5A5F" />
          <polygon
            points="50,13 58,28 75,20 69,36 86,42 73,53 84,69 66,68 65,85 50,74 35,85 34,68 16,69 27,53 14,42 31,36 25,20 42,28"
            fill="#FF5A5F"
            stroke={INK}
            strokeWidth="3.8"
            strokeLinejoin="round"
          />
          <path
            d="M54 28 L42 50 L54 50 L45 72 L62 47 L50 47 Z"
            fill="#FFB703"
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      );

    // 4. หวาดระแวง: แว่นขยาย/ดวงตาลึกลับในเงามืดสีม่วงป๊อป
    case 'paranoia':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#231B42" accent="#8338EC" />
          <path d="M22 44 Q50 24 78 44 Q50 64 22 44 Z" fill="#A66BFF" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <circle cx="50" cy="44" r="9" fill="#FFB703" stroke={INK} strokeWidth="3.2" />
          <circle cx="50" cy="44" r="4" fill={INK} />
          <circle cx="53" cy="41" r="1.8" fill="#FFFFFF" />
          <path d="M35 72 Q50 63 65 72" fill="none" stroke="#FF5A5F" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    // 5. นกเขาไม่ขัน: หัวใจร้าวสีชมพูปะการังพร้อมพลาสเตอร์แปะกวนๆ
    case 'impotence':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#2D1E3B" accent="#FF5A5F" />
          <path
            d="M50 77 C50 77 22 59 22 39 C22 29 30 23 39 23 C45 23 48 27 50 31 C52 27 55 23 61 23 C70 23 78 29 78 39 C78 59 50 77 50 77 Z"
            fill="#FF5A5F"
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M50 31 L45 45 L54 53 L47 65 L50 76" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="53" y="34" width="18" height="8" rx="3" transform="rotate(-25 62 38)" fill="#FFD15C" stroke={INK} strokeWidth="2.5" />
        </svg>
      );

    // 6. ตัวสั่น: มือการ์ตูนสั่นดุ๊กดิ๊ก + เส้นคลื่นสั่นสีมิ้นต์-เหลือง
    case 'tremors':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#1D2B44" accent="#2EC4B6" />
          <path d="M21 36 Q15 44 21 52 Q15 60 21 68" fill="none" stroke="#FFB703" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M79 36 Q85 44 79 52 Q85 60 79 68" fill="none" stroke="#FFB703" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="33" y="42" width="34" height="33" rx="12" fill="#FFD166" stroke={INK} strokeWidth="3.8" />
          <rect x="34" y="25" width="7.5" height="24" rx="3.7" fill="#FFD166" stroke={INK} strokeWidth="3.2" />
          <rect x="42.5" y="21" width="7.5" height="27" rx="3.7" fill="#FFD166" stroke={INK} strokeWidth="3.2" />
          <rect x="51" y="23" width="7.5" height="25" rx="3.7" fill="#FFD166" stroke={INK} strokeWidth="3.2" />
          <rect x="59.5" y="29" width="7.5" height="21" rx="3.7" fill="#FFD166" stroke={INK} strokeWidth="3.2" />
        </svg>
      );

    // 7. ติดพนัน: ลูกเต๋าการ์ตูนสีสด 2 ลูกเด้งชนกัน
    case 'gambling':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#2B2142" accent="#FFB703" />
          <rect x="20" y="23" width="33" height="33" rx="8" transform="rotate(-12 36 39)" fill="#FFFFFF" stroke={INK} strokeWidth="3.8" />
          <circle cx="30" cy="33" r="3" fill="#FF5A5F" />
          <circle cx="37" cy="40" r="3" fill={INK} />
          <circle cx="44" cy="47" r="3" fill="#FF5A5F" />

          <rect x="45" y="43" width="35" height="35" rx="8" transform="rotate(12 62 60)" fill="#FFB703" stroke={INK} strokeWidth="3.8" />
          <circle cx="55" cy="52" r="3" fill={INK} />
          <circle cx="70" cy="54" r="3" fill={INK} />
          <circle cx="62" cy="60" r="3.4" fill="#FF5A5F" />
          <circle cx="54" cy="67" r="3" fill={INK} />
          <circle cx="69" cy="69" r="3" fill={INK} />
        </svg>
      );

    // 8. คลั่งผอม: จานกับส้อมการ์ตูนคาดเครื่องหมายห้ามสีแดงสด
    case 'anorexia':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#25294A" accent="#FF5A5F" />
          <circle cx="50" cy="50" r="24" fill="#E2E8F0" stroke={INK} strokeWidth="3.8" />
          <circle cx="50" cy="50" r="15" fill="#CBD5E1" stroke={INK} strokeWidth="2.4" />
          <line x1="30" y1="30" x2="70" y2="70" stroke="#FF5A5F" strokeWidth="6.5" strokeLinecap="round" />
        </svg>
      );

    default:
      return null;
  }
}

function DrugSvg({ drugKey }) {
  switch (drugKey) {
    case 'antidepressant':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#173342" accent="#2EC4B6" />
          <rect x="41" y="16" width="18" height="10" rx="3" fill="#FFB703" stroke={INK} strokeWidth="3.4" />
          <rect x="31" y="26" width="38" height="55" rx="10" fill="#2EC4B6" stroke={INK} strokeWidth="3.8" />
          <rect x="35" y="43" width="30" height="24" rx="5" fill="#FFFFFF" stroke={INK} strokeWidth="2.8" />
          <circle cx="50" cy="55" r="6" fill="#FFB703" stroke={INK} strokeWidth="2.4" />
        </svg>
      );

    case 'anxiolytic':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#173342" accent="#2EC4B6" />
          <g transform="rotate(-32 50 50)">
            <rect x="35" y="20" width="30" height="60" rx="15" fill="#FFFFFF" stroke={INK} strokeWidth="4" />
            <path d="M35 50 L65 50 L65 65 A15 15 0 0 1 35 65 Z" fill="#2EC4B6" stroke={INK} strokeWidth="3.5" />
            <line x1="42" y1="29" x2="42" y2="43" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'mood_stabilizer':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#173342" accent="#2EC4B6" />
          <circle cx="50" cy="50" r="25" fill="#2EC4B6" stroke={INK} strokeWidth="4" />
          <path d="M25 50 A25 25 0 0 1 75 50 Z" fill="#FFB703" stroke={INK} strokeWidth="3.5" />
          <circle cx="42" cy="40" r="3" fill={INK} />
          <circle cx="58" cy="40" r="3" fill={INK} />
          <path d="M41 60 Q50 67 59 60" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'antipsychotic':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#173342" accent="#2EC4B6" />
          <path d="M44 16 L56 16 L58 28 L42 28 Z" fill="#FF5A5F" stroke={INK} strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="38,28 62,28 72,42 72,76 62,84 38,84 28,76 28,42" fill="#38BDF8" stroke={INK} strokeWidth="3.8" strokeLinejoin="round" />
          <rect x="37" y="47" width="26" height="20" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth="2.8" />
          <path d="M50 51 L50 63 M44 57 L56 57" stroke="#2EC4B6" strokeWidth="3.6" strokeLinecap="round" />
        </svg>
      );

    case 'pde5_inhibitor':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#173342" accent="#2EC4B6" />
          <polygon points="50,18 76,46 50,82 24,46" fill="#38BDF8" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
          <polygon points="50,26 67,46 50,72" fill="#2EC4B6" />
          <path d="M41 44 L48 33" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );

    case 'beta_blocker':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#173342" accent="#2EC4B6" />
          <path
            d="M50 18 L74 28 L74 52 C74 68 62 79 50 84 C38 79 26 68 26 52 L26 28 Z"
            fill="#2EC4B6"
            stroke={INK}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M34 52 L43 52 L47 41 L53 62 L57 52 L66 52"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'opioid_antagonist':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full">
          <PopBackdrop fill="#173342" accent="#2EC4B6" />
          <path d="M39 45 L39 34 A11 11 0 0 1 61 34 L61 45" fill="none" stroke="#FFB703" strokeWidth="5" strokeLinecap="round" />
          <rect x="30" y="44" width="40" height="34" rx="9" fill="#2EC4B6" stroke={INK} strokeWidth="3.8" />
          <circle cx="50" cy="58" r="4.5" fill={INK} />
          <path d="M50 61 L50 69" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    default:
      return null;
  }
}

export default function CardArtworkSvg({ card }) {
  if (!card) return null;

  if (card.type === 'DISORDER') {
    return <DisorderSvg disorderKey={card.disorderKey} />;
  }

  if (card.type === 'DRUG') {
    return <DrugSvg drugKey={card.drugKey} />;
  }

  // จิตบำบัด (THERAPY): หัวใจสีทองติดปีกดาวสดใส
  if (card.type === 'THERAPY') {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <PopBackdrop fill="#332915" accent="#FFB703" />
        <path
          d="M50 76 C50 76 23 58 23 39 C23 29 31 23 39 23 C45 23 48 27 50 31 C52 27 55 23 61 23 C69 23 77 29 77 39 C77 58 50 76 50 76 Z"
          fill="#FFB703"
          stroke={INK}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M50 39 L50 57 M41 48 L59 48" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
      </svg>
    );
  }

  // อาการกำเริบ (EPISODE): กะโหลกการ์ตูนสุดกวน + สายฟ้าสีเหลืองนีออน
  if (card.type === 'EPISODE') {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <PopBackdrop fill="#281847" accent="#8338EC" />
        <path
          d="M28 50 C28 31 37 22 50 22 C63 22 72 31 72 50 C72 58 67 63 63 66 L63 76 L37 76 L37 66 C33 63 28 58 28 50 Z"
          fill="#F8FAFC"
          stroke={INK}
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <circle cx="41" cy="48" r="6" fill="#8338EC" stroke={INK} strokeWidth="2.8" />
        <circle cx="59" cy="48" r="6" fill="#8338EC" stroke={INK} strokeWidth="2.8" />
        <path d="M55 13 L45 34 L56 34 L46 55" fill="none" stroke="#FFB703" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // อาการทรุด (RELAPSE): แคปซูลยาหักครึ่งพร้อมลูกศรย้อนกลับสีม่วงป๊อป
  if (card.type === 'RELAPSE') {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <PopBackdrop fill="#281847" accent="#8338EC" />
        <path d="M74 44 A25 25 0 1 0 67 70" fill="none" stroke="#FFB703" strokeWidth="4" strokeLinecap="round" />
        <polygon points="78,47 68,46 74,36" fill="#FFB703" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <rect x="27" y="45" width="21" height="16" rx="8" transform="rotate(-24 37 53)" fill="#FF5A5F" stroke={INK} strokeWidth="3.4" />
        <rect x="52" y="37" width="21" height="16" rx="8" transform="rotate(22 62 45)" fill="#2EC4B6" stroke={INK} strokeWidth="3.4" />
      </svg>
    );
  }

  // วินิจฉัยผิดพลาด (MISDIAGNOSIS): การ์ด 2 ใบสลับลูกศรไขว้สไตล์คอมิก
  if (card.type === 'MISDIAGNOSIS') {
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full">
        <PopBackdrop fill="#281847" accent="#8338EC" />
        <rect x="21" y="26" width="27" height="37" rx="6" transform="rotate(-10 34 44)" fill="#FF5A5F" stroke={INK} strokeWidth="3.6" />
        <rect x="52" y="35" width="27" height="37" rx="6" transform="rotate(10 65 53)" fill="#2EC4B6" stroke={INK} strokeWidth="3.6" />
        <path d="M34 74 Q50 84 66 74" fill="none" stroke="#FFB703" strokeWidth="4" strokeLinecap="round" />
        <path d="M66 24 Q50 14 34 24" fill="none" stroke="#FFB703" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  return null;
}

/**
 * ลวดลายหลังการ์ดสไตล์ Indie Board Game (Dark Pop Capsule Emblem)
 */
export function VintageCardBackSvg() {
  return (
    <svg viewBox="0 0 120 168" className="w-full h-full">
      <rect
        x="4"
        y="4"
        width="112"
        height="160"
        rx="14"
        fill="#1E223D"
        stroke="#0B0D1A"
        strokeWidth="5"
      />
      <rect
        x="11"
        y="11"
        width="98"
        height="146"
        rx="10"
        fill="#262C52"
        stroke="#8338EC"
        strokeWidth="3"
      />
      {/* จุด Polka dots มุมการ์ด */}
      <circle cx="23" cy="23" r="4" fill="#FFB703" />
      <circle cx="97" cy="23" r="4" fill="#2EC4B6" />
      <circle cx="23" cy="145" r="4" fill="#2EC4B6" />
      <circle cx="97" cy="145" r="4" fill="#FF5A5F" />

      {/* แคปซูลยาสองสีตรงกลางหลังไพ่ */}
      <circle cx="60" cy="84" r="31" fill="#131629" stroke="#0B0D1A" strokeWidth="4.5" />
      <g transform="rotate(-35 60 84)">
        <rect x="47" y="56" width="26" height="56" rx="13" fill="#FF5A5F" stroke="#0B0D1A" strokeWidth="4" />
        <path d="M47 84 L73 84 L73 99 A13 13 0 0 1 47 99 Z" fill="#2EC4B6" stroke="#0B0D1A" strokeWidth="4" />
        <line x1="53" y1="64" x2="53" y2="77" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}
