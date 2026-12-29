export const DISORDER_NAMES_TH = {
  depression: 'ซึมเศร้า',
  anxiety: 'วิตกกังวล',
  mania: 'คลุ้มคลั่ง',
  paranoia: 'หวาดระแวง',
  impotence: 'นกเขาไม่ขัน',
  tremors: 'ตัวสั่น',
  gambling: 'ติดพนัน',
  anorexia: 'คลั่งผอม',
};

export const STATUS_EFFECT_META = {
  skip_turn: {
    key: 'skip_turn',
    shortLabel: 'ข้ามเทิร์น',
    fullLabel: 'ติดสถานะซึมเศร้า: ต้องข้ามเทิร์นถัดไป',
    colorClass: 'bg-[#8338EC] border-[#0B0D1A] text-white font-bold',
  },
  no_draw_next: {
    key: 'no_draw_next',
    shortLabel: 'ห้ามจั่ว',
    fullLabel: 'ติดสถานะคลั่งผอม: ห้ามจั่วไพ่ในเทิร์นนี้',
    colorClass: 'bg-[#FFB703] border-[#0B0D1A] text-[#0B0D1A] font-bold',
  },
  no_drug_next: {
    key: 'no_drug_next',
    shortLabel: 'ห้ามกินยา',
    fullLabel: 'ติดสถานะห้ามใช้การ์ดยาในเทิร์นนี้',
    colorClass: 'bg-[#FF5A5F] border-[#0B0D1A] text-white font-bold',
  },
  reduce_action_next: {
    key: 'reduce_action_next',
    shortLabel: 'เหลือ 1 ACT',
    fullLabel: '⚠️ หมดแรง! ตาหน้าเหลือ 1 Action',
    colorClass: 'bg-[#F97316] border-[#0B0D1A] text-white font-bold',
  },
};

/**
 * ธีมสีการ์ดสไตล์ Playful Modern Indie Board Game (Dark Pop / Cel-Shaded)
 * - โรค = แดงปะการัง (#FF5A5F)
 * - ยา = เขียวมิ้นต์ (#2EC4B6)
 * - บำบัด = เหลืองทองสดใส (#FFB703)
 * - อาการกำเริบ/ตัวป่วน = ม่วงสด (#8338EC)
 */
export const CARD_THEME_BY_TYPE = {
  DISORDER: {
    badge: 'โรค',
    badgeEn: 'DISORDER',
    headerBg: '#FF5A5F',
    headerText: '#FFFFFF',
    bgGradient: 'linear-gradient(180deg, #2D1F3D 0%, #201730 100%)',
    outerBorder: '#FF5A5F',
    accentColor: '#FF5A5F',
    artBg: '#3A233A',
    glowClass: '',
  },
  DRUG: {
    badge: 'ยารักษา',
    badgeEn: 'DRUG',
    headerBg: '#2EC4B6',
    headerText: '#0B0D1A',
    bgGradient: 'linear-gradient(180deg, #1A3644 0%, #152636 100%)',
    outerBorder: '#2EC4B6',
    accentColor: '#2EC4B6',
    artBg: '#1D424F',
    glowClass: 'playable-glow-mint',
  },
  THERAPY: {
    badge: 'จิตบำบัด',
    badgeEn: 'THERAPY',
    headerBg: '#FFB703',
    headerText: '#0B0D1A',
    bgGradient: 'linear-gradient(180deg, #3A301D 0%, #262016 100%)',
    outerBorder: '#FFB703',
    accentColor: '#FFB703',
    artBg: '#4A3C1E',
    glowClass: 'playable-glow-gold',
  },
  EPISODE: {
    badge: 'กำเริบ!',
    badgeEn: 'EPISODE',
    headerBg: '#8338EC',
    headerText: '#FFFFFF',
    bgGradient: 'linear-gradient(180deg, #2D1E52 0%, #1E1538 100%)',
    outerBorder: '#8338EC',
    accentColor: '#A66BFF',
    artBg: '#392466',
    glowClass: 'playable-glow-violet',
  },
  RELAPSE: {
    badge: 'อาการทรุด',
    badgeEn: 'RELAPSE',
    headerBg: '#8338EC',
    headerText: '#FFFFFF',
    bgGradient: 'linear-gradient(180deg, #2D1E52 0%, #1E1538 100%)',
    outerBorder: '#8338EC',
    accentColor: '#A66BFF',
    artBg: '#392466',
    glowClass: 'playable-glow-violet',
  },
  MISDIAGNOSIS: {
    badge: 'สลับโรค',
    badgeEn: 'SWAP',
    headerBg: '#8338EC',
    headerText: '#FFFFFF',
    bgGradient: 'linear-gradient(180deg, #2D1E52 0%, #1E1538 100%)',
    outerBorder: '#8338EC',
    accentColor: '#A66BFF',
    artBg: '#392466',
    glowClass: 'playable-glow-violet',
  },
};

