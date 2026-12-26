export const REACTION_COOLDOWN_MS = 2500;

export const REACTIONS_LIST = [
  {
    id: 'rx_med',
    emoji: '😈',
    text: 'รับยาช่อง 2 จ้า!',
    borderColor: '#2EC4B6',
    bgColor: '#1E223D',
  },
  {
    id: 'rx_laugh',
    emoji: '😂',
    text: 'สมน้ำหน้า!',
    borderColor: '#FFB703',
    bgColor: '#1E223D',
  },
  {
    id: 'rx_beg',
    emoji: '🙏',
    text: 'อย่าเพิ่งยัด กราบล่ะ!',
    borderColor: '#38BDF8',
    bgColor: '#1E223D',
  },
  {
    id: 'rx_quack',
    emoji: '🤡',
    text: 'หมอเถื่อนป่ะเนี่ย?',
    borderColor: '#FF5A5F',
    bgColor: '#1E223D',
  },
  {
    id: 'rx_rip',
    emoji: '💀',
    text: 'อาการหนักแล้วเพื่อน!',
    borderColor: '#8338EC',
    bgColor: '#1E223D',
  },
  {
    id: 'rx_need',
    emoji: '💊',
    text: 'ขอยาหน่อย ใจจะขาด!',
    borderColor: '#2EC4B6',
    bgColor: '#1E223D',
  },
  {
    id: 'rx_threat',
    emoji: '🔥',
    text: 'เดี๋ยวเจอกันตาหน้า!',
    borderColor: '#FF5A5F',
    bgColor: '#1E223D',
  },
  {
    id: 'rx_flex',
    emoji: '👑',
    text: 'ใกล้หายแล้วโว้ย!',
    borderColor: '#FFB703',
    bgColor: '#1E223D',
  },
];

export const REACTIONS_BY_ID = Object.fromEntries(
  REACTIONS_LIST.map((item) => [item.id, item])
);

const SOUND_PREF_KEY = 'side_effects_sound_enabled';
const TTS_PREF_KEY = 'side_effects_tts_enabled';

export function getSavedSoundEnabled() {
  try {
    const val = localStorage.getItem(SOUND_PREF_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled) {
  try {
    localStorage.setItem(SOUND_PREF_KEY, String(Boolean(enabled)));
  } catch {
    // ignore
  }
}

export function getSavedTtsEnabled() {
  try {
    const val = localStorage.getItem(TTS_PREF_KEY);
    return val === 'true';
  } catch {
    return false;
  }
}

export function saveTtsEnabled(enabled) {
  try {
    localStorage.setItem(TTS_PREF_KEY, String(Boolean(enabled)));
  } catch {
    // ignore
  }
}
