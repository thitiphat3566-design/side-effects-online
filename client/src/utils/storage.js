const STORAGE_KEYS = {
  PLAYER_ID: 'side_effects_player_id',
  ROOM_CODE: 'side_effects_room_code',
  PLAYER_NAME: 'side_effects_player_name',
};

/**
 * สร้าง UUID v4 ที่ทำงานได้ทั้งบน HTTPS และ HTTP LAN IP บนเบราว์เซอร์มือถือ
 */
export function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getOrCreatePlayerId() {
  try {
    let id = localStorage.getItem(STORAGE_KEYS.PLAYER_ID);
    if (!id) {
      id = generateUUID();
      localStorage.setItem(STORAGE_KEYS.PLAYER_ID, id);
    }
    return id;
  } catch {
    return generateUUID();
  }
}

export function getSavedRoomCode() {
  try {
    return localStorage.getItem(STORAGE_KEYS.ROOM_CODE) || '';
  } catch {
    return '';
  }
}

export function saveRoomCode(code) {
  try {
    if (code) {
      localStorage.setItem(STORAGE_KEYS.ROOM_CODE, String(code).trim().toUpperCase());
    } else {
      localStorage.removeItem(STORAGE_KEYS.ROOM_CODE);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearSavedRoomCode() {
  try {
    localStorage.removeItem(STORAGE_KEYS.ROOM_CODE);
  } catch {
    // ignore storage errors
  }
}

export function getSavedPlayerName() {
  try {
    return localStorage.getItem(STORAGE_KEYS.PLAYER_NAME) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name) {
  try {
    if (name) {
      localStorage.setItem(STORAGE_KEYS.PLAYER_NAME, String(name).trim());
    }
  } catch {
    // ignore storage errors
  }
}