/**
 * ตรวจสอบว่าคู่โรคของเรา (myDisorder) และโรคของเพื่อน (theirDisorder) สลับกันได้หรือไม่
 */
export function canSwapDisorderPair(me, myDisorder, opponent, theirDisorder) {
  if (!me || !opponent || !myDisorder || !theirDisorder) {
    return { valid: false, reason: 'ข้อมูลเป้าหมายไม่ครบ' };
  }
  if (myDisorder.treatedBy !== null) {
    return { valid: false, reason: 'โรคของคุณใบนี้แปะยาไว้แล้ว' };
  }
  if (theirDisorder.treatedBy !== null) {
    return { valid: false, reason: 'โรคของเพื่อนใบนี้แปะยาไว้แล้ว' };
  }
  if (myDisorder.disorderKey === theirDisorder.disorderKey) {
    return { valid: false, reason: 'เป็นโรคชนิดเดียวกัน สลับไม่ได้' };
  }

  const myOtherKeys = new Set(
    (me.disorders || [])
      .filter((d) => d.instanceId !== myDisorder.instanceId)
      .map((d) => d.disorderKey)
  );
  if (myOtherKeys.has(theirDisorder.disorderKey)) {
    return {
      valid: false,
      reason: `คุณมีโรค${theirDisorder.name}อยู่บนหน้าตักแล้ว`,
    };
  }

  const theirOtherKeys = new Set(
    (opponent.disorders || [])
      .filter((d) => d.instanceId !== theirDisorder.instanceId)
      .map((d) => d.disorderKey)
  );
  if (theirOtherKeys.has(myDisorder.disorderKey)) {
    return {
      valid: false,
      reason: `${opponent.name} มีโรค${myDisorder.name}อยู่แล้ว`,
    };
  }

  return { valid: true, reason: '' };
}

/**
 * ประเมินการ์ดในมือว่าสามารถกดเล่นเป็น Action หลักในเทิร์นนี้ได้หรือไม่
 */
