// ФАЙЛЫН ҮҮРЭГ: мөнгө, огноо форматлах болон оролт шалгах (validation) жижиг функцууд
// 15000 → «15,000₮». toLocaleString мянгатын таслал тавина
export const money = (n: number) => `${Math.round(n).toLocaleString('en-US')}₮`;

// 5 → «05» — нэг оронтой тоог хоёр оронтой болгоно
export const pad = (n: number) => String(n).padStart(2, '0');

/** 2026-11-08 */
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** 11.08 */
export const shortDate = (s: string | Date) => {
  const d = typeof s === 'string' ? new Date(s) : s;
  return `${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;
};

/** 2026.11.08 14:30 */
export const dateTime = (s: string) => {
  const d = new Date(s);
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// Одоогийн цагаас хамаарсан мэндчилгээ (нүүр дэлгэцийн дээд хэсэгт)
export const greeting = () => {
  const h = new Date().getHours();
  if (h < 5) return 'Сайхан амраарай,';
  if (h < 12) return 'Өглөөний мэнд,';
  if (h < 18) return 'Өдрийн мэнд,';
  return 'Оройн мэнд,';
};

/** «2003-04-12» хэлбэрийг шалгана */
// Огноо зөв эсэхийг 3 шатлалаар шалгана; буруу бол null буцаана
export function parseBirthDate(s: string): Date | null {
  // 1) Хэлбэр: regex — 4 цифр-2 цифр-2 цифр
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  // 2) Бодит огноо мөн эсэх: 2-30 гэвэл JS 3-2 болгодог тул буцааж харьцуулна
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  // 3) Боломжит хүрээ: 1920 оноос хойш, ирээдүй биш
  if (y < 1920 || date > new Date()) return null;
  return date;
}

/** Бичих явцад 20030412 → 2003-04-12 болгоно */
// Хэрэглэгч бичих явцад зураасыг автоматаар нэмнэ; replace(/\D/g,'') нь цифр бусыг арилгана
export function maskDate(input: string) {
  const digits = input.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

/** Үнийн тооцоо — өгөгдлийн сангийн trigger-тэй ижил дүрэм (зөвхөн харуулах зориулалттай) */
// Асуултын тоо → хөнгөлөлтийн хувь
export const DISCOUNTS: Record<number, number> = { 1: 0, 3: 10, 5: 20 };
// Нийт үнэ = нэгж үнэ × тоо × (100 − хөнгөлөлт) / 100
export const calcTotal = (unit: number, count: number) =>
  Math.round((unit * count * (100 - (DISCOUNTS[count] ?? 0))) / 100);

// Имэйлийн хэлбэр: @ ба цэгтэй, хоосон зайгүй эсэх
export const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
