/**
 * Side Effects (อาการข้างเคียง) - ข้อมูลการ์ดทั้งหมด 88 ใบ
 * โครงสร้างการ์ดทุกใบประกอบด้วย: id, type, name, nameEn, description, icon, color
 * พร้อมฟิลด์เฉพาะของแต่ละประเภท (disorderKey, treats, sideEffects, targetDisorder, effectKey ฯลฯ)
 */

export const CARD_TYPES = {
  DISORDER: 'DISORDER',
  DRUG: 'DRUG',
  THERAPY: 'THERAPY',
  EPISODE: 'EPISODE',
  RELAPSE: 'RELAPSE',
  MISDIAGNOSIS: 'MISDIAGNOSIS',
};

export const DISORDERS_META = {
  depression: {
    key: 'depression',
    name: 'ซึมเศร้า',
    nameEn: 'Depression',
    description: 'ภาวะซึมเศร้าหดหู่เรื้อรัง รักษาได้ด้วยยาต้านซึมเศร้า (Antidepressant) หรือจิตบำบัด',
    icon: 'CloudRain',
    color: '#4A6FA5',
    canTherapy: true,
    hasDrug: true,
  },
  anxiety: {
    key: 'anxiety',
    name: 'วิตกกังวล',
    nameEn: 'Anxiety',
    description: 'ภาวะตื่นตระหนกและวิตกกังวลเกินควบคุม รักษาได้ด้วยยาคลายกังวล (Anxiolytic) หรือจิตบำบัด',
    icon: 'AlertTriangle',
    color: '#C28B37',
    canTherapy: true,
    hasDrug: true,
  },
  mania: {
    key: 'mania',
    name: 'คลุ้มคลั่ง',
    nameEn: 'Mania',
    description: 'ภาวะอารมณ์พลุ่งพล่านคลุ้มคลั่ง รักษาได้ด้วยยาปรับอารมณ์ (Mood Stabilizer) หรือจิตบำบัด',
    icon: 'Zap',
    color: '#B83A3A',
    canTherapy: true,
    hasDrug: true,
  },
  paranoia: {
    key: 'paranoia',
    name: 'หวาดระแวง',
    nameEn: 'Paranoia',
    description: 'ภาวะหวาดระแวงคิดว่ามีคนคอยปองร้าย รักษาได้ด้วยยาต้านโรคจิต (Antipsychotic) หรือจิตบำบัด',
    icon: 'Eye',
    color: '#7C5295',
    canTherapy: true,
    hasDrug: true,
  },
  impotence: {
    key: 'impotence',
    name: 'นกเขาไม่ขัน',
    nameEn: 'Impotence',
    description: 'ภาวะเสื่อมสมรรถภาพทางเพศ รักษาได้ด้วยยากระตุ้นสมรรถภาพ (PDE5 Inhibitor) หรือจิตบำบัด',
    icon: 'HeartOff',
    color: '#A65D7A',
    canTherapy: true,
    hasDrug: true,
  },
  tremors: {
    key: 'tremors',
    name: 'ตัวสั่น',
    nameEn: 'Tremors',
    description: 'อาการกล้ามเนื้อสั่นกระตุกทางกายภาพ รักษาได้ด้วยยา Beta-Blocker เท่านั้น (ห้ามใช้บำบัด)',
    icon: 'Activity',
    color: '#3B8C75',
    canTherapy: false,
    hasDrug: true,
  },
  gambling: {
    key: 'gambling',
    name: 'ติดพนัน',
    nameEn: 'Gambling',
    description: 'ภาวะเสพติดการพนันอย่างรุนแรง รักษาได้ด้วยยาต้านโอปิออยด์ (Opioid Antagonist) หรือจิตบำบัด',
    icon: 'Dices',
    color: '#B5653B',
    canTherapy: true,
    hasDrug: true,
  },
  anorexia: {
    key: 'anorexia',
    name: 'คลั่งผอม',
    nameEn: 'Anorexia',
    description: 'ภาวะคลั่งผอมและปฏิเสธอาหาร ไม่มียารักษาโดยตรง (ต้องรักษาด้วยจิตบำบัดเท่านั้น)',
    icon: 'Scale',
    color: '#7A8B69',
    canTherapy: true,
    hasDrug: false,
  },
};

