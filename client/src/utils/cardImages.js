/**
 * ระบบ Mapping ไฟล์ภาพอาร์ตเวิร์กการ์ดจากโฟลเดอร์ /client/public/cards/
 * พร้อม Cache จำสถานะไฟล์ที่มีอยู่จริง / ไฟล์ที่ยังไม่มี เพื่อสลับใช้ Custom SVG Fallback ทันทีโดยไม่กระตุก
 */

export const CARD_BACK_IMAGE = '/cards/card_back.png';

export const DISORDER_IMAGE_MAP = {
  depression: '/cards/depression.png',
  anxiety: '/cards/anxiety.png',
  mania: '/cards/mania.png',
  paranoia: '/cards/paranoia.png',
  impotence: '/cards/impotence.png',
  tremors: '/cards/tremors.png',
  gambling: '/cards/gambling.png',
  anorexia: '/cards/anorexia.png',
};

export const DRUG_IMAGE_MAP = {
  antidepressant: '/cards/antidepressant.png',
  anxiolytic: '/cards/anxiolytic.png',
  mood_stabilizer: '/cards/mood_stabilizer.png',
  antipsychotic: '/cards/antipsychotic.png',
  pde5_inhibitor: '/cards/pde5_inhibitor.png',
  beta_blocker: '/cards/beta_blocker.png',
  opioid_antagonist: '/cards/opioid_antagonist.png',
};

export const SPECIAL_CARD_IMAGE_MAP = {
  THERAPY: '/cards/therapy.png',
  RELAPSE: '/cards/relapse.png',
  MISDIAGNOSIS: '/cards/misdiagnosis.png',
};

export const EPISODE_IMAGE_MAP = {
  depression: '/cards/ep_depression.png',
  anxiety: '/cards/ep_anxiety.png',
  mania: '/cards/ep_mania.png',
  paranoia: '/cards/ep_paranoia.png',
  impotence: '/cards/ep_impotence.png',
  tremors: '/cards/ep_tremors.png',
  gambling: '/cards/ep_gambling.png',
  anorexia: '/cards/ep_anorexia.png',
};

const DRUG_NAME_EN_TO_KEY = {
  antidepressant: 'antidepressant',
  anxiolytic: 'anxiolytic',
  'mood stabilizer': 'mood_stabilizer',
  antipsychotic: 'antipsychotic',
  'pde5 inhibitor': 'pde5_inhibitor',
  'beta-blocker': 'beta_blocker',
  'opioid antagonist': 'opioid_antagonist',
};

/**
 * คืนค่า URL รูปภาพใน /cards/*.png ที่ตรงกับข้อมูลการ์ดแต่ละใบ
 */
export function getCardImageSrc(card) {
  if (!card) return null;

  switch (card.type) {
    case 'DISORDER':
      return DISORDER_IMAGE_MAP[card.disorderKey] || null;

    case 'DRUG': {
      if (card.drugKey && DRUG_IMAGE_MAP[card.drugKey]) {
        return DRUG_IMAGE_MAP[card.drugKey];
      }
      const normalizedEn = String(card.nameEn || '')
        .trim()
        .toLowerCase();
      const fallbackKey = DRUG_NAME_EN_TO_KEY[normalizedEn];
      return fallbackKey ? DRUG_IMAGE_MAP[fallbackKey] : null;
    }

    case 'THERAPY':
    case 'RELAPSE':
    case 'MISDIAGNOSIS':
      return SPECIAL_CARD_IMAGE_MAP[card.type] || null;

    case 'EPISODE':
      return EPISODE_IMAGE_MAP[card.targetDisorder] || null;

    default:
      return null;
  }
}

// In-memory cache สำหรับจำรูปที่โหลดสำเร็จแล้ว และรูปที่ยังไม่มีไฟล์ (404) เพื่อป้องกันการโหลดซ้ำ
export const loadedImageCache = new Set();
export const failedImageCache = new Set();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    loadedImageCache.clear();
    failedImageCache.clear();
  });
}

let cardBackPreloadStarted = false;

/**
 * Preload รูปหลังไพ่ (/cards/card_back.png) ล่วงหน้าเพื่อให้กองจั่วแสดงผลลื่นไหลบนมือถือ
 */
export function preloadCardBackImage() {
  if (cardBackPreloadStarted || typeof window === 'undefined') return;
  cardBackPreloadStarted = true;

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    loadedImageCache.add(CARD_BACK_IMAGE);
    failedImageCache.delete(CARD_BACK_IMAGE);
  };
  img.onerror = () => {
    failedImageCache.add(CARD_BACK_IMAGE);
  };
  img.src = CARD_BACK_IMAGE;
}