export function evaluateCardPlayability(card, game, myPlayerId) {
  if (!card || !game) {
    return { playable: false, reason: 'กำลังโหลดข้อมูลเกม' };
  }

  const players = game.players || [];
  const me = players.find((p) => p.playerId === myPlayerId);
  const opponents = players.filter((p) => p.playerId !== myPlayerId);
  const isMyTurn = game.currentTurnPlayerId === myPlayerId;

  if (card.type === 'DISORDER') {
    return {
      playable: false,
      reason: 'การ์ดโรคใช้สำหรับยัดเป็นผลข้างเคียงตอนเพื่อนกินยา (หรือกดทิ้งแล้วจั่วใหม่ในเทิร์นของคุณ)',
    };
  }

  if (game.phase !== 'ACTION_PHASE') {
    return { playable: false, reason: 'ขณะนี้ไม่ได้อยู่ในช่วงทำแอ็กชันปกติ' };
  }

  if (!isMyTurn) {
    return { playable: false, reason: 'รอให้ถึงเทิร์นของคุณก่อน' };
  }

  if (game.actionsLeft <= 0) {
    return { playable: false, reason: 'คุณใช้แอ็กชันครบ 2 ครั้งแล้วในเทิร์นนี้' };
  }

  switch (card.type) {
    case 'DRUG': {
      if (me?.statusEffects?.includes('no_drug_next')) {
        return { playable: false, reason: 'เทิร์นนี้คุณติดสถานะห้ามกินยา!' };
      }
      const matchingDisorders = (me?.disorders || []).filter(
        (d) => d.disorderKey === card.treats && d.treatedBy === null
      );
      if (matchingDisorders.length === 0) {
        const targetName = DISORDER_NAMES_TH[card.treats] || card.treats;
        return {
          playable: false,
          reason: `คุณไม่มีโรค${targetName}ที่ยังไม่ได้รักษาอยู่บนหน้าตัก`,
        };
      }
      return { playable: true, targets: matchingDisorders, reason: '' };
    }

    case 'THERAPY': {
      const validDisorders = (me?.disorders || []).filter(
        (d) => d.disorderKey !== 'tremors' && d.canTherapy !== false
      );
      if (validDisorders.length === 0) {
        return {
          playable: false,
          reason: 'ไม่มีโรคที่สามารถใช้จิตบำบัดรักษาได้ (โรคตัวสั่นห้ามใช้บำบัด)',
        };
      }
      return { playable: true, targets: validDisorders, reason: '' };
    }

    case 'EPISODE': {
      const validOpponents = opponents.filter((opp) =>
        (opp.disorders || []).some(
          (d) => d.disorderKey === card.targetDisorder && d.treatedBy === null
        )
      );
      if (validOpponents.length === 0) {
        const targetName = DISORDER_NAMES_TH[card.targetDisorder] || card.targetDisorder;
        return {
          playable: false,
          reason: `ไม่มีเพื่อนคนไหนป่วยเป็นโรค${targetName} (ที่ยังไม่แปะยา)`,
        };
      }
      return { playable: true, targets: validOpponents, reason: '' };
    }

    case 'RELAPSE': {
      const validTreatedTargets = [];
      for (const opp of opponents) {
        for (const d of opp.disorders || []) {
          if (d.treatedBy !== null) {
            validTreatedTargets.push({ opponent: opp, disorder: d });
          }
        }
      }
      if (validTreatedTargets.length === 0) {
        return {
          playable: false,
          reason: 'ยังไม่มีเพื่อนคนไหนแปะยารักษาโรคไว้บนโต๊ะ',
        };
      }
      return { playable: true, targets: validTreatedTargets, reason: '' };
    }

    case 'MISDIAGNOSIS': {
      const myUntreated = (me?.disorders || []).filter((d) => d.treatedBy === null);
      if (myUntreated.length === 0) {
        return { playable: false, reason: 'คุณไม่มีโรคที่ยังไม่ได้รักษาสำหรับนำไปสลับ' };
      }
      const validPairs = [];
      for (const myD of myUntreated) {
        for (const opp of opponents) {
          for (const oppD of opp.disorders || []) {
            if (oppD.treatedBy === null) {
              const check = canSwapDisorderPair(me, myD, opp, oppD);
              if (check.valid) {
                validPairs.push({ myDisorder: myD, opponent: opp, theirDisorder: oppD });
              }
            }
          }
        }
      }
      if (validPairs.length === 0) {
        return {
          playable: false,
          reason: 'ไม่มีคู่โรคที่สามารถสลับกับเพื่อนได้โดยไม่เกิดโรคซ้ำ',
        };
      }
      return { playable: true, targets: validPairs, reason: '' };
    }

    default:
      return { playable: false, reason: '' };
  }
}
