import { useEffect, useState, useMemo } from 'react';
import { X, Layers, RefreshCw } from 'lucide-react';
import { SERVER_URL } from '../utils/socket';
import { CardArtThumbnail } from './VintageCard';
import { CARD_THEME_BY_TYPE } from '../utils/gameHelpers';

const FILTER_TABS = [
  { key: 'ALL', label: 'ทั้งหมด', color: '#2EC4B6' },
  { key: 'DISORDER', label: 'โรค', color: '#FF5A5F' },
  { key: 'DRUG', label: 'ยา', color: '#2EC4B6' },
  { key: 'THERAPY', label: 'บำบัด', color: '#FFB703' },
  { key: 'EPISODE', label: 'อาการกำเริบ', color: '#8338EC' },
  { key: 'RELAPSE', label: 'อาการทรุด', color: '#8338EC' },
  { key: 'MISDIAGNOSIS', label: 'วินิจฉัยผิด', color: '#8338EC' },
];

export default function CardArchiveModal({ isOpen, onClose }) {
  const [cards, setCards] = useState([]);
  const [disordersMeta, setDisordersMeta] = useState({});
  const [counts, setCounts] = useState({});
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || cards.length > 0) return;

    let cancelled = false;
    setLoading(true);
    setError('');

    fetch(`${SERVER_URL}/api/cards`)
      .then((res) => {
        if (!res.ok) throw new Error('ไม่สามารถดึงข้อมูลการ์ดจากเซิร์ฟเวอร์ได้');
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setCards(data.cards || []);
        setDisordersMeta(data.disordersMeta || {});
        setCounts(data.summary?.counts || {});
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'เกิดข้อผิดพลาดในการโหลดข้อมูลการ์ด');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, cards.length]);

  const filteredCards = useMemo(() => {
    if (activeFilter === 'ALL') return cards;
    return cards.filter((c) => c.type === activeFilter);
  }, [cards, activeFilter]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[min(92dvw,760px)] h-tall:max-w-[min(92dvw,920px)] max-h-[90dvh] overflow-y-auto bg-[#181C36] border-[3px] border-[#0B0D1A] rounded-3xl flex flex-col overflow-hidden shadow-[0_8px_0_#0B0D1A]"
      >
        {/* ส่วนหัว Modal */}
        <div className="px-4 py-3.5 border-b-2 border-[#0B0D1A] flex items-center justify-between bg-[#212645]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#2EC4B6] border-2 border-[#0B0D1A] flex items-center justify-center">
              <Layers className="w-4 h-4 text-[#0B0D1A]" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white">
                คลังการ์ดทั้งหมด ({cards.length || 84} ใบ)
              </h3>
              <p className="text-[11px] text-[#A5AED6]">สำรับมาตรฐานภาษาไทยครบทุกหมวด</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#FF5A5F] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] active:translate-y-1 active:shadow-none flex items-center justify-center text-white transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* แถบตัวกรองประเภทการ์ด */}
        <div className="px-3 py-2.5 border-b-2 border-[#0B0D1A] flex gap-1.5 overflow-x-auto no-scrollbar bg-[#131629]">
          {FILTER_TABS.map((tab) => {
            const count = tab.key === 'ALL' ? cards.length : counts[tab.key] || 0;
            const active = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFilter(tab.key)}
                style={
                  active
                    ? {
                        backgroundColor: tab.color,
                        color: tab.color === '#8338EC' || tab.color === '#FF5A5F' ? '#FFF' : '#0B0D1A',
                      }
                    : undefined
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap border-2 border-[#0B0D1A] transition-all ${
                  active
                    ? 'shadow-[0_3px_0_#0B0D1A]'
                    : 'bg-[#212645] text-[#A5AED6] hover:text-white'
                }`}
              >
                {tab.label} ({count})
              </button>
            );
          })}
        </div>

        {/* รายการการ์ดแบบ 2 คอลัมน์ในแนวนอน */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start thin-scroll">
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-[#A5AED6] text-xs font-bold">
              <RefreshCw className="w-6 h-6 animate-spin text-[#2EC4B6]" />
              <span>กำลังโหลดคลังการ์ด...</span>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-[#FF5A5F] border-2 border-[#0B0D1A] text-xs font-bold text-white">
              {error}
            </div>
          )}

          {!loading &&
            !error &&
            filteredCards.map((card) => {
              const theme = CARD_THEME_BY_TYPE[card.type] || CARD_THEME_BY_TYPE.DISORDER;
              return (
                <div
                  key={card.id}
                  className="rounded-2xl bg-[#212645] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] p-3 flex items-start gap-3"
                >
                  <div
                    className="w-12 h-16 rounded-xl overflow-hidden p-0.5 flex items-center justify-center shrink-0 border-2 border-[#0B0D1A]"
                    style={{ backgroundColor: theme.outerBorder }}
                  >
                    <CardArtThumbnail card={card} className="w-full h-full rounded-[8px] bg-[#131629]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-xs text-white truncate">
                        {card.name}{' '}
                        <span className="font-semibold text-[#A5AED6]">({card.nameEn})</span>
                      </span>
                      <span
                        style={{
                          backgroundColor: theme.headerBg,
                          color: theme.headerText,
                        }}
                        className="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full border border-[#0B0D1A] shrink-0"
                      >
                        {theme.badge}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#D4DAF7] mt-1 leading-relaxed">
                      {card.description}
                    </p>

                    {card.type === 'DRUG' && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2EC4B6] text-[#0B0D1A] border border-[#0B0D1A]">
                          แก้: {disordersMeta[card.treats]?.name || card.treats}
                        </span>
                        {card.sideEffects?.map((se) => (
                          <span
                            key={se}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FF5A5F] text-white border border-[#0B0D1A]"
                          >
                            ข้างเคียง: {disordersMeta[se]?.name || se}
                          </span>
                        ))}
                      </div>
                    )}

                    {card.type === 'EPISODE' && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#8338EC] text-white border border-[#0B0D1A]">
                          เป้า: {disordersMeta[card.targetDisorder]?.name || card.targetDisorder} •{' '}
                          {card.effectKey}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
