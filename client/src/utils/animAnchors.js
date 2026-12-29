/**
 * DOM Anchor Registry สำหรับวัดพิกัดกึ่งกลาง (x, y) ของจุดสำคัญบนกระดาน GameBoard แบบเรียลไทม์
 * รองรับทุกขนาดหน้าจอแนวนอน (มือถือเล็กถึง iPad Pro) พร้อม Fallback กึ่งกลางหน้าจออย่างปลอดภัย ไม่เกิด crash
 */

export function getScreenCenterFallback() {
  if (typeof window === 'undefined') {
    return { x: 320, y: 180, width: 56, height: 78, found: false };
  }
  return {
    x: Math.round(window.innerWidth / 2),
    y: Math.round(window.innerHeight / 2),
    width: 56,
    height: 78,
    found: false,
  };
}

function escapeSelectorAttr(val) {
  const raw = String(val ?? '');
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(raw);
  }
  return raw.replace(/"/g, '\\"');
}

/**
 * ดึงพิกัดกึ่งกลาง (x, y) จาก attribute [data-anim-anchor="..."]
 * หากการ์ดใบนั้นเพิ่งถูกลบออกจาก DOM (เช่น หลังใช้บำบัด) จะลองดึงจาก cachedRectsMap ก่อน fallback เป็นกึ่งกลางจอ
 */
export function getAnchorCenter(anchorKey, rootEl = null, cachedRectsMap = null) {
  if (typeof document === 'undefined' || !anchorKey) {
    return getScreenCenterFallback();
  }

  try {
    const scope = rootEl && typeof rootEl.querySelector === 'function' ? rootEl : document;
    const selector = `[data-anim-anchor="${escapeSelectorAttr(anchorKey)}"]`;
    const el = scope.querySelector(selector) || document.querySelector(selector);

    if (el && typeof el.getBoundingClientRect === 'function') {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          width: rect.width,
          height: rect.height,
          found: true,
        };
      }
    }

    if (cachedRectsMap && cachedRectsMap.has(anchorKey)) {
      return { ...cachedRectsMap.get(anchorKey), found: true };
    }
  } catch {
    // ignore DOM query errors safely
  }

  return getScreenCenterFallback();
}

/**
 * บันทึกพิกัดล่าสุดของโรคแต่ละใบบนหน้าตักเราไว้ใน Map
 * เพื่อใช้เป็นจุดเริ่มต้นแอนิเมชันกรณีการ์ดโรคนั้นถูกลบหรือสลับออกจาก DOM ในเฟรมถัดไป
 */
export function snapshotMyDisorderAnchors(rootEl, cachedRectsMap) {
  if (typeof document === 'undefined' || !cachedRectsMap) return;
  try {
    const scope = rootEl && typeof rootEl.querySelectorAll === 'function' ? rootEl : document;
    const nodes = scope.querySelectorAll('[data-anim-anchor^="disorder-"]');
    nodes.forEach((node) => {
      const key = node.getAttribute('data-anim-anchor');
      if (!key) return;
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        cachedRectsMap.set(key, {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          width: rect.width,
          height: rect.height,
        });
      }
    });
  } catch {
    // ignore
  }
}

/**
 * แปลงข้อมูลต้นทาง/ปลายทางจาก Server ให้เป็นพิกัด (x, y) ตามมุมมองของผู้เล่นคนนั้น:
 * - draw-pile -> [data-anim-anchor="draw-pile"]
 * - discard-pile -> [data-anim-anchor="discard-pile"]
 * - ถ้าเป็นตัวเรา (playerId === myPlayerId): วิ่งเข้า "my-hand" / "disorder-{id}" / "my-disorders"
 * - ถ้าเป็นเพื่อน (playerId !== myPlayerId): วิ่งเข้า "opponent-{playerId}"
 */
export function resolveFlightEndpoint(
  { anchorType, playerId, disorderInstanceId },
  myPlayerId,
  rootEl = null,
  cachedRectsMap = null
) {
  if (anchorType === 'draw-pile') {
    return getAnchorCenter('draw-pile', rootEl, cachedRectsMap);
  }
  if (anchorType === 'discard-pile') {
    return getAnchorCenter('discard-pile', rootEl, cachedRectsMap);
  }

  // กรณีเป็นฝั่งเพื่อนบนแถบ Opponents Bar
  if (playerId && playerId !== myPlayerId) {
    return getAnchorCenter(`opponent-${playerId}`, rootEl, cachedRectsMap);
  }

  // กรณีเป็นฝั่งตัวเราเอง
  if (anchorType === 'disorder') {
    if (disorderInstanceId) {
      const exactDisorder = getAnchorCenter(
        `disorder-${disorderInstanceId}`,
        rootEl,
        cachedRectsMap
      );
      if (exactDisorder.found) return exactDisorder;
    }
    return getAnchorCenter('my-disorders', rootEl, cachedRectsMap);
  }

  if (anchorType === 'disorders') {
    return getAnchorCenter('my-disorders', rootEl, cachedRectsMap);
  }

  if (anchorType === 'hand') {
    return getAnchorCenter('my-hand', rootEl, cachedRectsMap);
  }

  return getScreenCenterFallback();
}
