import { io } from 'socket.io-client';

export function getServerUrl() {
  if (import.meta.env.VITE_SERVER_URL) {
    return import.meta.env.VITE_SERVER_URL;
  }

  // ในโหมด Production (เช่น บน Render Web Service เดียว) ให้เชื่อมต่อไปยัง Origin เดียวกันอัตโนมัติ
  if (import.meta.env.PROD && typeof window !== 'undefined') {
    return window.location.origin;
  }

  // ในโหมด Development เชื่อมต่อพอร์ต 3001 (รองรับทั้ง localhost และ LAN IP บนมือถือ)
  const protocol =
    typeof window !== 'undefined' && window.location.protocol === 'https:'
      ? 'https:'
      : 'http:';
  const host =
    (typeof window !== 'undefined' && window.location.hostname) || 'localhost';
  return `${protocol}//${host}:3001`;
}

export const SERVER_URL = getServerUrl();

export const socket = io(SERVER_URL, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 4000,
  timeout: 25000,
  transports: ['websocket', 'polling'],
});
