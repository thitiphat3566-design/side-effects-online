import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Pill, Ban } from 'lucide-react';
import CardArtworkSvg, { VintageCardBackSvg } from './CardArtworkSvg';
import AnimatedCardArt from './AnimatedCardArt';
import { CARD_THEME_BY_TYPE, DISORDER_NAMES_TH } from '../utils/gameHelpers';
import {
  CARD_BACK_IMAGE,
  getCardImageSrc,
  loadedImageCache,
  failedImageCache,
} from '../utils/cardImages';

/**
 * หลังไพ่กองจั่ว (/cards/card_back.png พร้อม Fallback เป็นลายบอร์ดเกม Dark Pop อัตโนมัติ)
 */
export function VintageCardBack({ className = '' }) {
  const [imgFailed, setImgFailed] = useState(() =>
    failedImageCache.has(CARD_BACK_IMAGE)
  );
  const [imgLoaded, setImgLoaded] = useState(() =>
    loadedImageCache.has(CARD_BACK_IMAGE)
  );

  const showImg = !imgFailed && imgLoaded;

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#1E223D] ${className}`}>
      {!imgFailed && (
        <img
          src={CARD_BACK_IMAGE}
          alt="หลังการ์ดกองจั่ว"
          decoding="async"
          onLoad={() => {
            loadedImageCache.add(CARD_BACK_IMAGE);
            setImgLoaded(true);
          }}
          onError={() => {
            failedImageCache.add(CARD_BACK_IMAGE);
            setImgFailed(true);
          }}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-200 ${
            showImg ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      )}

      {!showImg && <VintageCardBackSvg />}
    </div>
  );
}

/**
 * รูปย่ออาร์ตเวิร์กสำหรับชิปมินิการ์ดและคลังไพ่ 88 ใบ (รองรับ loading="lazy" + SVG Fallback)
 */
