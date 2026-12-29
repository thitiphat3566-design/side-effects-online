import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  HelpCircle,
  Pill,
  Sparkles,
  Skull,
  AlertTriangle,
  Trophy,
  Scale,
} from 'lucide-react';

const TABS = [
  { key: 'HOW_TO', label: 'วิธีเล่น' },
  { key: 'DRUG_TABLE', label: 'ตารางยา & ข้างเคียง' },
  { key: 'SPECIAL', label: 'การ์ดพิเศษ & กำเริบ' },
];

const DRUG_REFERENCE = [
  {
    drug: 'ยาต้านซึมเศร้า (Antidepressant)',
    treats: 'ซึมเศร้า',
    sideEffects: ['นกเขาไม่ขัน', 'คลุ้มคลั่ง', 'คลั่งผอม'],
  },
  {
    drug: 'ยาคลายกังวล (Anxiolytic)',
    treats: 'วิตกกังวล',
    sideEffects: ['ซึมเศร้า', 'ตัวสั่น', 'ติดพนัน'],
  },
  {
    drug: 'ยาปรับอารมณ์ (Mood Stabilizer)',
    treats: 'คลุ้มคลั่ง',
    sideEffects: ['ตัวสั่น', 'ซึมเศร้า', 'นกเขาไม่ขัน'],
  },
  {
    drug: 'ยาต้านโรคจิต / ต้านหวาดระแวง (Antipsychotic)',
    treats: 'หวาดระแวง',
    sideEffects: ['ตัวสั่น', 'วิตกกังวล', 'ติดพนัน'],
  },
  {
    drug: 'ยากระตุ้นสมรรถภาพ (PDE5 Inhibitor)',
    treats: 'นกเขาไม่ขัน',
    sideEffects: ['คลุ้มคลั่ง', 'หวาดระแวง', 'วิตกกังวล'],
  },
  {
    drug: 'ยาระงับอาการสั่น (Beta-Blocker)',
    treats: 'ตัวสั่น',
    sideEffects: ['ซึมเศร้า', 'นกเขาไม่ขัน', 'หวาดระแวง'],
  },
  {
    drug: 'ยาต้านฤทธิ์เสพติด / ยาเลิกพนัน (Opioid Antagonist)',
    treats: 'ติดพนัน',
    sideEffects: ['คลั่งผอม', 'คลุ้มคลั่ง', 'หวาดระแวง'],
  },
];

const EPISODE_REFERENCE = [
  {
    disorder: 'ซึมเศร้า',
    effect: 'เพื่อนถูกข้ามเทิร์นหน้า แต่ได้จั่วไพ่ปลอบใจฟรี 1 ใบ',
  },
  {
    disorder: 'คลุ้มคลั่ง',
    effect: 'บังคับเพื่อนทิ้งไพ่ทั้งมือ แล้วจั่วใหม่เท่าจำนวนเดิม',
  },
  {
    disorder: 'วิตกกังวล',
    effect: 'สุ่มทิ้งการ์ดยาในมือเพื่อนสูงสุด 2 ใบ (ถ้าไม่มียา สุ่มทิ้งไพ่ 1 ใบแทน)',
  },
  {
    disorder: 'คลั่งผอม',
    effect: 'บังคับทิ้งการ์ดบำบัดในมือเพื่อน 1 ใบ (ถ้าไม่มี สุ่มทิ้งไพ่ 2 ใบแทน)',
  },
  {
    disorder: 'นกเขาไม่ขัน',
    effect: 'หมดแรง! ตาหน้าของเพื่อนจะเหลือแค่ 1 Action',
  },
  {
    disorder: 'หวาดระแวง',
    effect: 'ผู้ที่ใช้การ์ดขโมยไพ่ในมือเพื่อนแบบสุ่ม 1 ใบ',
  },
  {
    disorder: 'ติดพนัน',
    effect: 'สุ่มทิ้งไพ่ในมือเพื่อน 2 ใบ',
  },
  {
    disorder: 'ตัวสั่น',
    effect: 'สุ่มทิ้งไพ่ 1 ใบ + ตาหน้าห้ามกินยา',
  },
];

