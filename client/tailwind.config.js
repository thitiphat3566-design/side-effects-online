/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      screens: {
        'h-short': { raw: '(max-height: 420px)' },
        'h-mid': { raw: '(min-height: 421px) and (max-height: 649px)' },
        'h-tall': { raw: '(min-height: 650px)' },
      },
      zIndex: {
        60: '60',
        70: '70',
        80: '80',
        90: '90',
        100: '100',
      },
      fontFamily: {
        sans: ['"Kanit"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        pop: {
          bgStart: '#131629',
          bgEnd: '#1E223D',
          surface: '#23284A',
          card: '#2A3059',
          ink: '#0B0D1A',
          line: '#3B4275',
          muted: '#A5AED6',
          disorder: '#FF5A5F',
          drug: '#2EC4B6',
          therapy: '#FFB703',
          episode: '#8338EC',
        },
        /* คง alias เดิมชี้เข้าหาพาเลตต์ Dark Pop เพื่อความเสถียรของทุกคอมโพเนนต์ */
        clinical: {
          bg: '#131629',
          panel: '#1E223D',
          card: '#252B4D',
          border: '#3B4275',
          muted: '#A5AED6',
          bone: '#FFFFFF',
          crimson: '#FF5A5F',
          crimsonBright: '#FF7579',
          mint: '#2EC4B6',
          mintBright: '#4CE0D2',
          gold: '#FFB703',
          goldBright: '#FFD15C',
          violet: '#8338EC',
          violetBright: '#A66BFF',
        },
      },
      boxShadow: {
        comic: '0 4px 0 #0B0D1A',
        comicLg: '0 6px 0 #0B0D1A',
        comicSm: '0 3px 0 #0B0D1A',
        dossier: '0 6px 0 #0B0D1A',
        mintGlow: '0 4px 0 #0B0D1A, 0 0 16px rgba(46, 196, 182, 0.45)',
        crimsonGlow: '0 4px 0 #0B0D1A, 0 0 16px rgba(255, 90, 95, 0.45)',
        goldGlow: '0 4px 0 #0B0D1A, 0 0 16px rgba(255, 183, 3, 0.45)',
        violetGlow: '0 4px 0 #0B0D1A, 0 0 16px rgba(131, 56, 236, 0.48)',
        cardDrop: '0 4px 0 rgba(11, 13, 26, 0.85)',
      },
    },
  },
  plugins: [],
};