export function CardArtThumbnail({ card, className = 'w-full h-full' }) {
  const imageSrc = getCardImageSrc(card);
  const [imgFailed, setImgFailed] = useState(
    () => !imageSrc || failedImageCache.has(imageSrc)
  );
  const [imgLoaded, setImgLoaded] = useState(() =>
    Boolean(imageSrc && loadedImageCache.has(imageSrc))
  );

  useEffect(() => {
    setImgFailed(!imageSrc || failedImageCache.has(imageSrc));
    setImgLoaded(Boolean(imageSrc && loadedImageCache.has(imageSrc)));
  }, [imageSrc]);

  const showImg = Boolean(imageSrc && !imgFailed && imgLoaded);

  return (
    <div className={`relative overflow-hidden flex items-center justify-center ${className}`}>
      {imageSrc && !imgFailed && (
        <img
          src={imageSrc}
          alt={card?.name || 'card'}
          loading="lazy"
          decoding="async"
          onLoad={() => {
            loadedImageCache.add(imageSrc);
            setImgLoaded(true);
          }}
          onError={() => {
            failedImageCache.add(imageSrc);
            setImgFailed(true);
          }}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-200 ${
            showImg ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      )}

      {!showImg && <CardArtworkSvg card={card} />}
    </div>
  );
}

/**
 * คอมโพเนนต์การ์ดสไตล์ Playful Modern Indie Board Game (Dark Pop)
 * - รองรับ <AnimatedCardArt /> เมื่อส่ง prop animated={true} (ใช้ตอนขยายดูการ์ดและฉาก Cut-in)
 * - รองรับขนาดสำหรับหน้าจอแนวนอน (deck, xs, md, sm, lg)
 */
export default function VintageCard({
  card,
  size = 'sm',
  playable = false,
  selected = false,
  treatedBy = null,
  dimmed = false,
  animated = false,
  isActive = false,
  onClick,
  className = '',
}) {
  const imageSrc = getCardImageSrc(card);
  const [imgFailed, setImgFailed] = useState(
    () => !imageSrc || failedImageCache.has(imageSrc)
  );
  const [imgLoaded, setImgLoaded] = useState(() =>
    Boolean(imageSrc && loadedImageCache.has(imageSrc))
  );
  const activeTreatedBy = card ? (treatedBy ?? card.treatedBy ?? null) : null;
  const prevTreatedRef = useRef(Boolean(activeTreatedBy));
  const [mintBurst, setMintBurst] = useState(false);

  useEffect(() => {
    setImgFailed(!imageSrc || failedImageCache.has(imageSrc));
    setImgLoaded(Boolean(imageSrc && loadedImageCache.has(imageSrc)));
  }, [imageSrc]);

  useEffect(() => {
    const nowTreated = Boolean(activeTreatedBy);
    if (!prevTreatedRef.current && nowTreated) {
      setMintBurst(true);
      const t = setTimeout(() => setMintBurst(false), 480);
      prevTreatedRef.current = nowTreated;
      return () => clearTimeout(t);
    }
    prevTreatedRef.current = nowTreated;
    return undefined;
  }, [activeTreatedBy]);

  if (!card) return null;

  const theme = CARD_THEME_BY_TYPE[card.type] || CARD_THEME_BY_TYPE.DISORDER;
  const isNoTherapy = card.type === 'DISORDER' && card.disorderKey === 'tremors';
  const isNoDrug = card.type === 'DISORDER' && card.disorderKey === 'anorexia';
  const hasCustomImage = Boolean(imageSrc && !imgFailed && imgLoaded);

  const sizeStyles = {
    deck: 'fluid-card-deck rounded-xl h-tall:rounded-2xl p-1 h-tall:p-1.5 border-2 shadow-[0_3px_0_#0B0D1A]',
    xs: 'fluid-card-xs rounded-xl h-tall:rounded-2xl p-1 h-tall:p-2 border-2 h-tall:border-[2.5px] shadow-[0_3px_0_#0B0D1A] h-tall:shadow-[0_4px_0_#0B0D1A]',
    sm: 'fluid-card-sm rounded-xl sm:rounded-2xl h-tall:rounded-3xl p-1 sm:p-1.5 h-tall:p-2.5 border-2 sm:border-[2.5px] h-tall:border-[3px] shadow-[0_3px_0_#0B0D1A] sm:shadow-[0_4px_0_#0B0D1A] h-tall:shadow-[0_5px_0_#0B0D1A]',
    cutin:
      'fluid-card-cutin rounded-2xl h-tall:rounded-3xl p-1.5 sm:p-2 h-tall:p-2.5 border-[3px] shadow-[0_6px_0_#0B0D1A]',
    lg: 'fluid-card-lg rounded-2xl sm:rounded-3xl p-1.5 sm:p-2.5 h-tall:p-3 border-[3px] shadow-[0_6px_0_#0B0D1A]',
  };

  const isCompact = size === 'deck' || size === 'xs';
  const isLarge = size === 'lg' || size === 'cutin';

  const renderFooterMeta = () => {
    if (size === 'lg') {
      return (
        <div className="rounded-xl p-1.5 sm:p-2 h-tall:p-2.5 text-center space-y-1 bg-[#131629]/92 border-2 border-[#0B0D1A]">
          <p className="text-[9.5px] sm:text-[10.5px] h-tall:text-xs font-medium text-white leading-snug line-clamp-2 sm:line-clamp-3">
            {card.description}
          </p>

          {card.type === 'DRUG' && card.sideEffects && (
            <div className="pt-1 border-t border-white/15 flex flex-wrap items-center justify-center gap-1">
              {card.sideEffects.map((se) => (
                <span
                  key={se}
                  className="text-[8.5px] sm:text-[9px] h-tall:text-[10.5px] font-bold px-1.5 py-0.5 rounded-full bg-[#FF5A5F] text-white border border-[#0B0D1A]"
                >
                  {DISORDER_NAMES_TH[se] || se}
                </span>
              ))}
            </div>
          )}
        </div>
      );
    }

    if (size === 'sm' || size === 'cutin') {
      return (
        <div className="text-center">
          {card.type === 'DRUG' ? (
            <div className="text-[7.5px] sm:text-[8.5px] h-tall:text-[11px] font-bold text-[#0B0D1A] bg-[#2EC4B6] rounded-md px-1 py-[1px] sm:py-0.5 h-tall:py-1 truncate border border-[#0B0D1A]">
              แก้: {DISORDER_NAMES_TH[card.treats] || card.treats}
            </div>
          ) : card.type === 'EPISODE' ? (
            <div className="text-[7.5px] sm:text-[8.5px] h-tall:text-[11px] font-bold text-white bg-[#8338EC] rounded-md px-1 py-[1px] sm:py-0.5 h-tall:py-1 truncate border border-[#0B0D1A]">
              เป้า: {DISORDER_NAMES_TH[card.targetDisorder] || card.targetDisorder}
            </div>
          ) : isNoTherapy ? (
            <div className="text-[7.5px] sm:text-[8px] h-tall:text-[10.5px] font-bold text-[#0B0D1A] bg-[#FFB703] rounded-md px-1 py-[1px] sm:py-0.5 truncate inline-flex items-center gap-0.5 border border-[#0B0D1A]">
              <Ban className="w-2.5 h-2.5 h-tall:w-3 h-tall:h-3" /> ห้ามบำบัด
            </div>
          ) : isNoDrug ? (
            <div className="text-[7.5px] sm:text-[8px] h-tall:text-[10.5px] font-bold text-white bg-[#FF5A5F] rounded-md px-1 py-[1px] sm:py-0.5 truncate border border-[#0B0D1A]">
              ต้องบำบัด
            </div>
          ) : (
            <div className="text-[7.5px] sm:text-[8px] h-tall:text-[10.5px] font-semibold text-[#C5CCF0] truncate">
              {card.nameEn}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="text-center text-[7px] sm:text-[7.5px] h-tall:text-[10.5px] font-bold text-[#D6DCFA] truncate">
        {isNoTherapy ? 'ห้ามบำบัด' : isNoDrug ? 'ไร้ยา' : card.nameEn}
      </div>
    );
  };

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick(e);
        }
      }}
      style={{
        background: theme.bgGradient,
        borderColor: '#0B0D1A',
        boxShadow: selected
          ? '0 5px 0 #0B0D1A, 0 0 0 3px #FFB703'
          : undefined,
      }}
      className={`relative select-none overflow-hidden flex flex-col justify-between transition-transform ${
        sizeStyles[size] || sizeStyles.sm
      } ${playable ? theme.glowClass : ''} ${dimmed ? 'opacity-60' : ''} ${
        onClick ? 'cursor-pointer active:translate-y-1' : ''
      } ${className}`}
    >
      {/* กรอบสีประจำประเภทการ์ดด้านในแบบ Cel-Shaded */}
      <div
        className="absolute inset-0 pointer-events-none z-20 rounded-[inherit]"
        style={{
          boxShadow: `inset 0 0 0 ${isLarge ? '3px' : '2px'} ${
            selected ? '#FFB703' : theme.outerBorder
          }`,
        }}
      />

      {/* 1. ภาพอาร์ตเวิร์กหุ้มด้วย <AnimatedCardArt /> (ภาพนิ่งบนโต๊ะ / เคลื่อนไหวตอนขยายและ Cut-in) */}
      <AnimatedCardArt card={card} isActive={Boolean(animated || isActive)}>
        {imageSrc && !imgFailed && (
          <img
            src={imageSrc}
            alt={card.name}
            loading="lazy"
            decoding="async"
            onLoad={() => {
              loadedImageCache.add(imageSrc);
              setImgLoaded(true);
            }}
            onError={() => {
              failedImageCache.add(imageSrc);
              setImgFailed(true);
            }}
            className={`absolute inset-0 w-full h-full object-cover object-center pointer-events-none transition-opacity duration-200 ${
              hasCustomImage ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {!hasCustomImage && (
          <div className="w-full h-full flex items-center justify-center p-3">
            <CardArtworkSvg card={card} />
          </div>
        )}
      </AnimatedCardArt>

      {/* 2. แถบ Gradient เข้มด้านล่างเพื่อให้ชื่อการ์ดภาษาไทยอ่านชัดเจน */}
      <div
        className={`absolute inset-x-0 bottom-0 pointer-events-none z-[11] ${
          size === 'lg' ? 'h-[54%]' : 'h-[48%]'
        }`}
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(15, 18, 35, 0.82) 38%, rgba(13, 16, 32, 0.97) 78%, #0F1224 100%)',
        }}
      />

      {/* จุดไฟเด้งบอกการ์ดที่กดเล่นได้ในเทิร์นนี้ */}
      {playable && !isLarge && (
        <span
          className="absolute top-1.5 right-1.5 z-20 w-2.5 h-2.5 rounded-full border border-[#0B0D1A] animate-bounce"
          style={{ backgroundColor: theme.headerBg }}
        />
      )}

      {/* 3. ป้ายหมวดหมู่ด้านบน */}
      <div className="relative z-[12] flex justify-center">
        {(!isCompact || size === 'xs') && (
          <span
            style={{
              backgroundColor: theme.headerBg,
              color: theme.headerText,
            }}
            className={`font-extrabold uppercase tracking-wide leading-none rounded-full border-[1.5px] border-[#0B0D1A] shadow-[0_2px_0_#0B0D1A] ${
              size === 'xs'
                ? 'hidden h-tall:inline-block text-[8.5px] px-2 py-0.5'
                : isLarge
                  ? 'text-[8.5px] sm:text-[9.5px] h-tall:text-[11px] px-2 sm:px-2.5 py-0.5'
                  : 'text-[6.5px] sm:text-[7px] h-tall:text-[9.5px] px-1.5 h-tall:px-2 py-[1px] h-tall:py-0.5'
            }`}
          >
            {theme.badge}
          </span>
        )}
      </div>

      {/* 4. ชื่อการ์ดภาษาไทยและรายละเอียดบนแถบ Gradient ด้านล่าง */}
      <div className="relative z-[12] mt-auto space-y-0.5">
        <div className="text-center">
          <div
            className={`font-extrabold text-white truncate leading-tight drop-shadow-[0_2px_0_#0B0D1A] ${
              size === 'lg'
                ? 'text-sm sm:text-base h-tall:text-lg'
                : size === 'cutin'
                  ? 'text-xs sm:text-sm h-tall:text-base'
                  : size === 'sm'
                    ? 'text-[9.5px] sm:text-[10.5px] h-tall:text-sm px-0.5'
                    : 'text-[8.5px] sm:text-[9px] h-tall:text-xs px-0.5'
            }`}
          >
            {card.name}
          </div>

          {isLarge && (
            <div className="text-[9px] sm:text-[10px] h-tall:text-xs font-semibold text-[#C5CCF0] leading-tight truncate">
              {card.nameEn}
            </div>
          )}
        </div>

        {renderFooterMeta()}
      </div>

      {/* 5. แสงสว่างวาบสีเขียวมิ้นต์ + สติกเกอร์แปะยาสไตล์คอมิก */}
      <AnimatePresence>
        {mintBurst && (
          <motion.div
            key="mint-pill-flash"
            initial={{ opacity: 0.95, scale: 0.85 }}
            animate={{ opacity: 0, scale: 1.25 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="absolute inset-0 z-30 rounded-[inherit] bg-[#2EC4B6]/70 shadow-[0_0_28px_#2EC4B6] pointer-events-none"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeTreatedBy && (
          <motion.div
            key={activeTreatedBy.id || 'treated-stamp'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.22 } }}
            className="absolute inset-0 z-20 bg-[#131629]/55 backdrop-blur-[1px] flex flex-col items-center justify-center p-1"
          >
            <motion.div
              initial={{ scale: 2.15, opacity: 0, rotate: -22 }}
              animate={{ scale: 1, opacity: 1, rotate: -8 }}
              exit={{ scale: 1.45, opacity: 0, rotate: 8 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="px-1.5 py-1 h-tall:px-2.5 h-tall:py-1.5 rounded-xl bg-[#2EC4B6] text-[#0B0D1A] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] text-center max-w-[95%]"
            >
              <div className="inline-flex items-center justify-center gap-0.5 font-extrabold text-[8px] sm:text-[8.5px] h-tall:text-xs leading-none">
                <Pill className="w-2.5 h-2.5 h-tall:w-3.5 h-tall:h-3.5 shrink-0" />
                <span>แปะยาแล้ว!</span>
              </div>
              <div
                className={`font-bold text-[#0B0D1A]/85 truncate mt-0.5 ${
                  isCompact
                    ? 'hidden h-tall:block text-[9.5px]'
                    : 'text-[7px] sm:text-[7.5px] h-tall:text-[10.5px]'
                }`}
              >
                {activeTreatedBy.name}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