const DRUG_TEMPLATES = [
  {
    key: 'antidepressant',
    name: 'ยาต้านซึมเศร้า',
    nameEn: 'Antidepressant',
    treats: 'depression',
    sideEffects: ['impotence', 'mania', 'anorexia'],
    icon: 'Pill',
  },
  {
    key: 'anxiolytic',
    name: 'ยาคลายกังวล',
    nameEn: 'Anxiolytic',
    treats: 'anxiety',
    sideEffects: ['depression', 'tremors', 'gambling'],
    icon: 'Pill',
  },
  {
    key: 'mood_stabilizer',
    name: 'ยาปรับอารมณ์',
    nameEn: 'Mood Stabilizer',
    treats: 'mania',
    sideEffects: ['tremors', 'depression', 'impotence'],
    icon: 'Pill',
  },
  {
    key: 'antipsychotic',
    name: 'ยาต้านโรคจิต',
    nameEn: 'Antipsychotic',
    treats: 'paranoia',
    sideEffects: ['tremors', 'anorexia', 'gambling'],
    icon: 'Pill',
  },
  {
    key: 'pde5_inhibitor',
    name: 'ยากระตุ้นสมรรถภาพ',
    nameEn: 'PDE5 Inhibitor',
    treats: 'impotence',
    sideEffects: ['mania', 'paranoia', 'anxiety'],
    icon: 'Pill',
  },
  {
    key: 'beta_blocker',
    name: 'ยาระงับอาการสั่น',
    nameEn: 'Beta-Blocker',
    treats: 'tremors',
    sideEffects: ['depression', 'impotence', 'paranoia'],
    icon: 'Pill',
  },
  {
    key: 'opioid_antagonist',
    name: 'ยาต้านฤทธิ์เสพติด',
    nameEn: 'Opioid Antagonist',
    treats: 'gambling',
    sideEffects: ['anxiety', 'mania', 'paranoia'],
    icon: 'Pill',
  },
];

const EPISODE_TEMPLATES = [
  {
    targetDisorder: 'depression',
    effectKey: 'skip_turn',
    name: 'อาการกำเริบ: ซึมเศร้า',
    nameEn: 'Episode: Depression',
    description: 'ใช้ใส่ผู้เล่นที่มีโรคซึมเศร้า (ยังไม่รักษา): ผู้เล่นคนนั้นต้องข้ามเทิร์นหน้า',
  },
  {
    targetDisorder: 'gambling',
    effectKey: 'discard_2_random',
    name: 'อาการกำเริบ: ติดพนัน',
    nameEn: 'Episode: Gambling',
    description: 'ใช้ใส่ผู้เล่นที่มีโรคติดพนัน (ยังไม่รักษา): ผู้เล่นคนนั้นต้องทิ้งไพ่ในมือแบบสุ่ม 2 ใบ',
  },
  {
    targetDisorder: 'anxiety',
    effectKey: 'discard_all_drugs',
    name: 'อาการกำเริบ: วิตกกังวล',
    nameEn: 'Episode: Anxiety',
    description: 'ใช้ใส่ผู้เล่นที่มีโรควิตกกังวล (ยังไม่รักษา): ผู้เล่นคนนั้นต้องทิ้งการ์ดยาในมือทั้งหมด',
  },
  {
    targetDisorder: 'paranoia',
    effectKey: 'steal_1_random',
    name: 'อาการกำเริบ: หวาดระแวง',
    nameEn: 'Episode: Paranoia',
    description: 'ใช้ใส่ผู้เล่นที่มีโรคหวาดระแวง (ยังไม่รักษา): ผู้เล่นที่ฟาดการ์ดใบนี้ขโมยไพ่แบบสุ่ม 1 ใบ',
  },
  {
    targetDisorder: 'mania',
    effectKey: 'swap_hands',
    name: 'อาการกำเริบ: คลุ้มคลั่ง',
    nameEn: 'Episode: Mania',
    description: 'ใช้ใส่ผู้เล่นที่มีโรคคลุ้มคลั่ง (ยังไม่รักษา): สลับไพ่ทั้งมือกับผู้เล่นที่ฟาดการ์ดใบนี้',
  },
  {
    targetDisorder: 'tremors',
    effectKey: 'drop_1_and_no_drug',
    name: 'อาการกำเริบ: ตัวสั่น',
    nameEn: 'Episode: Tremors',
    description: 'ใช้ใส่ผู้เล่นที่มีโรคตัวสั่น (ยังไม่รักษา): ทิ้งไพ่สุ่ม 1 ใบ และตาหน้าห้ามกินยา',
  },
  {
    targetDisorder: 'anorexia',
    effectKey: 'no_draw_next',
    name: 'อาการกำเริบ: คลั่งผอม',
    nameEn: 'Episode: Anorexia',
    description: 'ใช้ใส่ผู้เล่นที่มีโรคคลั่งผอม (ยังไม่รักษา): ตาหน้าผู้เล่นคนนั้นห้ามจั่วไพ่',
  },
  {
    targetDisorder: 'impotence',
    effectKey: 'no_drug_next',
    name: 'อาการกำเริบ: นกเขาไม่ขัน',
    nameEn: 'Episode: Impotence',
    description: 'ใช้ใส่ผู้เล่นที่มีโรคนกเขาไม่ขัน (ยังไม่รักษา): ตาหน้าผู้เล่นคนนั้นห้ามกินยา',
  },
];

