/**
 * ระบบสั่นมือถือแบบปลอดภัยด้วย Web Vibration API
 * เช็ก typeof navigator.vibrate === 'function' ก่อนเรียกเสมอ เพื่อไม่ให้พังบน iOS Safari
 */
export function triggerHaptic(pattern = [45, 30, 70]) {
  try {
    if (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(pattern);
    }
  } catch {
    // เพิกเฉยอย่างปลอดภัยบนอุปกรณ์ที่ไม่รองรับ
  }
}