export default function RulesGuideModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState('HOW_TO');

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3"
        >
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[min(92dvw,680px)] h-tall:max-w-[min(92dvw,820px)] max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#181C36] border-[3px] border-[#0B0D1A] flex flex-col overflow-hidden shadow-[0_8px_0_#0B0D1A]"
          >
            {/* ส่วนหัว */}
            <div className="px-4 py-3 border-b-2 border-[#0B0D1A] bg-[#212645] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#FFB703] border-2 border-[#0B0D1A] flex items-center justify-center">
                  <HelpCircle className="w-4 h-4 text-[#0B0D1A]" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    คู่มือวิธีเล่น Side Effects (Patch v2)
                  </h3>
                  <p className="text-[10.5px] text-[#A5AED6]">
                    กติกาฉบับย่อ • ตารางยา & ผลข้างเคียง • การ์ดพิเศษ & อาการกำเริบ
                  </p>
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

            {/* แท็บเมนู 3 หมวด */}
            <div className="px-3 py-2.5 bg-[#131629] border-b-2 border-[#0B0D1A] grid grid-cols-3 gap-1.5">
              {TABS.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`py-2 px-1.5 rounded-xl text-[10.5px] sm:text-[11px] font-extrabold border-2 border-[#0B0D1A] transition-all text-center truncate ${
                      active
                        ? 'bg-[#FFB703] text-[#0B0D1A] shadow-[0_3px_0_#0B0D1A]'
                        : 'bg-[#212645] text-[#A5AED6] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* เนื้อหาแต่ละแท็บ */}
            <div className="flex-1 min-h-0 overflow-y-auto thin-scroll p-3 sm:p-3.5 space-y-3 text-xs">
              {activeTab === 'HOW_TO' && (
                <>
                  <div className="rounded-2xl bg-[#212645] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] p-3.5 space-y-1.5">
                    <div className="font-extrabold text-[#FFB703] flex items-center gap-1.5 text-sm">
                      <Trophy className="w-4 h-4" />
                      <span>เป้าหมายการชนะ</span>
                    </div>
                    <p className="text-white leading-relaxed">
                      เริ่มเกมทุกคนจะมี <strong className="text-[#FF5A5F]">การ์ดโรค</strong>{' '}
                      วางหงายอยู่ตรงหน้า (2–5 คน แจก 4 ใบ / 6–8 คน แจก 3 ใบ) ใครรักษาโรคจน{' '}
                      <strong className="text-[#2EC4B6]">
                        ไม่เหลือโรคที่ยังป่วยอยู่เลยแม้แต่ใบเดียว
                      </strong>{' '}
                      เป็นคนแรก ชนะทันที!
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#212645] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] p-3.5 space-y-2">
                    <div className="font-extrabold text-[#2EC4B6] text-sm">
                      ใน 1 เทิร์น ทำได้ 2 แอ็กชัน (เลือกซ้ำได้)
                    </div>
                    <ul className="space-y-1.5 text-white leading-relaxed list-disc pl-4">
                      <li>
                        <strong>จั่วไพ่ 1 ใบ:</strong> แตะที่กองจั่วกลางโต๊ะ (เสีย 1 Action)
                      </li>
                      <li>
                        <strong className="text-[#FFB703]">ทิ้งแล้วจั่ว (อัปเกรดใหม่!):</strong>{' '}
                        เลือกทิ้งไพ่ในมือได้ <strong>1–2 ใบ</strong> แล้วจั่วใบใหม่คืนเท่าจำนวนที่ทิ้ง (เสีย 1 Action)
                      </li>
                      <li>
                        <strong>กินยา (สีมิ้นต์):</strong> แปะยารักษาโรคที่ตรงกัน แต่จะเปิดช่วงปาร์ตี้ยัดผลข้างเคียง 10 วิ!
                      </li>
                      <li>
                        <strong>จิตบำบัด (สีเหลืองทอง):</strong> ลบโรคทิ้งถาวรทันที ไม่มีผลข้างเคียง!
                      </li>
                      <li>
                        <strong>การ์ดตัวป่วน (สีม่วง):</strong> ฟาดอาการกำเริบ อาการทรุด หรือสลับโรคกับเพื่อน
                      </li>
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-[#341B35] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] p-3.5 space-y-1.5">
                    <div className="font-extrabold text-[#FF5A5F] flex items-center gap-1.5 text-sm">
                      <AlertTriangle className="w-4 h-4" />
                      <span>ปาร์ตี้ยัดผลข้างเคียง 10 วินาที!</span>
                    </div>
                    <p className="text-white leading-relaxed">
                      ทุกครั้งที่มีคนกินยา เพื่อนคนอื่นจะมีเวลา <strong>10 วินาที</strong>{' '}
                      หากใครถือการ์ดโรคในมือตรงกับ <em>ผลข้างเคียงของยานั้น</em>{' '}
                      (และคนกินยายังไม่มีโรคนั้นบนโต๊ะ) ใครกดปุ่ม{' '}
                      <strong className="text-[#FFB703]">"ยัดโรคนี้เลย!"</strong>{' '}
                      ทันคนแรก จะยัดโรคใหม่ไปแปะหน้าคนกินยาทันที!
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#1E2547] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] p-3 space-y-1 leading-relaxed">
                    <div className="font-extrabold text-[#2EC4B6] flex items-center gap-1.5">
                      <Scale className="w-4 h-4" />
                      <span>สมดุลกองจั่วอัตโนมัติ (Dynamic Deck Scaling)</span>
                    </div>
                    <p className="text-[11.5px] text-[#D6DCFA]">
                      ระบบจะปรับขนาดและสัดส่วนการ์ดในกองจั่วให้สมดุลตามจำนวนผู้เล่นในห้องอัตโนมัติ (2–8 คน) — ห้องเล็ก 2–3 คนจะลดโรคค้างกองและลดการ์ดดื้อยา ส่วนห้องใหญ่ 6–8 คนจะเพิ่มการ์ดโรคและการ์ดจิตบำบัดให้เพียงพอ!
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#131629] border-2 border-[#0B0D1A] p-3 text-[11.5px] text-[#A5AED6] leading-relaxed">
                    💡 <strong className="text-white">จำกัดไพ่ในมือ:</strong> ตอนจบเทิร์นถือไพ่ได้สูงสุด{' '}
                    <strong className="text-[#FFB703]">6 ใบ</strong> หากเกินระบบจะให้เลือกทิ้งก่อนจบเทิร์น
                  </div>
                </>
              )}

              {activeTab === 'DRUG_TABLE' && (
                <div className="space-y-2.5">
                  <div className="rounded-2xl bg-[#FFB703] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] p-2.5 text-xs font-bold text-[#0B0D1A]">
                    ⚠️ โรคคลั่งผอม (Anorexia) ไม่มียารักษา ต้องใช้การ์ดจิตบำบัด (Therapy) เท่านั้น!
                  </div>

                  {DRUG_REFERENCE.map((row) => (
                    <div
                      key={row.drug}
                      className="rounded-2xl bg-[#212645] border-2 border-[#0B0D1A] shadow-[0_3px_0_#0B0D1A] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-[#2EC4B6] inline-flex items-center gap-1">
                          <Pill className="w-3.5 h-3.5 shrink-0" />
                          <span>{row.drug}</span>
                        </span>
                        <span className="text-[10.5px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#2EC4B6] text-[#0B0D1A] border border-[#0B0D1A] shrink-0">
                          แก้: {row.treats}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10.5px] font-bold text-[#A5AED6]">ผลข้างเคียง:</span>
                        {row.sideEffects.map((se) => (
                          <span
                            key={se}
                            className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#FF5A5F] text-white border border-[#0B0D1A]"
                          >
                            {se}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'SPECIAL' && (
                <div className="space-y-2.5">
                  <div className="rounded-2xl bg-[#212645] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] p-3.5 space-y-1.5">
                    <div className="font-extrabold text-[#FFB703] flex items-center gap-1.5 text-sm">
                      <Sparkles className="w-4 h-4" />
                      <span>จิตบำบัด (Therapy • 8 ใบ / 6–8 คนเพิ่มเป็น 10 ใบ)</span>
                    </div>
                    <p className="text-white leading-relaxed">
                      ลบการ์ดโรคลงกองทิ้งถาวรทันที ไม่มีช่วงผลข้างเคียง 10 วินาที และไม่ถูกดึงออกด้วยอาการทรุด{' '}
                      <strong className="text-[#FFB703]">
                        (ยกเว้น "โรคตัวสั่น" ห้ามใช้จิตบำบัดเด็ดขาด!)
                      </strong>
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#291C4A] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] p-3.5 space-y-2">
                    <div className="font-extrabold text-[#C4B5FD] text-sm">
                      การ์ดตัวป่วนสีม่วง (ปรับสมดุลใหม่)
                    </div>
                    <div className="space-y-1.5 text-white leading-relaxed">
                      <p>
                        •{' '}
                        <strong className="text-[#FFB703]">
                          อาการทรุด / ดื้อยา (Relapse • 4 ใบ / ห้อง 2–3 คนเหลือ 3 ใบ):
                        </strong>{' '}
                        ดึงการ์ดยาที่เพื่อนแปะไว้ออก 1 ใบ ทิ้งลงกองทิ้ง ให้โรคกลับมาป่วยใหม่
                      </p>
                      <p>
                        •{' '}
                        <strong className="text-[#FFB703]">
                          วินิจฉัยผิดพลาด (Misdiagnosis • 4 ใบ):
                        </strong>{' '}
                        สลับโรคที่ยังไม่แปะยาของเรา 1 ใบ กับของเพื่อน 1 ใบ (ห้ามสลับจนมีโรคซ้ำเดิม)
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#212645] border-2 border-[#0B0D1A] shadow-[0_4px_0_#0B0D1A] p-3.5 space-y-2">
                    <div className="font-extrabold text-[#FF5A5F] flex items-center gap-1.5 text-sm">
                      <Skull className="w-4 h-4" />
                      <span>อาการกำเริบทั้ง 8 โรค (อย่างละ 1 ใบ)</span>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {EPISODE_REFERENCE.map((ep) => (
                        <div
                          key={ep.disorder}
                          className="px-2.5 py-2 rounded-xl bg-[#131629] border border-[#0B0D1A] flex items-center justify-between gap-3 text-[11px]"
                        >
                          <span className="font-extrabold text-[#FF5A5F] shrink-0">
                            โรค{ep.disorder}
                          </span>
                          <span className="font-semibold text-white text-right">
                            {ep.effect}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