function buildCardsData() {
  const cards = [];

  // 1. DISORDER (32 ใบ = 8 โรค โรคละ 4 ใบ)
  for (const disorder of Object.values(DISORDERS_META)) {
    for (let copy = 1; copy <= 4; copy += 1) {
      cards.push({
        id: `disorder_${disorder.key}_${copy}`,
        type: CARD_TYPES.DISORDER,
        disorderKey: disorder.key,
        name: disorder.name,
        nameEn: disorder.nameEn,
        description: disorder.description,
        icon: disorder.icon,
        color: disorder.color,
        canTherapy: disorder.canTherapy,
        hasDrug: disorder.hasDrug,
      });
    }
  }

  // 2. DRUG (28 ใบ = 7 ยา ชนิดละ 4 ใบ)
  for (const drug of DRUG_TEMPLATES) {
    const treatedDisorder = DISORDERS_META[drug.treats];
    const sideEffectNames = drug.sideEffects
      .map((disorderKey) => DISORDERS_META[disorderKey].name)
      .join(', ');

    for (let copy = 1; copy <= 4; copy += 1) {
      cards.push({
        id: `drug_${drug.key}_${copy}`,
        type: CARD_TYPES.DRUG,
        drugKey: drug.key,
        name: drug.name,
        nameEn: drug.nameEn,
        description: `รักษาโรค${treatedDisorder.name} | อาการข้างเคียง: ${sideEffectNames}`,
        icon: drug.icon,
        color: treatedDisorder.color,
        treats: drug.treats,
        sideEffects: [...drug.sideEffects],
      });
    }
  }

  // 3. THERAPY (8 ใบ)
  for (let copy = 1; copy <= 8; copy += 1) {
    cards.push({
      id: `therapy_${copy}`,
      type: CARD_TYPES.THERAPY,
      name: 'จิตบำบัด',
      nameEn: 'Therapy',
      description: 'รักษาโรคหายขาดทันทีโดยไม่มีผลข้างเคียง (ยกเว้นโรคตัวสั่น ห้ามใช้บำบัด)',
      icon: 'HeartHandshake',
      color: '#3EB489',
      excludedDisorders: ['tremors'],
    });
  }

  // 4. EPISODE (8 ใบ โรคละ 1 ใบ)
  for (const episode of EPISODE_TEMPLATES) {
    cards.push({
      id: `episode_${episode.targetDisorder}`,
      type: CARD_TYPES.EPISODE,
      name: episode.name,
      nameEn: episode.nameEn,
      description: episode.description,
      icon: 'Skull',
      color: '#9E2A2B',
      targetDisorder: episode.targetDisorder,
      effectKey: episode.effectKey,
    });
  }

  // 5. RELAPSE (6 ใบ)
  for (let copy = 1; copy <= 6; copy += 1) {
    cards.push({
      id: `relapse_${copy}`,
      type: CARD_TYPES.RELAPSE,
      name: 'อาการทรุด',
      nameEn: 'Relapse',
      description: 'ดึงการ์ดยาที่เพื่อนแปะรักษาไว้ออก 1 ใบ ให้โรคกลับมาป่วยใหม่ (ใช้กับจิตบำบัดไม่ได้)',
      icon: 'RotateCcw',
      color: '#A62630',
    });
  }

  // 6. MISDIAGNOSIS (6 ใบ)
  for (let copy = 1; copy <= 6; copy += 1) {
    cards.push({
      id: `misdiagnosis_${copy}`,
      type: CARD_TYPES.MISDIAGNOSIS,
      name: 'วินิจฉัยผิดพลาด',
      nameEn: 'Misdiagnosis',
      description: 'สลับโรคที่ยังไม่ได้รักษา 1 ใบของเรากับเพื่อน (ห้ามสลับจนมีโรคซ้ำเดิม)',
      icon: 'Shuffle',
      color: '#6C5B7B',
    });
  }

  return cards;
}

export const CARDS_DATA = buildCardsData();

export function createShuffledDeck(sourceCards = CARDS_DATA) {
  const deck = sourceCards.map((card) => ({ ...card }));
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function getDeckSummary() {
  const counts = CARDS_DATA.reduce((acc, card) => {
    acc[card.type] = (acc[card.type] || 0) + 1;
    return acc;
  }, {});
  return {
    total: CARDS_DATA.length,
    counts,
  };
}

export default CARDS_DATA;
