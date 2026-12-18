/* Посуда · учёт. Заявки из эфиров, воронка менеджеров, склад, финансы.
   Данные хранятся в общей базе артефакта и обновляются у всех в реальном времени. */
{
/* ===== Утилиты ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('ru-RU');
const num = n => (n < 0 ? '−' : '') + nf.format(Math.abs(Math.round(n || 0)));
const tg = n => num(n) + ' ₸';
const mln = n => (n < 0 ? '−' : '') + (Math.abs(n) / 1e6).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' млн ₸';
const tys = n => (n < 0 ? '−' : '') + nf.format(Math.round(Math.abs(n) / 1000)) + ' тыс ₸';
const big = n => Math.abs(n) >= 1e6 ? mln(n) : tg(n);
const sgn = n => (n > 0 ? '+' : n < 0 ? '−' : '') + nf.format(Math.abs(Math.round(n))) + '%';
const pc = n => isFinite(n) ? (Math.round(n * 10) / 10).toLocaleString('ru-RU') + '%' : '—';
const FMT = { num, tg, mln, tys, big, pct: sgn, p: pc, sht: n => num(n) + ' шт' };
const plw = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const sum = a => a.reduce((x, y) => x + y, 0);
const pad = n => String(n).padStart(2, '0');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/* Даты: ключ дня YYYY-MM-DD по местному времени */
const dk = (t = new Date()) => `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
const pD = k => new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10));
const addD = (k, n) => { const t = pD(k); t.setDate(t.getDate() + n); return dk(t); };
const dim = k => new Date(+k.slice(0, 4), +k.slice(5, 7), 0).getDate();
const mk1 = k => k.slice(0, 8) + '01';
const hm = () => { const t = new Date(); return `${pad(t.getHours())}:${pad(t.getMinutes())}`; };
const TODAY = () => dk();
const MG = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MN = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const MS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const WD = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WDL = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
const wd = k => WD[(pD(k).getDay() + 6) % 7];
const dL = k => `${+k.slice(8)} ${MG[+k.slice(5, 7) - 1]}`;
const dS = k => k === TODAY() ? 'сегодня' : k === addD(TODAY(), -1) ? 'вчера' : `${+k.slice(8)} ${MS[+k.slice(5, 7) - 1]}`;
const mL = m => `${MN[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
const range = (a, b) => { const r = []; for (let k = a; k <= b; k = addD(k, 1)) r.push(k); return r; };

/* ===== Иконки ===== */
const I = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
  pack: '<path d="M16.5 9.4 7.55 4.24"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96 12 12.01l8.73-5.05M12 22.08V12"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  cog: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  minus: '<path d="M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
  alert: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/>',
  cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  live: '<circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2 2h3l2.7 12.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  note: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  pot: '<path d="M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3Z"/><path d="M2 12h3M19 12h3M4 8.5h16M12 5.5v3"/>',
  pan: '<circle cx="9" cy="12" r="6.5"/><circle cx="9" cy="12" r="3"/><path d="M15.5 12H22"/>',
  kazan: '<path d="M3 10h18a9 9 0 0 1-18 0Z"/><path d="M7.5 10V8.5a4.5 4.5 0 0 1 9 0V10M12 4V3"/>',
  knife: '<path d="M19 3 5 17l2 2c5-2 9-6 12-11Z"/><path d="m5 17-2 4 4-2"/>',
  plate: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>',
  cup: '<path d="M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H16M3 21h16"/>',
  jar: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M2 6h20v3H2ZM8 13h8"/>',
  spoon: '<path d="M7 3c1.7 0 3 1.8 3 4s-1.3 4-3 4-3-1.8-3-4 1.3-4 3-4ZM7 11v10M17 11v10M14 3v5a3 3 0 0 0 6 0V3M17 3v8"/>'
};
const PICONS = [['pot', 'Кастрюля'], ['pan', 'Сковорода'], ['kazan', 'Казан'], ['knife', 'Ножи'], ['plate', 'Тарелки'], ['cup', 'Чашки'], ['jar', 'Контейнеры'], ['spoon', 'Приборы'], ['box', 'Другое']];
const ic = (n, s = 18) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || I.box}</svg>`;

/* ===== Справочники, которые не меняются ===== */
/* Этапы заказа. 0–2 ведёт менеджер, 3–5 — склад. */
const STG = {
  0: { t: 'Новые заявки', s: 'имя и телефон из эфира', c: 'info' },
  1: { t: 'В работе', s: 'менеджер связался, обсуждают', c: 'info' },
  2: { t: 'Ждут оплату', s: 'заказ оформлен, оплаты ещё нет', c: 'warn' },
  3: { t: 'Передан на склад', s: 'склад получил уведомление', c: 'warn' },
  4: { t: 'Собирается', s: 'упаковка по карточке', c: 'warn' },
  5: { t: 'Отправлен', s: 'в пути к клиенту', c: 'info' },
  6: { t: 'Доставлен', s: 'клиент получил', c: 'good' },
  9: { t: 'Отказ', s: '', c: 'bad' }
};
const REASONS = ['Не берёт трубку', 'Дорого', 'Передумал(а)', 'Купил(а) у другого продавца', 'Не устроила доставка', 'Нет нужного товара', 'Повторная заявка, дубль', 'Другое'];
const PAYS = ['Kaspi перевод', 'Наложенный платёж', 'Наличные курьеру', 'Карта / терминал'];
const PAYSH = { 'Kaspi перевод': 'Kaspi', 'Наложенный платёж': 'наложка', 'Наличные курьеру': 'наличные', 'Карта / терминал': 'карта' };
const SVC = ['Курьер по городу', 'Транспортная компания', 'Казпочта', 'Самовывоз'];
/* Статьи расходов. pnl: попадает в прибыль дня. Аренда, зарплата и упаковка уже распределены по дням — платёж идёт в выплаты. */
const CATS = [
  ['Продвижение эфиров', 1], ['Бензин и транспорт', 1], ['Связь и сервисы', 1], ['Премии', 1], ['Ремонт и хозтовары', 1], ['Прочее', 1],
  ['Аренда', 0], ['Зарплата и аванс', 0], ['Упаковка: коробки, плёнка', 0]
];
const PNL = Object.fromEntries(CATS);
const ROLES = { mgr: 'Менеджер', wh: 'Склад', host: 'Ведущая эфиров', other: 'Другое' };
const DEF = { staff: [], cities: [], rent: 0, ck: 0.95, pack: 600, plan: 0, sups: [], live: [] };

/* ===== Данные ===== */
const COLS = ['products', 'orders', 'purchases', 'expenses', 'adjust', 'history', 'months', 'access', 'requests'];
const D = Object.fromEntries(COLS.map(c => [c, {}]));
D.settings = null;
let db = null, U = null, VER = 0;
const ME = { id: null, owner: false, name: '' };
const got = new Set();               // какие коллекции уже пришли с сервера
const M = {};
const memo = (k, f) => (M[k] && M[k].v === VER) ? M[k].r : (M[k] = { v: VER, r: f() }).r;
const ent = c => memo('e' + c, () => Object.entries(D[c]).map(([k, v]) => ({ ...v, _k: k })));

const SET = () => ({ ...DEF, ...(D.settings || {}) });
const STAFF = () => SET().staff.filter(s => !s.off);
const who = id => SET().staff.find(s => s.id === id) || { id, n: '—', role: '' };
const fn = s => (s.n || '—').split(' ')[0];
const ini = s => (s.n || '?').split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const MGR = () => STAFF().filter(s => s.role === 'mgr');
const WHS = () => STAFF().filter(s => s.role === 'wh');
const cmr = id => (who(id).cm || 0) / 100;
const salM = () => sum(STAFF().map(s => +s.sal || 0));
const PR = () => memo('pr', () => ent('products').filter(p => !p.off).map(p => ({ ...p, id: p._k })).sort((a, b) => (a.ord || 0) - (b.ord || 0) || a.n.localeCompare(b.n)));
const prod = id => D.products[id] ? { ...D.products[id], id } : { id, n: 'Набор удалён', p: 0, b: 0, st: 0, i: 'box', art: '' };
const DLV = c => (SET().cities.find(x => x.n === c) || {}).c || 0;
const ORD = () => ent('orders');
const its = o => o.items || [];
const itxt = o => its(o).map(x => `${prod(x.it).n} × ${x.q}`).join(', ');
const qty = o => sum(its(o).map(x => x.q));

/* ===== Кто смотрит ===== */
const S = { s: '', mf: 'all', oq: '', sf: 'all', sq: '', mvf: 'all', per: (() => { try { return localStorage.getItem('per') || 'today'; } catch { return 'today'; } })(), chart: 'days', as: (() => { try { return localStorage.getItem('as') || ''; } catch { return ''; } })(), all: {}, load: 'wait' };
/* Демо-режим: гость без доступа пробует систему за любую роль, его изменения живут только у него в браузере */
const hasAcc = () => !!(ME.id && D.access[ME.id] && D.access[ME.id].staff);
const G = () => !ME.owner && !!S.guest && !!SET().demo && !hasAcc();
const SB = {};          // песочница гостя: путь → документ (null — удалён)
function role() {
  if (G()) {
    if (S.as) { const s = who(S.as); if (s.role) return { r: s.role, id: s.id, as: true }; }
    return { r: 'owner', id: null };
  }
  if (ME.owner) {
    if (S.as) { const s = who(S.as); if (s.role) return { r: s.role, id: s.id, as: true }; }
    return { r: 'owner', id: null };
  }
  const a = ME.id && D.access[ME.id];
  if (a && a.staff) { const s = who(a.staff); if (s.role && !s.off) return { r: s.role === 'host' || s.role === 'other' ? 'mgr' : s.role, id: s.id }; }
  return null;
}
const R = () => role() || { r: 'none' };
const isO = () => R().r === 'owner';
const myName = () => isO() ? 'Владелец' : fn(who(R().id));

/* ===== Расчёты ===== */
function idx() {
  return memo('idx', () => {
    const days = {};
    const g = k => days[k] || (days[k] = { k, L: 0, conf: 0, ord: 0, rev: 0, cogs: 0, dl: 0, cm: 0, ad: 0, ex: 0, ref: 0, pu: 0, it: {}, iv: {}, ic: {}, inq: {}, adq: {}, mg: {}, pkr: {}, rs: {} });
    const mg = (x, m) => x.mg[m] || (x.mg[m] = { L: 0, conf: 0, ord: 0, rev: 0, cm: 0, ref: 0 });
    const add = (a, b) => { for (const [k, v] of Object.entries(b || {})) a[k] = (a[k] || 0) + v; };
    for (const h of ent('history')) {
      const x = g(h._k);
      for (const f of ['L', 'conf', 'ord', 'rev', 'cogs', 'dl', 'cm', 'ad', 'ex', 'ref', 'pu']) x[f] += h[f] || 0;
      add(x.it, h.it); add(x.pkr, h.pk); add(x.rs, h.rs); add(x.inq, h.iq);
      { const e = Object.entries(h.it || {}), lr = sum(e.map(([i, q]) => q * (prod(i).p || 0))), lc = sum(e.map(([i, q]) => q * (prod(i).b || 0)));
        for (const [i, q] of e) { x.iv[i] = (x.iv[i] || 0) + (lr ? q * (prod(i).p || 0) * (h.rev || 0) / lr : 0); x.ic[i] = (x.ic[i] || 0) + (lc ? q * (prod(i).b || 0) * (h.cogs || 0) / lc : 0); } }
      for (const [m, v] of Object.entries(h.mg || {})) { const y = mg(x, m); y.L += v.L || 0; y.ord += v.ord || 0; y.conf += v.ord || 0; y.rev += v.rev || 0; y.cm += (v.rev || 0) * cmr(m); y.ref += v.ref || 0; }
    }
    for (const o of ORD()) {
      if (o.day) { const x = g(o.day); x.L++; mg(x, o.m).L++; }
      if (o.cd) { const c = g(o.cd); c.conf++; mg(c, o.m).conf++; }
      if (o.st === 9) { const r = g(o.rd || o.day); r.ref++; r.rs[o.why || 'Другое'] = (r.rs[o.why || 'Другое'] || 0) + 1; mg(r, o.m).ref++; }
      if (o.sd) {
        const s = g(o.sd), c = (o.sum || 0) * cmr(o.m), y = mg(s, o.m);
        s.ord++; s.rev += o.sum || 0; s.dl += o.dl || 0; s.cm += c; y.ord++; y.rev += o.sum || 0; y.cm += c;
        const lr = sum(its(o).map(x => x.q * (prod(x.it).p || 0)));
        for (const x of its(o)) { const c = (x.b ?? prod(x.it).b) * x.q; s.cogs += c; s.it[x.it] = (s.it[x.it] || 0) + x.q; s.ic[x.it] = (s.ic[x.it] || 0) + c; s.iv[x.it] = (s.iv[x.it] || 0) + (lr ? x.q * (prod(x.it).p || 0) * (o.sum || 0) / lr : 0); }
        if (o.pk) s.pkr[o.pk] = (s.pkr[o.pk] || 0) + 1;
      }
    }
    for (const p of ent('purchases')) if (p.d) { const x = g(p.d); x.pu += (p.q || 0) * (p.b || 0); x.inq[p.it] = (x.inq[p.it] || 0) + (p.q || 0); }
    for (const a of ent('adjust')) if (a.d && a.it) { const x = g(a.d); x.adq[a.it] = (x.adq[a.it] || 0) + (a.q || 0); }
    for (const e of ent('expenses')) if (PNL[e.c]) { const x = g(e.d); if (e.c === 'Продвижение эфиров') x.ad += e.v; else x.ex += e.v; }
    return days;
  });
}
const EMPTY = k => ({ k, L: 0, conf: 0, ord: 0, rev: 0, cogs: 0, dl: 0, cm: 0, ad: 0, ex: 0, ref: 0, pu: 0, it: {}, iv: {}, ic: {}, inq: {}, adq: {}, mg: {}, pkr: {}, rs: {} });
function dayX(k) {
  const x = idx()[k] || EMPTY(k), s = SET(), n = dim(k);
  const ck = x.rev * (s.ck || 0) / 100, pk = x.ord * (s.pack || 0), sal = salM() / n, rent = (s.rent || 0) / n;
  const net = x.rev - x.cogs - x.dl - x.cm - ck - pk - x.ad - x.ex - sal - rent;
  return { ...x, ck, pk, sal, rent, net, exp: x.rev - net };
}
const KEYS = ['L', 'conf', 'ord', 'rev', 'cogs', 'dl', 'cm', 'ad', 'ex', 'ref', 'pu', 'ck', 'pk', 'sal', 'rent', 'net', 'exp'];
function tot(a, b) {
  const t = Object.fromEntries(KEYS.map(k => [k, 0])); t.it = {}; t.iv = {}; t.ic = {}; t.inq = {}; t.adq = {}; t.mg = {}; t.pk2 = {}; t.rs = {}; t.days = [];
  for (const k of range(a, b)) {
    const x = dayX(k); t.days.push(x);
    KEYS.forEach(f => t[f] += x[f]);
    for (const f of ['it', 'iv', 'ic', 'inq', 'adq']) for (const [i, v] of Object.entries(x[f])) t[f][i] = (t[f][i] || 0) + v;
    for (const [i, v] of Object.entries(x.pkr)) t.pk2[i] = (t.pk2[i] || 0) + v;
    for (const [i, v] of Object.entries(x.rs)) t.rs[i] = (t.rs[i] || 0) + v;
    for (const [m, v] of Object.entries(x.mg)) { const y = t.mg[m] || (t.mg[m] = { L: 0, conf: 0, ord: 0, rev: 0, cm: 0, ref: 0 }); for (const f in y) y[f] += v[f] || 0; }
  }
  return t;
}
/* Какая часть рабочего дня (10:00–22:00) уже прошла — для прогноза */
const dayPart = () => { const t = new Date(), h = t.getHours() + t.getMinutes() / 60; return Math.min(1, Math.max(.08, (h - 10) / 12)); };
const fcMonth = () => { const t = TODAY(), T = tot(mk1(t), addD(t, -1)), d = dayX(t), n = +t.slice(8); return (T.rev + d.rev / dayPart()) / n * dim(t); };
const EXL = [['cogs', 'Закуп проданного товара'], ['dl', 'Доставка'], ['sal', 'Зарплаты (оклады)'], ['ad', 'Продвижение эфиров'], ['rent', 'Аренда'], ['cm', 'Комиссии менеджерам'], ['pk', 'Упаковка'], ['ck', 'Комиссия Kaspi / банка'], ['ex', 'Бензин, связь, прочее']];

/* Склад */
const reserved = id => memo('res', () => { const r = {}; for (const o of ORD()) if (o.st === 3 || o.st === 4 || o.st === 2) for (const x of its(o)) r[x.it] = (r[x.it] || 0) + x.q; return r; })[id] || 0;
const free = p => (p.st || 0) - reserved(p.id);
const s7 = id => memo('s7', () => tot(addD(TODAY(), -6), TODAY()).it)[id] || 0;
const cover = p => s7(p.id) ? Math.floor(free(p) / (s7(p.id) / 7)) : 99;
const stState = p => free(p) <= 0 ? ['Нет в наличии', 'bad'] : cover(p) <= 5 ? ['Заканчивается', 'warn'] : ['В наличии', 'good'];
const lowList = () => PR().filter(p => free(p) <= 0 || cover(p) <= 5).sort((a, b) => cover(a) - cover(b));
const queue = () => ORD().filter(o => o.st === 3 || o.st === 4).sort((a, b) => (a.cd + (a.ct || '')) > (b.cd + (b.ct || '')) ? 1 : -1);
const mine = o => isO() || R().r === 'wh' || o.m === R().id;
const leadsN = () => ORD().filter(o => o.st === 0 && mine(o)).length;
function moves(from) {
  return memo('mv' + from, () => {
    const a = [];
    ent('purchases').filter(p => p.d >= from).forEach(p => a.push({ d: p.d, t: p.t, k: 'in', it: p.it, q: p.q, w: `Закуп · ${p.sup || ''}`, by: p.who }));
    ORD().filter(o => o.sd >= from).forEach(o => its(o).forEach(x => a.push({ d: o.sd, t: o.shT, k: 'out', it: x.it, q: -x.q, w: `Заказ №${o.no} · ${o.city}`, by: o.pk })));
    ent('adjust').filter(r => r.d >= from).forEach(r => a.push(r));
    return a.sort((x, y) => (y.d + y.t) > (x.d + x.t) ? 1 : -1);
  });
}
/* Оборот товара за период: остаток на начало, приход, продано, возвраты и списания, остаток на конец */
function ledger(a, b) {
  const t = TODAY(), T = tot(a, b), after = b < t ? tot(addD(b, 1), t) : { it: {}, inq: {}, adq: {} };
  return PR().map(p => {
    const id = p.id, sold = T.it[id] || 0, inn = T.inq[id] || 0, adj = T.adq[id] || 0;
    const end = (p.st || 0) - (after.inq[id] || 0) + (after.it[id] || 0) - (after.adq[id] || 0);
    return { p, start: end - inn + sold - adj, inn, sold, adj, end, rev: T.iv[id] || 0, cost: T.ic[id] || 0 };
  });
}
const MVK = { in: ['Приход', 'good', 'cart'], out: ['Отгрузка', 'info', 'truck'], ret: ['Возврат', 'warn', 'undo'], off: ['Списание', 'bad', 'x'], inv: ['Инвентаризация', 'info', 'note'] };

/* Периоды */
function per(p = S.per) {
  const t = TODAY(), last = n => { const a = addD(t, -(n - 1)); return { a, b: t, l: `${n} дней`, ll: `${dL(a)} — ${dL(t)}`, n }; };
  if (p === 'today') return { a: t, b: t, l: 'Сегодня', ll: `сегодня, ${dL(t)}`, one: 1 };
  if (p === 'yest') { const y = addD(t, -1); return { a: y, b: y, l: 'Вчера', ll: `вчера, ${dL(y)}`, one: 1 }; }
  if (p === '7' || p === '14' || p === '30') return last(+p);
  if (p === 'month') return { a: mk1(t), b: t, l: 'Этот месяц', ll: `${+t.slice(8) === 1 ? dL(t) : '1–' + dL(t)}`, m: t.slice(0, 7) };
  if (p === 'pm') { const d = new Date(+t.slice(0, 4), +t.slice(5, 7) - 2, 1); return per('m:' + dk(d).slice(0, 7)); }
  if (p.startsWith('m:')) { const m = p.slice(2), a = m + '-01', e = m + '-' + pad(dim(a)); return { a, b: e < t ? e : t, l: mL(m), ll: mL(m).toLowerCase(), m }; }
  if (p.startsWith('r:')) {
    let [a, b] = p.slice(2).split(':'); if (!a || !b) return per('today');
    if (a > b) [a, b] = [b, a]; if (b > t) b = t; if (a > t) a = t;
    const n = range(a, b).length;
    return a === b ? { a, b, l: dL(a), ll: `${dS(a) === 'сегодня' || dS(a) === 'вчера' ? dS(a) + ', ' : ''}${dL(a)}`, one: 1 } : { a, b, l: `${dL(a)} — ${dL(b)}`, ll: `${dL(a)} — ${dL(b)}, ${n} ${plw(n, 'день', 'дня', 'дней')}` };
  }
  return per('today');
}
const setPer = p => { S.per = p; try { localStorage.setItem('per', p); } catch {} render(false); };
const prevPer = P => { const n = range(P.a, P.b).length; return { a: addD(P.a, -n), b: addD(P.a, -1) }; };
const hasDays = (a, b) => Object.keys(idx()).some(k => k >= a && k <= b);
/* С чем сравнивать период: для месяца — те же дни прошлого месяца (или его итог из архива пропорционально) */
function cmpPer(P) {
  if (P.m) {
    const d = new Date(+P.m.slice(0, 4), +P.m.slice(5, 7) - 2, 1), m2 = dk(d).slice(0, 7), a2 = m2 + '-01', n = range(P.a, P.b).length, N2 = dim(a2), b2 = m2 + '-' + pad(Math.min(n, N2));
    if (hasDays(a2, b2)) return { ...tot(a2, b2), has: 1 };
    const x = D.months[m2]; if (x) return { rev: x.rev * Math.min(n, N2) / N2, net: x.net * Math.min(n, N2) / N2, ord: 0, has: 1 };
    return { has: 0 };
  }
  const q = prevPer(P), I = idx(), ks = range(q.a, q.b), got = ks.filter(k => I[k] && (I[k].rev || I[k].L)).length;
  return got >= ks.length * 0.8 ? { ...tot(q.a, q.b), has: 1 } : { has: 0 };
}
const monthsList = () => {
  const t = TODAY(), set = new Set(Object.keys(D.months));
  for (const k of Object.keys(idx())) set.add(k.slice(0, 7));
  return [...set].filter(m => m < t.slice(0, 7)).sort().reverse();
};
/* Итоги месяца: подробно, если есть дни; иначе только итог из архива */
function monthTot(m) {
  const a = m + '-01', t = TODAY(), b = m === t.slice(0, 7) ? t : m + '-' + pad(dim(a));
  const hasDays = Object.keys(idx()).some(k => k.startsWith(m));
  if (hasDays) { const T = tot(a, b); return { m, rev: T.rev, net: T.net, ord: T.ord, full: 1 }; }
  const x = D.months[m]; return x ? { m, rev: x.rev, net: x.net, ord: x.ord || 0 } : null;
}

/* ===== Мелкие компоненты ===== */
const LAST = {};
const kpi = (l, v, f, s, cls = '', extra = '') =>
  `<div class="card kpi ${cls}"><div class="l"><span>${l}</span>${extra}</div><div class="v" data-n="${v}" data-f="${f}" data-k="${S.s}${l}">${FMT[f](v)}</div><div class="s">${s}</div></div>`;
const badge = (t, c = '', dot = true) => `<span class="badge ${c}${dot ? ' dot' : ''}">${t}</span>`;
const delta = (a, b, inv) => { if (!b) return ''; const d = (a / b - 1) * 100; return badge(sgn(d), (inv ? d < 0 : d >= 0) ? 'good' : 'bad', false); };
const chip = (on, act, arg, t) => `<button class="chip${on ? ' on' : ''}" data-act="${act}" data-arg="${esc(arg)}">${t}</button>`;
const pi = (p, s = '') => `<span class="pi ${s}">${ic(p.i, s ? 17 : 20)}</span>`;
const prd = p => `<div class="prd">${pi(p)}<div class="nm"><b>${esc(p.n)}</b><span>${esc(p.art || '')}${p.pcs ? ` · ${p.pcs} ${plw(p.pcs, 'предмет', 'предмета', 'предметов')}` : ''}</span></div></div>`;
const lead = (h, p, acts, kp, bar = '') => `<section class="lead"><div class="ph"><div><h1>${h}</h1><p>${p}</p></div><div class="pa"><button class="btn ghost tshow" data-act="tour" data-arg="here" title="Видеоинструкция по этому разделу">${PLAY_I}<span>Показать</span></button>${acts}</div></div>${bar ? `<div class="tools">${bar}</div>` : ''}${kp ? `<div class="grid k5">${kp}</div>` : ''}</section>`;
const funnel = steps => {
  const mx = steps[0].v || 1;
  return `<div class="fn">${steps.map((s, i) => `<div class="fr"><div class="t"><span>${s.l}</span><b>${num(s.v)}</b></div><div class="trk"><i style="width:${Math.max(2, s.v / mx * 100)}%;--d:${i};opacity:${1 - i * 0.16}"></i></div>${i ? `<div class="cv">${steps[i - 1].v ? pc(s.v / steps[i - 1].v * 100) : 0} от предыдущего шага</div>` : ''}</div>`).join('')}</div>`;
};
const ring = (p, sz = 46) => { const r = 18, C = 2 * Math.PI * r; return `<svg class="ring" width="${sz}" height="${sz}" viewBox="0 0 46 46" aria-hidden="true"><circle class="bg" cx="23" cy="23" r="${r}" fill="none" stroke-width="5"/><circle class="fg" cx="23" cy="23" r="${r}" fill="none" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C * Math.min(p || 0, 100) / 100} ${C}" transform="rotate(-90 23 23)"/><text x="23" y="27" text-anchor="middle">${Math.round(p || 0)}%</text></svg>`; };
const hbars = (rows, max) => rows.length ? `<div class="hb">${rows.map((r, i) => `<div class="hr"><span class="n">${r.l}</span><div class="trk"><i style="width:${Math.max(1.5, r.v / (max || 1) * 100)}%;--d:${i};${r.c ? 'background:' + r.c : ''}"></i></div><span class="val">${r.f ? r.f(r.v) : tg(r.v)}${r.s ? `<small>${r.s}</small>` : ''}</span></div>`).join('')}</div>` : '<p class="sub">Пока нет данных</p>';
const legend = () => `<div class="lg"><span><i style="background:var(--c-rev)"></i>Выручка</span><span><i style="background:var(--c-prof)"></i>Чистая прибыль</span><span><i style="border:1px dashed var(--mute)"></i>Прогноз</span></div>`;
const stB = o => badge(STG[o.st].t, STG[o.st].c);
const empty = (t, s, i = 'check') => `<div class="li"><div class="ico good">${ic(i, 18)}</div><div class="tx"><b>${t}</b><span>${s}</span></div></div>`;
const reasonBars = rs => { const a = Object.entries(rs).map(([l, v]) => ({ l: esc(l), v, f: num })).sort((x, y) => y.v - x.v); const t = sum(a.map(x => x.v)); a.forEach(x => x.s = pc(x.v / t * 100)); return hbars(a, a[0]?.v); };
const perChips = () => { const P = per(), t = TODAY(), cu = S.per.startsWith('r:');
  return `<div class="pbar"><div class="chips">${[['today', 'Сегодня'], ['yest', 'Вчера'], ['7', '7 дней'], ['14', '14 дней'], ['30', '30 дней'], ['month', 'Этот месяц'], ['pm', 'Прошлый месяц']].map(([k, l]) => chip(S.per === k, 'per', k, l)).join('')}</div>
  <div class="dr${cu ? ' on' : ''}"><span>${ic('cal', 15)}${cu ? 'Свои даты' : 'Свои даты:'}</span><label>с <input type="date" data-chg="pfrom" value="${P.a}" max="${t}" aria-label="Начало периода"></label><label>по <input type="date" data-chg="pto" value="${P.b}" max="${t}" aria-label="Конец периода"></label></div>
  ${monthsList().length ? `<label class="selc"><select data-chg="per" aria-label="Другой месяц"><option value="">Месяц…</option>${monthsList().map(m => `<option value="m:${m}"${S.per === 'm:' + m ? ' selected' : ''}>${mL(m)}</option>`).join('')}</select></label>` : ''}</div>`; };

/* ===== Разделы ===== */
const VIEWS = {
  /* --- Обзор владельца --- */
  dash() {
    const t = TODAY(), P = per(), T = tot(P.a, P.b), TP = cmpPer(P), isT = P.a === t && P.b === t, part = dayPart();
    const q = queue().length, nl = ORD().filter(o => o.st === 0).length, n = range(P.a, P.b).length;
    const ex = EXL.map(([k, l]) => ({ l, v: T[k], s: T.exp ? pc(T[k] / T.exp * 100) : '' })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
    const best = MGR().map(m => ({ m, ...(T.mg[m.id] || { conf: 0, rev: 0, L: 0, ref: 0 }), w: ORD().filter(x => x.m === m.id && x.st <= 2).length })).sort((a, b) => b.rev - a.rev);
    const cmpL = P.m ? 'к тем же дням прошлого месяца' : isT ? 'сравнение со вчера на это же время' : P.one ? 'к предыдущему дню' : `к предыдущим ${n} ${plw(n, 'дню', 'дням', 'дням')}`;
    const dlt = (k, inv) => !TP.has || (isT && k === 'net') ? '' : delta(T[k], TP[k] * (isT && k !== 'exp' ? part : 1), inv);
    const roi = T.exp ? T.net / T.exp * 100 : 0, roas = T.ad ? T.rev / T.ad : 0, cpl = T.L ? T.ad / T.L : 0, cps = T.ord ? T.ad / T.ord : 0, conv = T.L ? T.conf / T.L * 100 : 0;
    const h = isT ? (T.net >= 0 ? `Сегодня ${tys(T.net)} чистыми` : `Сегодня пока минус ${tys(-T.net)}`) : (T.net >= 0 ? `${P.l}: ${big(T.net)} чистыми` : `${P.l}: минус ${big(-T.net)}`);
    const wdn = WDL[(new Date().getDay() + 6) % 7];
    const sub = isT
      ? `${wdn[0].toUpperCase() + wdn.slice(1)}, ${dL(t)}, ${hm()}. Отправлено ${T.ord} ${plw(T.ord, 'заказ', 'заказа', 'заказов')} на ${tg(T.rev)}, заявок ${T.L}, на складе в работе ещё ${q}, новых заявок без звонка — ${nl}.`
      : `${P.ll[0].toUpperCase() + P.ll.slice(1)}. Выручка ${big(T.rev)}, все расходы ${big(T.exp)}, ${T.ord} ${plw(T.ord, 'заказ', 'заказа', 'заказов')} отправлено, ${T.L} ${plw(T.L, 'заявка', 'заявки', 'заявок')}.`;
    return lead(h, sub, `<button class="btn ghost" data-act="go" data-arg="orders">${ic('live', 16)}Воронка</button><button class="btn" data-act="go" data-arg="money">${ic('wallet', 16)}Финансы</button>`, 
      kpi('Чистая прибыль', T.net, 'big', `рентабельность ${pc(T.rev ? T.net / T.rev * 100 : 0)}${TP.has && !isT ? ' · ' + cmpL : ''}`, 'hero', dlt('net')) +
      kpi('Выручка', T.rev, 'big', isT ? `прогноз на день ${tys(T.rev / part)}${TP.has ? ' · ' + cmpL : ''}` : `в среднем ${tys(T.rev / n)} в день`, '', dlt('rev')) +
      kpi('Расходы', T.exp, 'big', `закуп проданного ${tys(T.cogs)} · прочее ${tys(T.exp - T.cogs)}`, '', dlt('exp', 1)) +
      kpi('Отправлено заказов', T.ord, 'num', `${num(sum(Object.values(T.it)))} шт товара · средний чек ${tg(T.ord ? T.rev / T.ord : 0)}`, '', dlt('ord')) +
      kpi('Заявок', T.L, 'num', `на склад ${T.conf} · отказов ${T.ref} · конверсия ${pc(conv)}`, '', dlt('L')), perChips()) + `
    <div class="grid g21">
      <div class="card"><div class="ch"><div><h3>Выручка и чистая прибыль по дням</h3><div class="sub">${P.one ? `14 дней до ${dL(P.b)}, выбранный день выделен` : P.ll} · наведите на столбец, чтобы увидеть расходы дня</div></div>${legend()}</div>
        <div class="sums"><div>Выручка<b>${big(T.rev)}</b></div><div>Чистая прибыль<b>${big(T.net)}</b></div>${P.m === t.slice(0, 7) ? `<div>Прогноз на месяц<b>${big(fcMonth())}</b></div>` : `<div>Средняя прибыль в день<b>${big(T.net / n)}</b></div>`}${SET().plan && P.m ? `<div>План месяца<b>${big(SET().plan)}</b></div>` : ''}</div>
        <svg class="chart" data-chart="dash" style="height:270px" role="img" aria-label="Выручка и прибыль по дням"></svg></div>
      <div class="card"><div class="ch"><div><h3>Окупаемость</h3><div class="sub">${P.ll}</div></div>${ring(Math.max(0, roi))}</div>
        <div class="facts f2" style="margin-top:4px">
          <div>Окупаемость расходов<b class="${roi >= 0 ? 'good-t' : 'bad-t'}">${pc(roi)}</b><small>на 1 ₸ расходов — ${(T.exp ? T.net / T.exp : 0).toFixed(2).replace('.', ',')} ₸ прибыли</small></div>
          <div>Окупаемость эфиров<b>${roas ? roas.toFixed(1).replace('.', ',') + '×' : '—'}</b><small>выручки на 1 ₸ продвижения</small></div>
          <div>Стоимость заявки<b>${cpl ? tg(cpl) : '—'}</b><small>продвижение ${tys(T.ad)} / ${T.L} ${plw(T.L, 'заявка', 'заявки', 'заявок')}</small></div>
          <div>Стоимость продажи<b>${cps ? tg(cps) : '—'}</b><small>продвижения на 1 отправленный заказ</small></div>
          <div>Валовая маржа<b>${pc(T.rev ? (T.rev - T.cogs) / T.rev * 100 : 0)}</b><small>выручка минус закуп проданного</small></div>
          <div>Закуплено товара<b>${big(T.pu)}</b><small>оплачено поставщикам, ушло на склад</small></div>
        </div></div>
    </div>
    <div class="grid g3">
      <div class="card"><div class="ch"><div><h3>Куда ушли деньги</h3><div class="sub">Все расходы: ${tg(T.exp)}</div></div><a class="lnk" href="#money">Финансы ${ic('arrow', 14)}</a></div>
        ${hbars(ex, ex[0]?.v)}
        <div class="li" style="margin-top:8px"><div class="tx"><b>Чистая прибыль</b><span>выручка ${tg(T.rev)} минус все расходы</span></div><div class="am ${T.net >= 0 ? 'good-t' : 'bad-t'}">${tg(T.net)}</div></div></div>
      <div class="card"><div class="ch"><div><h3>Эфиры → заказы</h3><div class="sub">Воронка всех менеджеров за период</div></div></div>
        ${funnel([{ l: 'Заявок оставили', v: T.L }, { l: 'Оплатили и переданы на склад', v: T.conf }, { l: 'Отправлено клиентам', v: T.ord }])}
        <div class="ch" style="margin:18px 0 10px"><h3>Причины отказов</h3><span class="sub">${T.ref} ${plw(T.ref, 'отказ', 'отказа', 'отказов')}</span></div>${reasonBars(T.rs)}</div>
      <div class="card"><div class="ch"><div><h3>Менеджеры</h3><div class="sub">Заявки, переданные на склад, отправленная выручка</div></div><a class="lnk" href="#team">Команда ${ic('arrow', 14)}</a></div>
        ${best.map(b => `<div class="li"><span class="av">${ini(b.m)}</span><div class="tx"><b>${esc(fn(b.m))}</b><span>${b.L} ${plw(b.L, 'заявка', 'заявки', 'заявок')} · на склад ${b.conf} · отказов ${b.ref}${b.L ? ` · конверсия ${pc(b.conf / b.L * 100)}` : ''}</span></div><div class="am">${tg(b.rev)}<small>отправлено</small></div></div>`).join('') || '<p class="sub">Добавьте менеджеров в настройках</p>'}</div>
    </div>
    <div class="grid g11">
      <div class="card"><div class="ch"><div><h3>По дням</h3><div class="sub">${P.one ? `7 дней до ${dL(P.b)}` : P.ll} · сколько заработали каждый день</div></div><a class="lnk" href="#money">Подробно ${ic('arrow', 14)}</a></div>
        <div class="scroll"><table class="tbl"><thead><tr><th>День</th><th class="r">Заявок</th><th class="r">Заказов</th><th class="r">Товара</th><th class="r">Выручка</th><th class="r">Расходы</th><th class="r">Чистая прибыль</th></tr></thead><tbody>
        ${(P.one ? range(addD(P.b, -6), P.b).map(dayX) : T.days).slice().reverse().map(x => `<tr class="${x.k === P.a && P.one ? 'now' : ''}"><td style="white-space:nowrap">${dS(x.k)}, ${wd(x.k)}</td><td class="r">${num(x.L)}</td><td class="r">${num(x.ord)}</td><td class="r">${num(sum(Object.values(x.it)))} шт</td><td class="r">${num(x.rev)}</td><td class="r">${num(x.exp)}</td><td class="r"><b class="${x.net >= 0 ? 'good-t' : 'bad-t'}">${num(x.net)}</b></td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><div class="ch"><div><h3>Что продали</h3><div class="sub">${P.ll} · ${num(sum(Object.values(T.it)))} шт на ${big(T.rev)}</div></div><a class="lnk" href="#stock">Склад ${ic('arrow', 14)}</a></div>
        ${Object.entries(T.it).filter(([, q]) => q > 0).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([i, q]) => { const p = prod(i), r = T.iv[i] || 0, c = T.ic[i] || 0; return `<div class="li cl" data-act="prod" data-arg="${i}">${pi(p)}<div class="tx"><b>${esc(p.n)}</b><span>${num(q)} шт · прибыль с продаж ${tg(r - c)}</span></div><div class="am">${tg(r)}<small>выручка</small></div></div>`; }).join('') || empty('За период ничего не продано', 'Отправленные заказы появятся здесь', 'box')}</div>
    </div>
    <div class="grid"><div class="card"><div class="ch"><div><h3>Заканчивается на складе</h3><div class="sub">Свободного остатка на 5 дней продаж и меньше</div></div><a class="lnk" href="#stock">Склад ${ic('arrow', 14)}</a></div>
      <div class="g2l">${lowList().slice(0, 6).map(p => { const f = free(p); return `<div class="li cl" data-act="prod" data-arg="${p.id}">${pi(p)}<div class="tx"><b>${esc(p.n)}</b><span>${f <= 0 ? (f < 0 ? `не хватает ${-f} шт под заказы` : 'нет в наличии') : `свободно ${f} шт · хватит на ${cover(p)} ${plw(cover(p), 'день', 'дня', 'дней')}`}</span></div><button class="mini" data-act="inc" data-arg="${p.id}">${ic('cart', 14)}Закуп</button></div>`; }).join('') || empty('Всего хватает', 'Позиции, которые заканчиваются, появятся здесь')}</div></div></div>`;
  },

  /* --- Воронка: менеджеры ведут заявку до оплаты --- */
  orders() {
    const r = R(), t = TODAY(), me = r.r === 'mgr' ? r.id : null;
    const F = o => !me || o.m === me;
    const cnt = st => ORD().filter(o => o.st === st && F(o)).length;
    const d = dayX(t), my = me ? (d.mg[me] || { L: 0, conf: 0, rev: 0, ref: 0 }) : null;
    const P = per('month'), T = tot(P.a, P.b), mm = me ? (T.mg[me] || { cm: 0, rev: 0, conf: 0, L: 0, ord: 0 }) : null;
    const ref = ORD().filter(o => o.st === 9 && o.rd === t && F(o));
    const kp = me
      ? kpi('Новые заявки', cnt(0), 'num', 'нужно позвонить') + kpi('В работе', cnt(1) + cnt(2), 'num', `обсуждаете ${cnt(1)} · ждут оплату ${cnt(2)}`) +
        kpi('Передано на склад сегодня', my.conf, 'num', `заявок сегодня ${my.L} · отказов ${my.ref}`) +
        kpi(`Продано за ${MN[+t.slice(5, 7) - 1].toLowerCase()}`, mm.rev, 'big', `${mm.ord || 0} ${plw(mm.ord || 0, 'заказ отправлен', 'заказа отправлено', 'заказов отправлено')} · конверсия ${pc(mm.L ? mm.conf / mm.L * 100 : 0)}`) +
        kpi(`Ваша комиссия за ${MN[+t.slice(5, 7) - 1].toLowerCase()}`, mm.cm, 'tg', `${num(cmr(me) * 100)}% от проданного${my.rev ? ` · сегодня +${tg(my.rev * cmr(me))}` : ''}`, 'hero')
      : kpi('Новые заявки', cnt(0), 'num', 'ждут звонка менеджера') + kpi('В работе', cnt(1), 'num', 'менеджеры обсуждают') + kpi('Ждут оплату', cnt(2), 'num', `на ${tg(sum(ORD().filter(o => o.st === 2).map(o => o.sum || 0)))}`) +
        kpi('Передано на склад сегодня', d.conf, 'num', `из ${d.L} ${plw(d.L, 'заявки', 'заявок', 'заявок')} за день`, 'hero') +
        kpi('Отказы сегодня', d.ref, 'num', ref.length ? esc([...new Set(ref.map(o => o.why))].slice(0, 3).join(', ').toLowerCase()) : 'нет');
    return lead(me ? `Ваша воронка, ${esc(fn(who(me)))}` : 'Воронка продаж',
      me ? 'Заявка из эфира → звонок → оформление заказа → оплата. Как только оплата получена, заказ уходит на склад, и склад сразу получает уведомление.'
         : 'Менеджер вносит заявку (имя и телефон), звонит, оформляет заказ и принимает оплату. После этого заказ уходит на склад: там видят карточку и отправляют.',
      `<button class="btn ghost" data-act="new">${ic('note', 16)}Заказ без заявки</button><button class="btn" data-act="lead">${ic('plus', 16)}Новая заявка</button>`, kp) + `
    <div class="tools">${me ? '' : `<div class="chips">${chip(S.mf === 'all', 'mf', 'all', 'Все менеджеры')}${MGR().map(m => chip(S.mf === m.id, 'mf', m.id, esc(fn(m)))).join('')}</div>`}<div class="sp"></div>
      <label class="inp s">${ic('search', 16)}<input id="oq" value="${esc(S.oq)}" placeholder="Имя, телефон, город, № заказа" autocomplete="off" aria-label="Поиск по заказам"></label></div>
    <div class="kb" id="kb">${kanban()}</div>
    <div class="grid g11" style="margin-top:4px">
      <div class="card"><div class="ch"><div><h3>Отказы сегодня</h3><div class="sub">Причину указывает менеджер</div></div></div>${ref.map(o => `<div class="li cl" data-act="ord" data-arg="${o._k}"><div class="ico bad">${ic('x', 18)}</div><div class="tx"><b>${esc(o.n)} · ${esc(o.ph)}</b><span>${esc(o.why)}${o.whyc ? ' — ' + esc(o.whyc) : ''} · ${esc(fn(who(o.m)))}</span></div><div class="am">${o.want ? esc(prod(o.want).n) : ''}</div></div>`).join('') || empty('Отказов сегодня нет', 'Хороший день')}</div>
      <div class="card"><div class="ch"><div><h3>Причины отказов за месяц</h3><div class="sub">${me ? 'Ваши отказы' : 'Все менеджеры'}</div></div></div>${reasonBars(me ? Object.fromEntries(Object.entries(groupR(P, me))) : T.rs)}</div>
    </div>${me ? `
    <div class="card" style="margin-top:14px"><div class="ch"><div><h3>Что есть в наличии</h3><div class="sub">Свободный остаток — за вычетом заказов, которые уже собирает склад</div></div></div>
      <div class="avl">${PR().map(p => { const f = Math.max(0, free(p)), c = f <= 0 ? 'bad' : cover(p) <= 5 ? 'warn' : 'good'; return `<div class="av1">${pi(p, 's')}<span>${esc(p.n)}</span><b class="${c}-t">${f ? f + ' шт' : 'нет'}</b></div>`; }).join('')}</div></div>` : ''}`;
  },

  /* --- Сборка: склад принимает и отправляет --- */
  pack() {
    const t = TODAY(), nw = queue().filter(o => o.st === 3), wk = queue().filter(o => o.st === 4), shT = ORD().filter(o => o.sd === t);
    const lack = queue().filter(o => its(o).some(x => free(prod(x.it)) < 0)).length;
    return lead(nw.length ? `${nw.length} ${plw(nw.length, 'новый заказ', 'новых заказа', 'новых заказов')} на сборку` : 'Новых заказов на сборку нет',
      'Заказ появляется здесь сразу после оплаты. Откройте карточку: в ней адрес, наборы, количество и сумма. Примите заказ, соберите и отметьте отправку с трек-номером.',
      `<button class="btn ghost" data-act="adj">${ic('undo', 16)}Возврат или списание</button><button class="btn" data-act="inc">${ic('cart', 16)}Приход товара</button>`,
      kpi('Новые на сборку', nw.length, 'num', 'ждут, когда склад примет', nw.length ? 'hero' : '') +
      kpi('Собираются', wk.length, 'num', 'приняты в работу') +
      kpi('Отправлено сегодня', shT.length, 'num', `${sum(shT.map(qty))} шт товара`) +
      kpi('Не хватает товара', lack, 'num', lack ? 'в очереди есть заказы без остатка' : 'всё есть на складе') +
      kpi('Наложенным платежом', ORD().filter(o => (o.st === 3 || o.st === 4) && o.pay === 'Наложенный платёж').length, 'num', 'деньги возьмёт служба доставки')
    ) + `
    <div class="kb k3">${[[3, nw, 'Новые на сборку'], [4, wk, 'Собираются'], [5, shT.sort((a, b) => b.shT > a.shT ? 1 : -1), 'Отправлены сегодня']].map(([st, a, h]) => `<div class="col"><h4>${badge(h, STG[st].c)}<small>${a.length}</small></h4><div class="cs">${STG[st].s}</div>${a.map(packCard).join('') || '<div class="more">Пусто</div>'}</div>`).join('')}</div>`;
  },

  /* --- Склад --- */
  stock() {
    const t = TODAY(), P = PR(), canBuy = R().r === 'wh';
    const u = sum(P.map(p => p.st || 0)), cv = sum(P.map(p => (p.st || 0) * p.b)), rv = sum(P.map(p => (p.st || 0) * p.p)), rs = sum(P.map(p => reserved(p.id)));
    const lo = lowList(), out = P.filter(p => free(p) <= 0).length, PP = per(), L = ledger(PP.a, PP.b), o = isO();
    const su = sum(L.map(x => x.sold)), sr = sum(L.map(x => x.rev)), iu = sum(L.map(x => x.inn)), T = tot(PP.a, PP.b);
    return lead(`На складе ${num(u)} шт на ${big(cv)}`,
      `${P.length} ${plw(P.length, 'набор', 'набора', 'наборов')} посуды. По цене продажи это ${big(rv)}. ${lo.length} ${plw(lo.length, 'позиция заканчивается', 'позиции заканчиваются', 'позиций заканчиваются')}, нет в наличии: ${out}.`,
      canBuy ? `<button class="btn ghost" data-act="adj">${ic('undo', 16)}Возврат или списание</button><button class="btn" data-act="inc">${ic('cart', 16)}Приход товара</button>` : '',
      kpi('Остаток на складе', u, 'sht', `${P.length} наименований`) +
      kpi('В закупочных ценах', cv, 'big', 'столько денег лежит на складе', 'hero') +
      kpi('В ценах продажи', rv, 'big', `наценка ${pc((rv / cv - 1) * 100)}`) +
      kpi('В резерве под заказы', rs, 'sht', 'оформлены, ещё не отправлены') +
      kpi(`Продано · ${PP.l.toLowerCase()}`, su, 'sht', `на ${big(sr)} · ${T.ord} ${plw(T.ord, 'заказ', 'заказа', 'заказов')}`) +
      kpi(`Приход · ${PP.l.toLowerCase()}`, iu, 'sht', `закуплено на ${big(T.pu)}`), perChips()
    ) + `
    <div class="tools"><div class="chips">${chip(S.sf === 'all', 'sf', 'all', 'Все наборы')}${chip(S.sf === 'low', 'sf', 'low', `Заканчиваются · ${lo.length}`)}${chip(S.sf === 'out', 'sf', 'out', `Нет в наличии · ${out}`)}</div><div class="sp"></div>
      <label class="inp s">${ic('search', 16)}<input id="sq" value="${esc(S.sq)}" placeholder="Название или артикул" autocomplete="off" aria-label="Поиск по складу"></label></div>
    <div class="card" style="margin-bottom:14px"><div class="scroll"><table class="tbl"><thead><tr><th>Набор</th><th class="r">Остаток</th><th class="r">Резерв</th><th class="r">Свободно</th><th class="r">Продано за 7 дней</th><th class="r">Хватит на</th>${isO() ? '<th class="r">Закуп</th>' : ''}<th class="r">Цена</th>${isO() ? '<th class="r">Маржа</th>' : ''}<th>Статус</th></tr></thead><tbody id="stb">${stockRows()}</tbody></table></div></div>
    <div class="card" style="margin-bottom:14px"><div class="ch"><div><h3>Движение товара</h3><div class="sub">${PP.ll} · остаток на начало + приход − продано ± возвраты и списания = остаток на конец</div></div></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>Набор</th><th class="r">На начало</th><th class="r">Приход</th><th class="r">Продано</th><th class="r">Возвраты, списания</th><th class="r">На конец</th>${o ? '<th class="r">Выручка</th><th class="r">Себестоимость</th><th class="r">Прибыль с продаж</th>' : ''}</tr></thead><tbody>
      ${L.slice().sort((x, y) => y.sold - x.sold).map(x => `<tr class="cl" data-act="prod" data-arg="${x.p.id}"><td>${prd(x.p)}</td><td class="r">${num(x.start)}</td><td class="r">${x.inn ? '<span class="good-t">+' + num(x.inn) + '</span>' : '—'}</td><td class="r">${x.sold ? '<b>−' + num(x.sold) + '</b>' : '—'}</td><td class="r">${x.adj ? (x.adj > 0 ? '+' : '−') + num(Math.abs(x.adj)) : '—'}</td><td class="r"><b>${num(x.end)}</b></td>${o ? `<td class="r">${x.rev ? tg(x.rev) : '—'}</td><td class="r">${x.cost ? tg(x.cost) : '—'}</td><td class="r">${x.rev ? `<span class="good-t">${tg(x.rev - x.cost)}</span>` : '—'}</td>` : ''}</tr>`).join('')}
      <tr class="tot"><td>Итого</td><td class="r">${num(sum(L.map(x => x.start)))}</td><td class="r">+${num(iu)}</td><td class="r">−${num(su)}</td><td class="r">${num(sum(L.map(x => x.adj)))}</td><td class="r">${num(sum(L.map(x => x.end)))}</td>${o ? `<td class="r">${tg(sr)}</td><td class="r">${tg(sum(L.map(x => x.cost)))}</td><td class="r">${tg(sr - sum(L.map(x => x.cost)))}</td>` : ''}</tr></tbody></table></div></div>
    <div class="grid g11">
      <div class="card"><div class="ch"><div><h3>Очередь сборки</h3><div class="sub">Оплаченные заказы, которые ещё не отправлены</div></div><a class="lnk" href="#pack">Сборка ${ic('arrow', 14)}</a></div>${queueList()}</div>
      <div class="card"><div class="ch"><div><h3>Журнал операций</h3><div class="sub">${PP.ll}</div></div><div class="chips">${chip(S.mvf === 'all', 'mvf', 'all', 'Всё')}${['in', 'out', 'ret', 'off'].map(k => chip(S.mvf === k, 'mvf', k, MVK[k][0])).join('')}</div></div>${moveList()}</div>
    </div>`;
  },

  /* --- Финансы --- */
  money() {
    const P = per(), T = tot(P.a, P.b), TP = cmpPer(P), opex = T.exp - T.cogs, s = SET();
    const arch = P.m && !Object.keys(idx()).some(k => k.startsWith(P.m)) ? D.months[P.m] : null;
    const pay = [...ent('purchases').filter(p => p.d >= P.a && p.d <= P.b).map(p => ({ d: p.d, t: p.t, ic: 'cart', c: 'info', b: `Закуп: ${prod(p.it).n} × ${p.q}`, s: `${p.sup || ''} · ${fn(who(p.who))}`, v: p.q * p.b })),
      ...ent('expenses').filter(e => e.d >= P.a && e.d <= P.b).map(e => ({ d: e.d, t: e.t, ic: 'wallet', c: PNL[e.c] ? 'warn' : 'good', b: e.n || e.c, s: e.c + (PNL[e.c] ? '' : ' · уже распределено по дням'), v: e.v, k: e._k }))]
      .sort((a, b) => (b.d + b.t) > (a.d + a.t) ? 1 : -1);
    const puM = T.pu;
    if (arch) return lead(`${P.l}: ${big(arch.net)} чистой прибыли`, `По этому месяцу в системе сохранены только итоги: выручка ${big(arch.rev)}, чистая прибыль ${big(arch.net)}. Подробная разбивка по статьям есть за месяцы, которые велись в системе.`, '',
      kpi('Выручка', arch.rev, 'big', P.ll) + kpi('Расходы', arch.rev - arch.net, 'big', 'все статьи') + kpi('Чистая прибыль', arch.net, 'big', `рентабельность ${pc(arch.net / arch.rev * 100)}`, 'hero'), perChips()) + chartCard(1);
    const st = [['Выручка', T.rev, 'grp'], ['Закуп проданного товара', -T.cogs, 'ind'], ['Валовая прибыль', T.rev - T.cogs, 'grp'], ...EXL.slice(1).map(([k, l]) => [l, -T[k], 'ind']), ['Чистая прибыль', T.net, 'tot']];
    const ex = EXL.map(([k, l]) => ({ l, v: T[k], s: pc(T[k] / T.exp * 100) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
    return lead(`${P.l}: ${big(T.net)} чистой прибыли`,
      `${P.ll[0].toUpperCase() + P.ll.slice(1)}. Выручка ${big(T.rev)}, все расходы ${big(T.exp)}, рентабельность ${pc(T.net / T.rev * 100)}.${S.per === 'month' ? ` Если темп сохранится, месяц закроется с выручкой ${big(fcMonth())}.` : ''}`,
      `<button class="btn ghost" data-act="csv">${ic('copy', 16)}Скопировать отчёт</button><button class="btn" data-act="exp">${ic('plus', 16)}Расход</button>`,
      kpi('Выручка', T.rev, 'big', s.plan && P.m ? `план ${big(s.plan)} · ${pc(T.rev / s.plan * 100)}` : `${T.ord} ${plw(T.ord, 'заказ', 'заказа', 'заказов')} отправлено`, '', TP.has ? delta(T.rev, TP.rev) : '') +
      kpi('Закуп проданного', T.cogs, 'big', `${pc(T.cogs / T.rev * 100)} от выручки`) +
      kpi('Прочие расходы', opex, 'big', 'доставка, зарплаты, аренда, эфиры, комиссии') +
      kpi('Чистая прибыль', T.net, 'big', TP.has ? `${P.m ? 'к тем же дням прошлого месяца' : 'к прошлому периоду'}: ${sgn((T.net / TP.net - 1) * 100)}` : 'сравнить пока не с чем', 'hero', TP.has ? delta(T.net, TP.net) : '') +
      kpi('Оплачено поставщикам', puM, 'big', 'закуп идёт на склад, а не в расход'), perChips()
    ) + `
    ${chartCard()}
    <div class="grid g11">
      <div class="card"><div class="ch"><div><h3>Прибыль и убытки</h3><div class="sub">${P.ll}</div></div></div>
        <table class="tbl"><tbody>${st.map(([l, v, c]) => `<tr class="${c}"><td>${l}</td><td class="r ${c === 'tot' ? (v >= 0 ? 'good-t' : 'bad-t') : ''}">${tg(v)}</td><td class="r sub">${T.rev ? pc(Math.abs(v) / T.rev * 100) : '—'}</td></tr>`).join('')}</tbody></table>
        <p class="sub" style="margin:12px 0 0">Оклады и аренда распределяются по дням месяца, упаковка — ${tg(s.pack)} на заказ, комиссия Kaspi — ${pc(s.ck)} от выручки.</p></div>
      <div class="card"><div class="ch"><div><h3>Структура расходов</h3><div class="sub">Все расходы: ${tg(T.exp)}</div></div></div>${hbars(ex, ex[0]?.v)}</div>
    </div>
    <div class="grid"><div class="card"><div class="ch"><div><h3>По дням</h3><div class="sub">Каждая строка — полный расчёт прибыли дня</div></div></div>
        <div class="scroll"><table class="tbl"><thead><tr><th>День</th><th class="r">Заказов</th><th class="r">Выручка</th><th class="r">Закуп</th><th class="r">Доставка</th><th class="r">Зарплаты и аренда</th><th class="r">Эфиры</th><th class="r">Комиссии</th><th class="r">Прочее</th><th class="r">Чистая</th></tr></thead>
        <tbody>${T.days.slice().reverse().map(x => `<tr class="${x.k === TODAY() ? 'now' : ''}"><td style="white-space:nowrap">${dS(x.k)}, ${wd(x.k)}</td><td class="r">${x.ord}</td><td class="r">${num(x.rev)}</td><td class="r">${num(x.cogs)}</td><td class="r">${num(x.dl)}</td><td class="r">${num(x.sal + x.rent)}</td><td class="r">${num(x.ad)}</td><td class="r">${num(x.cm + x.ck)}</td><td class="r">${num(x.pk + x.ex)}</td><td class="r"><b class="${x.net >= 0 ? 'good-t' : 'bad-t'}">${num(x.net)}</b></td></tr>`).join('')}
        ${T.days.length > 1 ? `<tr class="tot"><td>Итого</td><td class="r">${num(T.ord)}</td><td class="r">${num(T.rev)}</td><td class="r">${num(T.cogs)}</td><td class="r">${num(T.dl)}</td><td class="r">${num(T.sal + T.rent)}</td><td class="r">${num(T.ad)}</td><td class="r">${num(T.cm + T.ck)}</td><td class="r">${num(T.pk + T.ex)}</td><td class="r">${num(T.net)}</td></tr>` : ''}</tbody></table></div></div></div>
    <div class="grid"><div class="card"><div class="ch"><div><h3>Закуп и платежи</h3><div class="sub">${P.ll} · ${pay.length} ${plw(pay.length, 'операция', 'операции', 'операций')}</div></div><button class="mini" data-act="inc">${ic('cart', 14)}Закуп</button></div>
        ${pay.slice(0, S.allPay ? 999 : 10).map(x => `<div class="li"><div class="ico ${x.c}">${ic(x.ic, 18)}</div><div class="tx"><b>${esc(x.b)}</b><span>${dS(x.d)} ${x.t || ''} · ${esc(x.s)}</span></div><div class="am">−${tg(x.v)}</div>${x.k ? `<button class="ib sm" data-act="delexp" data-arg="${x.k}" aria-label="Удалить расход">${ic('trash', 15)}</button>` : ''}</div>`).join('') || '<p class="sub">Операций нет</p>'}
        ${pay.length > 10 ? `<button class="mini" data-act="allpay" style="margin-top:10px">${S.allPay ? 'Свернуть' : `Показать все ${pay.length}`}</button>` : ''}</div></div>`;
  },

  /* --- Команда --- */
  team() {
    const P = per('month'), T = tot(P.a, P.b), t = TODAY(), n = +t.slice(8), N = dim(t);
    const ms = MGR().map(m => { const x = T.mg[m.id] || { L: 0, conf: 0, ord: 0, rev: 0, cm: 0, ref: 0 }; return { m, ...x, conv: x.L ? x.conf / x.L * 100 : 0 }; });
    const best = ms.slice().sort((a, b) => b.conv - a.conv)[0];
    const paid = id => sum(ent('expenses').filter(e => e.c === 'Зарплата и аванс' && e.d >= P.a && e.d <= P.b).map(e => e.to === id ? e.v : e.to === 'all' ? e.v * (who(id).sal || 0) / (salM() || 1) : 0));
    const rows = STAFF().map(s => {
      const st = T.mg[s.id], acc = (s.sal || 0) * n / N, com = st ? st.cm : 0, pk = T.pk2[s.id] || 0;
      const ind = s.role === 'mgr' ? `${st ? st.conf : 0} на склад · ${big(st ? st.rev : 0)}` : s.role === 'wh' ? `отправил ${pk} ${plw(pk, 'заказ', 'заказа', 'заказов')}` : '—';
      const pd = paid(s.id);
      return { s, ind, acc, com, pd, pay: acc + com - pd };
    });
    const L = sum(ms.map(x => x.L)), C = sum(ms.map(x => x.conf)), comT = sum(ms.map(x => x.cm));
    return lead(best && best.L ? `Лучшая конверсия у ${esc(fn(best.m))} — ${pc(best.conv)}` : 'Команда',
      `Конверсия — доля заявок, которые дошли до оплаты и ушли на склад. Комиссия менеджера считается от суммы отправленных заказов, оклад начисляется по дням. ${mL(t.slice(0, 7))}, ${n} из ${N} дней.`,
      `<button class="btn ghost" data-act="go" data-arg="orders">${ic('inbox', 16)}Воронка</button><button class="btn" data-act="exp" data-arg="Зарплата и аванс">${ic('wallet', 16)}Выплата</button>`,
      kpi('Заявок с эфиров', L, 'num', `отказов ${T.ref}`) +
      kpi('Передано на склад', C, 'num', `конверсия ${pc(C / L * 100)}`) +
      kpi('Выручка менеджеров', sum(ms.map(x => x.rev)), 'big', 'по отправленным заказам') +
      kpi('Комиссии менеджерам', comT, 'tg', 'начислено за месяц') +
      kpi('К выплате команде', sum(rows.map(r => r.pay)), 'tg', 'начислено минус выплаченное', 'hero')
    ) + `
    <div class="grid g4">${ms.map(x => `<div class="card"><div class="ch" style="margin-bottom:8px;flex-wrap:nowrap"><div class="prd"><span class="av">${ini(x.m)}</span><div class="nm"><b>${esc(x.m.n)}</b><span>${ROLES[x.m.role]} · ${x.m.cm || 0}%</span></div></div>${ring(x.conv)}</div>
      <div class="facts f2" style="margin-top:6px"><div>Заявок<b>${num(x.L)}</b></div><div>На склад<b>${num(x.conf)}</b></div><div>Отказов<b>${num(x.ref)}</b></div><div>Выручка<b>${big(x.rev)}</b></div><div>Комиссия<b>${tys(x.cm)}</b></div><div>В воронке<b>${ORD().filter(o => o.m === x.m.id && o.st <= 2).length}</b></div></div></div>`).join('')}</div>
    <div class="grid g12">
      <div class="card"><div class="ch"><div><h3>Причины отказов</h3><div class="sub">За месяц, все менеджеры</div></div></div>${reasonBars(T.rs)}</div>
      <div class="card"><div class="ch"><div><h3>Зарплаты и комиссии</h3><div class="sub">Начислено за ${n} из ${N} дней</div></div></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>Сотрудник</th><th>Результат</th><th class="r">Оклад</th><th class="r">Начислено</th><th class="r">Комиссия</th><th class="r">Выплачено</th><th class="r">К выплате</th></tr></thead>
      <tbody>${rows.map(r => `<tr class="cl" data-act="exp" data-arg="Зарплата и аванс|${r.s.id}"><td><div class="prd"><span class="avs">${ini(r.s)}</span><div class="nm"><b>${esc(r.s.n)}</b><span>${ROLES[r.s.role] || ''}</span></div></div></td><td class="sub">${r.ind}</td><td class="r">${tg(r.s.sal || 0)}</td><td class="r">${tg(r.acc)}</td><td class="r">${r.com ? tg(r.com) : '—'}</td><td class="r">${tg(r.pd)}</td><td class="r"><b>${tg(r.pay)}</b></td></tr>`).join('')}
      <tr class="tot"><td>Итого</td><td></td><td class="r">${tg(salM())}</td><td class="r">${tg(sum(rows.map(r => r.acc)))}</td><td class="r">${tg(comT)}</td><td class="r">${tg(sum(rows.map(r => r.pd)))}</td><td class="r">${tg(sum(rows.map(r => r.pay)))}</td></tr></tbody></table></div>
      <p class="sub" style="margin:10px 0 0">Нажмите на строку, чтобы записать выплату сотруднику.</p></div>
    </div>`;
  },

  /* --- Настройки владельца --- */
  settings() {
    const s = SET(), reqs = ent('requests'), acc = ent('access');
    const demoN = sum(['orders', 'purchases', 'expenses', 'adjust', 'history', 'months'].map(c => ent(c).filter(x => x.demo).length));
    return lead('Настройки', 'Сотрудники и их аккаунты, наборы, доставка по городам, постоянные расходы. Менять настройки может только владелец.', '') + `
    ${demoN ? `<div class="card demo"><div class="ch" style="margin:0"><div><h3>Сейчас в системе демонстрационные данные</h3><div class="sub">${demoN} записей: заказы, закупы, расходы и итоги прошлых месяцев. Когда будете готовы работать по-настоящему — удалите их. Наборы, сотрудники и города останутся.</div></div><button class="btn danger" data-act="demo">${ic('trash', 16)}Удалить демо-данные</button></div></div>` : ''}
    <div class="grid g11">
      <div class="card"><div class="ch"><div><h3>Аккаунты</h3><div class="sub">Кто открыл систему и под каким профилем работает</div></div></div>
        ${reqs.length ? `<div class="grp-t">Ждут подтверждения</div>${reqs.map(q => `<div class="li"><span class="av">${ic('user', 18)}</span><div class="tx"><b data-uid="${esc(q._k)}">Сотрудник</b><span>просит доступ как: ${esc(who(q.staff).n)}</span></div><label class="selc"><select data-chg="grant" data-uid="${esc(q._k)}" aria-label="Профиль сотрудника"><option value="">Подтвердить как…</option>${STAFF().map(x => `<option value="${x.id}">${esc(x.n)} · ${ROLES[x.role]}</option>`).join('')}</select></label><button class="ib sm" data-act="rejreq" data-arg="${esc(q._k)}" aria-label="Отклонить">${ic('x', 15)}</button></div>`).join('')}` : ''}
        ${acc.length ? `<div class="grp-t">Подключены</div>${acc.map(a => `<div class="li"><span class="av">${ini(who(a.staff))}</span><div class="tx"><b data-uid="${esc(a._k)}">Сотрудник</b><span>работает как ${esc(who(a.staff).n)} · ${ROLES[who(a.staff).role] || ''}</span></div><button class="mini" data-act="revoke" data-arg="${esc(a._k)}">Отключить</button></div>`).join('')}` : ''}
        ${!reqs.length && !acc.length ? `<p class="sub">Пока никто из команды не подключился.</p>` : ''}
        <div class="hint">${ic('lock', 16)}<span>Как подключить сотрудника: поделитесь этой страницей с правом «вносить изменения». Сотрудник открывает её, выбирает себя в списке — запрос появится здесь. Вы подтверждаете, и у него откроются только его разделы: менеджеру — воронка и остатки, складу — сборка и склад.</span></div></div>
      <div class="card"><div class="ch"><div><h3>Сотрудники</h3><div class="sub">Оклад в месяц и комиссия менеджера от отправленных заказов</div></div><button class="mini acc" data-act="staff">${ic('plus', 14)}Добавить</button></div>
        ${STAFF().map(x => `<div class="li cl" data-act="staff" data-arg="${x.id}"><span class="avs">${ini(x)}</span><div class="tx"><b>${esc(x.n)}</b><span>${ROLES[x.role] || ''}${x.cm ? ` · комиссия ${x.cm}%` : ''}</span></div><div class="am">${tg(x.sal || 0)}<small>в месяц</small></div></div>`).join('') || '<p class="sub">Добавьте сотрудников</p>'}</div>
    </div>
    <div class="card" style="margin-bottom:14px"><div class="ch"><div><h3>Наборы посуды</h3><div class="sub">Цена продажи и закупа. Остаток меняется через приход, отгрузку и инвентаризацию.</div></div><button class="mini acc" data-act="pedit">${ic('plus', 14)}Добавить набор</button></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>Набор</th><th class="r">Предметов</th><th class="r">Закуп</th><th class="r">Цена</th><th class="r">Маржа</th><th class="r">Остаток</th><th></th></tr></thead><tbody>
      ${PR().map(p => `<tr class="cl" data-act="pedit" data-arg="${p.id}"><td>${prd(p)}</td><td class="r">${p.pcs || '—'}</td><td class="r">${tg(p.b)}</td><td class="r">${tg(p.p)}</td><td class="r">${pc((p.p - p.b) / p.p * 100)}</td><td class="r">${p.st || 0} шт</td><td class="r">${ic('edit', 16)}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="grid g11">
      <div class="card"><div class="ch"><div><h3>Доставка по городам</h3><div class="sub">Подставляется в заказ при выборе города</div></div><button class="mini acc" data-act="city">${ic('plus', 14)}Город</button></div>
        <div class="cities">${s.cities.map((c, i) => `<button class="cty" data-act="city" data-arg="${i}"><span>${esc(c.n)}</span><b>${tg(c.c)}</b></button>`).join('')}</div></div>
      <div class="card"><div class="ch"><div><h3>Постоянные расходы и план</h3><div class="sub">Участвуют в расчёте чистой прибыли каждого дня</div></div><button class="mini" data-act="fixed">${ic('edit', 14)}Изменить</button></div>
        <div class="facts f2" style="margin-top:0"><div>Аренда в месяц<b>${tg(s.rent)}</b></div><div>Оклады в месяц<b>${tg(salM())}</b></div><div>Упаковка на заказ<b>${tg(s.pack)}</b></div><div>Комиссия Kaspi / банка<b>${pc(s.ck)}</b></div><div>План выручки на месяц<b>${s.plan ? big(s.plan) : 'не задан'}</b></div><div>Время эфиров<b>${esc((s.live || []).join(', ') || '—')}</b></div></div>
        <div class="ch" style="margin:16px 0 8px"><h3>Поставщики</h3></div><p class="sub" style="margin:0">${esc(s.sups.join(' · ') || 'не указаны')}</p></div>
    </div>`;
  }
};
function groupR(P, m) { const r = {}; for (const o of ORD()) if (o.st === 9 && o.m === m && o.rd >= P.a && o.rd <= P.b) r[o.why] = (r[o.why] || 0) + 1; return r; }
const chartCard = (fm) => { if (fm) S.chart = 'months'; return `<div class="card" style="margin-bottom:14px"><div class="ch"><div><h3>${S.chart === 'days' ? 'Выручка и чистая прибыль по дням' : 'Выручка и чистая прибыль по месяцам'}</h3><div class="sub">${S.chart === 'days' ? per().ll + ' · пунктир — прогноз на сегодня' : 'Последние 12 месяцев'}</div></div>
  <div class="pa">${legend()}<div class="chips">${chip(S.chart === 'days', 'chart', 'days', 'По дням')}${chip(S.chart === 'months', 'chart', 'months', 'По месяцам')}</div></div></div>
  <svg class="chart" data-chart="${S.chart === 'days' ? 'per' : 'months'}" style="height:290px" role="img" aria-label="График выручки и прибыли"></svg></div>`; };

function kanban() {
  const r = R(), me = r.r === 'mgr' ? r.id : null, q = S.oq.trim().toLowerCase(), t = TODAY(), d3 = addD(t, -3);
  const f = o => (me ? o.m === me : (S.mf === 'all' || o.m === S.mf)) && (!q || [o.n, o.ph, o.city, String(o.no)].some(x => String(x || '').toLowerCase().includes(q)));
  const cols = [[0, 'Новые заявки'], [1, 'В работе'], [2, 'Ждут оплату'], ['w', 'На складе'], [5, 'Отправлены'], [6, 'Доставлены']];
  return cols.map(([st, h]) => {
    let a = ORD().filter(o => (st === 'w' ? o.st === 3 || o.st === 4 : o.st === st) && f(o) && (st !== 6 || (o.dd || o.sd) >= d3));
    a = a.sort((x, y) => (st === 5 || st === 6) ? ((y.sd + y.shT) > (x.sd + x.shT) ? 1 : -1) : ((y.day + y.t) > (x.day + x.t) ? 1 : -1));
    const lim = S.all[st] ? a.length : 6, more = a.length - lim, money = sum(a.map(o => o.sum || 0));
    const sub = st === 'w' ? 'оплачено, склад собирает' : st === 6 ? 'за последние 3 дня' : STG[st].s + (money && st !== 0 && st !== 1 ? ' · ' + tg(money) : '');
    return `<div class="col"><h4>${badge(h, st === 'w' ? 'warn' : STG[st].c)}<small>${a.length}</small></h4><div class="cs">${sub}</div>
      ${a.slice(0, lim).map(card).join('') || '<div class="more">Пусто</div>'}
      ${more > 0 ? `<button class="mini" data-act="all" data-arg="${st}" style="justify-self:center">Ещё ${more}</button>` : S.all[st] && a.length > 6 ? `<button class="mini" data-act="all" data-arg="${st}" style="justify-self:center">Свернуть</button>` : ''}</div>`;
  }).join('');
}
const NEXT = { 0: ['Позвонил', 'take'], 1: ['Оформить заказ', 'form'], 2: ['Оплата получена', 'paid'], 3: ['Принять', 'acc'], 4: ['Отправить', 'ship'], 5: ['Доставлен', 'dlv'] };
function canNext(o) { const r = R().r; if (o.st <= 2) return r === 'owner' || r === 'mgr'; if (o.st <= 4) return r === 'owner' || r === 'wh'; return o.st === 5; }
function card(o) {
  const w = who(o.m), p = o.want ? prod(o.want) : its(o)[0] ? prod(its(o)[0].it) : null, nx = NEXT[o.st];
  const lack = (o.st >= 2 && o.st <= 4) && its(o).some(x => free(prod(x.it)) < 0);
  const head = o.st >= 5 ? 'отправлен ' + (o.sd === TODAY() ? o.shT : dS(o.sd)) : o.st >= 3 ? 'на складе с ' + (o.cd === TODAY() ? (o.ct || '') : dS(o.cd)) : (o.day === TODAY() ? '' : dS(o.day) + ' ') + o.t + (o.src ? ' · ' + o.src.toLowerCase() : '');
  return `<div class="lc" data-act="ord" data-arg="${o._k}" tabindex="0" role="button" aria-label="Заказ ${o.no}, ${esc(o.n)}">
    <div class="lt"><span class="sub">№${o.no}</span><span class="sub">${esc(head)}</span></div>
    <b class="cn">${esc(o.n)}</b>
    <div class="meta">${ic('phone', 13)}${esc(o.ph)}</div>
    ${o.st >= 2 ? `<div class="meta">${ic('pin', 13)}${esc(o.city)} · доставка ${tg(o.dl)}</div>` : ''}
    ${p ? `<div class="it">${pi(p, 's')}<div class="nm"><b>${esc(p.n)}${its(o).length > 1 ? ` <span class="sub">+${its(o).length - 1}</span>` : ''}</b><span>${o.st >= 2 ? `${qty(o)} шт · ${tg(o.sum)} · ${PAYSH[o.pay] || ''}${o.paid ? ' · оплачено' : ''}` : 'интересуется · ' + tg(p.p)}</span></div></div>` : ''}
    ${o.note && o.st >= 2 ? `<div class="meta">${ic('note', 13)}${esc(o.note)}</div>` : ''}
    ${lack ? `<div class="meta warn-t">${ic('alert', 13)}Не хватает на складе — нужен закуп</div>` : ''}
    <div class="la"><span class="avs" title="${esc(w.n)}">${ini(w)}</span><span class="sub">${o.st >= 5 ? esc(o.tr || '') : o.st === 4 ? 'собирает ' + esc(fn(who(o.pk))) : esc(fn(w))}</span><span class="sp"></span>${nx && canNext(o) ? `<button class="mini${o.st <= 2 ? ' acc' : ''}" data-act="nx" data-arg="${o._k}">${nx[0]}</button>` : ''}</div></div>`;
}
/* Карточка сборки: всё, что нужно складу */
function packCard(o) {
  const canW = R().r === 'wh', nx = NEXT[o.st];
  return `<div class="lc pk" data-act="ord" data-arg="${o._k}" tabindex="0" role="button" aria-label="Заказ ${o.no}">
    <div class="lt"><b class="no">№${o.no}</b><span class="sub">${o.st === 5 ? 'отправлен ' + o.shT : 'оплачен ' + (o.cd === TODAY() ? (o.ct || '') : dS(o.cd))}</span></div>
    <div class="pkl">${its(o).map(x => { const p = prod(x.it), f = free(p); return `<div class="it">${pi(p, 's')}<div class="nm"><b>${esc(p.n)}</b><span>${esc(p.art || '')}${o.st < 5 && f < 0 ? ` · <span class="bad-t">не хватает</span>` : ''}</span></div><b class="qn">× ${x.q}</b></div>`; }).join('')}</div>
    <div class="meta">${ic('user', 13)}<b>${esc(o.n)}</b> · ${esc(o.ph)}</div>
    <div class="meta">${ic('pin', 13)}${esc(o.city)}, ${esc(o.adr)}</div>
    <div class="meta">${ic('card', 13)}${tg(o.sum)} · ${o.pay === 'Наложенный платёж' ? `<b class="warn-t">наложенный платёж</b>` : esc(PAYSH[o.pay] || o.pay) + (o.paid ? ', оплачено' : '')}</div>
    ${o.note ? `<div class="meta note">${ic('note', 13)}${esc(o.note)}</div>` : ''}
    <div class="la"><span class="sub">${o.st === 5 ? esc(o.svc || '') + ' · ' + esc(o.tr || '') : 'менеджер ' + esc(fn(who(o.m)))}</span><span class="sp"></span>${nx && canW && o.st < 5 ? `<button class="mini acc" data-act="nx" data-arg="${o._k}">${nx[0]}</button>` : ''}</div></div>`;
}
function stockRows() {
  const q = S.sq.trim().toLowerCase(), o = isO();
  const a = PR().filter(p => (!q || (p.n + ' ' + (p.art || '')).toLowerCase().includes(q)) && (S.sf === 'all' || (S.sf === 'out' ? free(p) <= 0 : free(p) <= 0 || cover(p) <= 5)));
  if (!a.length) return `<tr><td colspan="10" class="sub">Ничего не нашлось</td></tr>`;
  return a.map(p => { const [t, c] = stState(p), f = free(p), cv = cover(p), r = reserved(p.id); return `<tr class="cl" data-act="prod" data-arg="${p.id}" tabindex="0"><td>${prd(p)}</td><td class="r">${p.st || 0}</td><td class="r">${r || '—'}</td><td class="r"><b class="${f <= 0 ? 'bad-t' : ''}">${f}</b></td><td class="r">${s7(p.id)}</td><td class="r">${f <= 0 ? '—' : cv >= 60 ? '60+ дней' : cv + ' ' + plw(cv, 'день', 'дня', 'дней')}</td>${o ? `<td class="r">${tg(p.b)}</td>` : ''}<td class="r">${tg(p.p)}</td>${o ? `<td class="r">${pc((p.p - p.b) / p.p * 100)}</td>` : ''}<td>${badge(t, c)}</td></tr>`; }).join('');
}
function queueList() {
  const a = queue(), canW = R().r === 'wh';
  if (!a.length) return empty('Всё собрано и отправлено', 'Новые оплаченные заказы появятся здесь');
  return a.map(o => { const p = prod(its(o)[0]?.it); return `<div class="li cl" data-act="ord" data-arg="${o._k}">${pi(p)}<div class="tx"><b>№${o.no} · ${esc(itxt(o))}</b><span>${esc(o.n)} · ${esc(o.city)} · ${o.st === 4 ? 'собирает ' + esc(fn(who(o.pk))) : 'ждёт с ' + (o.ct || dS(o.cd))}</span></div>${canW ? `<button class="mini${o.st === 4 ? ' acc' : ''}" data-act="nx" data-arg="${o._k}">${o.st === 3 ? 'Принять' : 'Отправить'}</button>` : stB(o)}</div>`; }).join('');
}
function moveList() {
  const P = per(), all = moves(P.a).filter(m => m.d <= P.b && (S.mvf === 'all' || m.k === S.mvf)), a = all.slice(0, S.allMv ? 400 : 12);
  const more = all.length > 12 ? `<button class="mini" data-act="allmv" style="margin-top:10px">${S.allMv ? 'Свернуть' : `Показать все ${all.length}`}</button>` : '';
  return a.map(m => { const [t, c, i] = MVK[m.k] || MVK.inv; return `<div class="li cl" data-act="prod" data-arg="${m.it}"><div class="ico ${c}">${ic(i, 18)}</div><div class="tx"><b>${esc(prod(m.it).n)}</b><span>${dS(m.d)} ${m.t || ''} · ${esc(m.w)}${m.by ? ' · ' + esc(fn(who(m.by))) : ''}</span></div><div class="am ${m.q > 0 ? 'good-t' : ''}">${m.q > 0 ? '+' : '−'}${Math.abs(m.q)} шт<small>${t}</small></div></div>`; }).join('') + more || '<p class="sub">Нет операций за период</p>';
}

/* ===== Графики ===== */
const tip = $('#tip');
const yl = v => v ? (v >= 1e6 ? (v / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 }) + ' млн' : Math.round(v / 1000) + ' тыс') : '0';
const niceStep = m => { const p = Math.pow(10, Math.floor(Math.log10(m || 1))); return [1, 2, 2.5, 5, 10].map(x => x * p).find(x => m / x <= 5) || p * 10; };
function bars(svg, data, opt) {
  const W = svg.clientWidth, H = svg.clientHeight;
  if (!W || !H) return;
  if (!data.length) { svg.innerHTML = `<text class="ax" x="${W / 2}" y="${H / 2}" text-anchor="middle">Нет данных за период</text>`; return; }
  const P = { l: 58, r: 8, t: 18, b: opt.two ? 34 : 24 }, n = data.length, cw = (W - P.l - P.r) / n;
  const mx = Math.max(opt.fc || 0, opt.plan || 0, ...data.map(m => m.rev), 1), st = niceStep(mx), max = Math.ceil(mx / st) * st;
  const y = v => P.t + (H - P.t - P.b) * (1 - Math.max(0, v) / max), y0 = y(0), s = [];
  for (let i = 0; i <= max / st; i++) { const v = st * i, yy = y(v); s.push(`<line class="gl" x1="${P.l}" x2="${W - P.r}" y1="${yy}" y2="${yy}"/><text class="ax" x="${P.l - 8}" y="${yy + 4}" text-anchor="end">${yl(v)}</text>`); }
  if (opt.plan) { const yp = y(opt.plan); s.push(`<line class="plan" x1="${P.l}" x2="${W - P.r}" y1="${yp}" y2="${yp}"/><text class="pl" x="${W - P.r}" y="${yp - 6}" text-anchor="end">план дня ${yl(opt.plan)}</text>`); }
  const step = cw < 26 ? 2 : 1;
  data.forEach((m, i) => {
    const cx = P.l + cw * i + cw / 2, cur = m.cur;
    const bw = Math.max(7, Math.min(cw * 0.62, 34)), x = cx - bw / 2, rx = Math.min(8, bw / 2.4);
    let g = '';
    if (cur && opt.fc) g += `<rect class="ghost" x="${x}" y="${y(opt.fc)}" width="${bw}" height="${y0 - y(opt.fc)}" rx="${rx}"/>`;
    g += `<rect class="rev bar" style="--i:${i}" x="${x}" y="${y(m.rev)}" width="${bw}" height="${y0 - y(m.rev)}" rx="${rx}"/>`;
    g += `<rect class="prof bar" style="--i:${i}" x="${x}" y="${y(m.net)}" width="${bw}" height="${y0 - y(m.net)}" rx="${rx}"/>`;
    if (i % step === 0 || cur) g += `<text class="ax" x="${cx}" y="${H - (opt.two ? 18 : 6)}" text-anchor="middle"${cur ? ' style="fill:var(--ink);font-weight:600"' : ''}>${m.lab}</text>${opt.two ? `<text class="ax" x="${cx}" y="${H - 4}" text-anchor="middle">${m.lab2}</text>` : ''}`;
    g += `<rect class="hit" data-i="${i}" x="${P.l + cw * i}" y="${P.t}" width="${cw}" height="${H - P.t - P.b}"/>`;
    s.push(`<g class="col" data-i="${i}">${g}</g>`);
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = s.join('');
}
const CH = {};
function daysChart(svg, a, b, sel) {
  const t = TODAY(), ks = range(a, b), arr = ks.map(dayX);
  CH[svg.dataset.chart] = { kind: 'd', arr };
  const plan = SET().plan && !(sel && sel.one) ? SET().plan / dim(b) : 0;
  bars(svg, arr.map(x => ({ rev: x.rev, net: x.net, lab: +x.k.slice(8), lab2: wd(x.k), cur: sel && sel.one ? x.k === sel.a : x.k === t })), { fc: (sel && sel.one ? sel.a === t : ks.includes(t)) ? dayX(t).rev / dayPart() : 0, plan, two: true });
}
const DRAW = {
  month: svg => { const t = TODAY(); daysChart(svg, mk1(t), t); },
  per: svg => { const P = per(); daysChart(svg, P.a, P.b); },
  dash: svg => { const P = per(); daysChart(svg, P.one ? addD(P.b, -13) : P.a, P.b, P); },
  months: svg => {
    const t = TODAY(), out = [];
    for (let i = 11; i >= 0; i--) { const d = new Date(+t.slice(0, 4), +t.slice(5, 7) - 1 - i, 1), m = dk(d).slice(0, 7), x = monthTot(m); if (x) out.push(x); }
    CH.months = { kind: 'm', arr: out };
    bars(svg, out.map(x => ({ rev: x.rev, net: x.net, lab: MS[+x.m.slice(5, 7) - 1], cur: x.m === t.slice(0, 7) })), { fc: fcMonth() });
  }
};
function tipHtml(c, i) {
  const C = CH[c]; if (!C) return '';
  if (C.kind === 'm') { const m = C.arr[i]; return `<b>${mL(m.m)}</b><div><span>Выручка</span><span>${tg(m.rev)}</span></div><div><span>Все расходы</span><span>−${tg(m.rev - m.net)}</span></div><div><span>Чистая прибыль</span><b style="margin:0">${tg(m.net)}</b></div><div><span>Рентабельность</span><span>${pc(m.net / m.rev * 100)}</span></div>`; }
  const x = C.arr[i];
  return `<b>${dL(x.k)}, ${wd(x.k)}${x.k === TODAY() ? ', до ' + hm() : ''}</b><div><span><i class="cd" style="background:var(--c-rev)"></i>Выручка</span><span>${tg(x.rev)}</span></div><div><span>Закуп проданного</span><span>−${tg(x.cogs)}</span></div><div><span>Доставка</span><span>−${tg(x.dl)}</span></div><div><span>Зарплаты и аренда</span><span>−${tg(x.sal + x.rent)}</span></div><div><span>Продвижение эфиров</span><span>−${tg(x.ad)}</span></div><div><span>Комиссии</span><span>−${tg(x.cm + x.ck)}</span></div><div><span>Упаковка и прочее</span><span>−${tg(x.pk + x.ex)}</span></div><div><span><i class="cd" style="background:var(--c-prof)"></i>Чистая прибыль</span><b style="margin:0">${tg(x.net)}</b></div><div><span>Заказов</span><span>${x.ord}</span></div>`;
}
function chartHover(svg) {
  svg.onmousemove = e => {
    const h = e.target.closest('.hit');
    if (!h) return hideTip(svg);
    const i = +h.dataset.i;
    svg.classList.add('hov');
    $$('g.col', svg).forEach(g => g.classList.toggle('h', +g.dataset.i === i));
    tip.innerHTML = tipHtml(svg.dataset.chart, i);
    const r = tip.getBoundingClientRect();
    let x = e.clientX + 16; const yy = e.clientY - r.height / 2;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 16;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, yy)) + 'px';
    tip.classList.add('on');
  };
  svg.onmouseleave = () => hideTip(svg);
}
function hideTip(svg) { tip.classList.remove('on'); svg.classList.remove('hov'); $$('g.col', svg).forEach(g => g.classList.remove('h')); }
const chartRO = new ResizeObserver(es => es.forEach(e => DRAW[e.target.dataset.chart]?.(e.target)));

/* ===== Числа с прокруткой ===== */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
function countUp(root) {
  $$('[data-n]', root).forEach(el => {
    const to = +el.dataset.n, f = FMT[el.dataset.f], k = el.dataset.k, from = LAST[k] ?? 0;
    LAST[k] = to;
    if (reduce || from === to) { el.textContent = f(to); return; }
    const t0 = performance.now(), Dur = 800;
    const step = t => { const p = Math.min(1, (t - t0) / Dur), e = 1 - (1 - p) ** 3; el.textContent = f(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

/* ===== Каркас ===== */
const NAV = [
  { id: 'dash', t: 'Обзор', i: 'grid', r: ['owner'] },
  { id: 'orders', t: 'Воронка', i: 'inbox', r: ['owner', 'mgr'], b: leadsN },
  { id: 'pack', t: 'Сборка', i: 'pack', r: ['owner', 'wh'], b: () => ORD().filter(o => o.st === 3).length },
  { id: 'stock', t: 'Склад', i: 'box', r: ['owner', 'wh'], b: () => lowList().length },
  { id: 'money', t: 'Финансы', i: 'wallet', r: ['owner'] },
  { id: 'team', t: 'Команда', i: 'users', r: ['owner'] },
  { id: 'settings', t: 'Настройки', s: 'Опции', i: 'cog', r: ['owner'] }
];
const navFor = () => NAV.filter(n => n.r.includes(R().r));
const home = () => ({ owner: 'dash', mgr: 'orders', wh: 'pack' }[R().r] || 'dash');
const brand = `<a class="brand" href="#"><span class="logo">${ic('pot', 20)}</span><span>Посуда · учёт<small>Эфиры, склад, финансы</small></span></a>`;
function shell() {
  const r = R(), nav = navFor();
  document.documentElement.dataset.role = r.r;
  const who_ = r.r === 'owner' ? { n: ME.name || 'Владелец' } : who(r.id);
  $('#top').innerHTML = `${brand}<nav class="nav" aria-label="Разделы">${nav.map(n => `<a href="#${n.id}" data-id="${n.id}">${ic(n.i, 17)}<span class="t">${n.t}</span>${n.s ? `<span class="ts">${n.s}</span>` : ''}${n.b ? `<span class="cnt"></span>` : ''}</a>`).join('')}</nav><div class="sp"></div>
    ${r.r !== 'none' ? `<label class="search">${ic('search', 16)}<input id="q" placeholder="Клиент, телефон, № заказа" autocomplete="off" aria-label="Поиск по заказам"><kbd>⌘K</kbd></label>
    <span class="live" id="clock"></span>
    ${r.r === 'mgr' ? `<button class="btn" data-act="lead">${ic('plus', 16)}<span class="t">Заявка</span></button>` : r.r === 'wh' ? `<button class="btn" data-act="inc">${ic('cart', 16)}<span class="t">Приход</span></button>` : ''}` : ''}
    ${r.r === 'none' ? '' : `<button class="btn ghost thelp" data-act="tour" data-arg="menu" title="Видеоинструкция">${PLAY_I}<span class="t">Инструкция</span></button>`}
    ${r.r === 'none' ? '' : `<button class="me" data-act="menu" aria-haspopup="true" aria-label="Профиль"><span class="av">${r.r === 'owner' ? 'ВЛ' : ini(who_)}</span><span class="mt"><b>${esc(r.r === 'owner' ? 'Владелец' : fn(who_))}</b><small>${r.r === 'owner' ? 'все разделы' : ROLES[who_.role] || ''}</small></span></button>`}`;
  const q = $('#q');
  if (q) q.addEventListener('keydown', e => { if (e.key === 'Enter') { S.oq = e.target.value; e.target.value = ''; go(R().r === 'wh' ? 'pack' : 'orders'); } });
  $('#bar').innerHTML = G() ? `<div class="asbar demo">${ic('eye', 16)}<span><b>Демо</b> · вы вошли как ${r.r === 'owner' ? 'владелец' : esc(fn(who(r.id))) + ', ' + esc(ROLES[who(r.id).role] || '').toLowerCase()}. Изменения видны только вам.</span><span class="sp"></span><div class="chips">${[['', 'Владелец'], [MGR()[0]?.id, 'Менеджер'], [WHS()[0]?.id, 'Склад']].filter(x => x[0] !== undefined).map(([id, t]) => `<button class="chip${(S.as || '') === id ? ' on' : ''}" data-act="as" data-arg="${id}">${t}</button>`).join('')}</div><button class="mini" data-act="guest" data-arg="">Выйти</button></div>` : r.as ? `<div class="asbar">${ic('eye', 16)}<span>Вы смотрите систему глазами: <b>${esc(who(r.id).n)}</b>, ${esc(ROLES[who(r.id).role] || '').toLowerCase()}</span><button class="mini" data-act="as" data-arg="">Вернуться к владельцу</button></div>` : '';
  tick();
}
function tick() { const c = $('#clock'); if (c) { const t = new Date(); c.textContent = `${dL(TODAY())}, ${WDL[(t.getDay() + 6) % 7]} · ${hm()}`; } }
setInterval(tick, 30000);
function refreshNav() {
  $$('.nav [data-id]').forEach(a => {
    a.classList.toggle('on', a.dataset.id === S.s);
    const n = NAV.find(x => x.id === a.dataset.id), c = $('.cnt', a);
    if (n && n.b && c) { const v = n.b(); c.textContent = v; c.hidden = !v; }
  });
  const n = R().r === 'wh' ? ORD().filter(o => o.st === 3).length : leadsN();
  document.title = (n ? `(${n}) ` : '') + 'Посуда · учёт';
}

/* ===== Рендер ===== */
const view = $('#view');
let shellKey = '';
function render(still = true) {
  const r = R();
  const key = r.r + (r.id || '') + (r.as ? 'as' : '') + (ME.name || '') + (G() ? 'g' : '');
  if (key !== shellKey) { shellKey = key; shell(); if (!navFor().some(n => n.id === S.s)) S.s = ''; }
  if (S.load !== 'ok') { view.innerHTML = loadScreen(); return; }
  if (r.r === 'none') { view.innerHTML = gateScreen(); refreshNav(); return; }
  if (!S.s) { S.s = navFor().some(n => n.id === location.hash.slice(1)) ? location.hash.slice(1) : home(); }
  view.classList.toggle('still', still);
  view.innerHTML = VIEWS[S.s]();
  $$('svg[data-chart]', view).forEach(svg => {
    if (!still) { svg.classList.add('anim'); setTimeout(() => svg.classList.remove('anim'), 1600); }
    DRAW[svg.dataset.chart](svg); chartHover(svg); chartRO.observe(svg);
  });
  countUp(view);
  refreshNav();
  bindView();
  fillNames();
}
function bindView() {
  const oq = $('#oq', view);
  if (oq) oq.addEventListener('input', e => { S.oq = e.target.value; $('#kb').innerHTML = kanban(); });
  const sq = $('#sq', view);
  if (sq) sq.addEventListener('input', e => { S.sq = e.target.value; $('#stb').innerHTML = stockRows(); });
}
/* Имена людей берём у платформы при каждом показе, в базе храним только id */
async function fillNames() {
  const els = $$('[data-uid]', view).filter(e => e.tagName === 'B');
  if (!els.length || !U) return;
  const ps = await U.profiles([...new Set(els.map(e => e.dataset.uid))]);
  els.forEach(e => { const p = ps[e.dataset.uid]; e.textContent = (p && p.name) || 'Сотрудник без имени'; });
}
let swapT;
function show(s) {
  if (!navFor().some(n => n.id === s)) s = home();
  if (s === S.s) return render();
  clearTimeout(swapT);
  view.classList.remove('in'); view.classList.add('out');
  swapT = setTimeout(() => {
    S.s = s; render(false);
    view.classList.remove('out'); void view.offsetWidth; view.classList.add('in');
    scrollTo({ top: 0 });
  }, reduce ? 0 : 180);
  tip.classList.remove('on');
}
function route() { const s = location.hash.slice(1); if (S.load === 'ok' && R().r !== 'none') show(s || home()); }
const go = s => { if (location.hash.slice(1) === s) show(s); else location.hash = s; };

/* Перерисовка, когда пришли новые данные: не трогаем поле, в котором человек печатает */
let pend = false;
function schedule() {
  VER++;
  if (pend) return; pend = true;
  requestAnimationFrame(() => {
    pend = false;
    const a = document.activeElement;
    if (a && view.contains(a) && a.matches('input,select,textarea')) { a.addEventListener('blur', () => schedule(), { once: true }); refreshNav(); return; }
    const y = scrollY;
    render(true);
    scrollTo({ top: y });
    if (SH && !modal.hidden && !$('form', modal)) SH();
  });
}

/* ===== Загрузка и экраны доступа ===== */
function loadScreen() {
  if (S.load === 'wait') return `<div class="center"><div class="spin"></div><p class="sub">Загружаем данные…</p></div>`;
  if (S.load === 'slow') return `<div class="center"><div class="spin"></div><h2>Связь с базой данных пока не установлена</h2><p class="sub">Проверьте интернет. Страница подключится сама, как только связь появится.</p></div>`;
  return `<div class="center">${ic('lock', 28)}<h2>Нет доступа к данным</h2><p class="sub">Откройте эту страницу в Claude под своим аккаунтом. Если вы сотрудник — попросите владельца поделиться ссылкой с вами.</p></div>`;
}
function demoScreen() {
  const m = MGR()[0], w = WHS()[0], card = (a, i, t, d) => `<button class="dm1" data-act="guest" data-arg="${a}"><span class="ico">${ic(i, 22)}</span><span><b>${t}</b><small>${d}</small></span>${ic('arrow', 16)}</button>`;
  return `<div class="center wide demo"><span class="dtag">Демо-версия</span><h2>Попробуйте систему изнутри</h2><button class="btn tvid" data-act="tour" data-arg="menu">${PLAY_I}Смотреть видеоинструкцию</button><p class="sub">Выберите, за кого войти. Можно создавать заявки, оформлять и собирать заказы, вносить закупы и расходы — всё работает по-настоящему. Ваши изменения видны только вам и сбросятся, когда вы закроете страницу.</p>
    <div class="dms">${card('owner', 'grid', 'Владелец', 'прибыль по дням, окупаемость, склад, финансы, команда')}${m ? card(m.id, 'inbox', 'Менеджер · ' + esc(fn(m)), 'воронка заявок, оформление заказов, своя комиссия') : ''}${w ? card(w.id, 'pack', 'Склад · ' + esc(fn(w)), 'уведомления о заказах, сборка, отправка, приход товара') : ''}</div>
    ${ME.id ? `<button class="lnk" data-act="guest" data-arg="staff" style="margin-top:8px">Я сотрудник — запросить доступ</button>` : ''}</div>`;
}
function gateScreen() {
  if (SET().demo && S.guest !== 'staff' && !(ME.id && D.requests[ME.id])) return demoScreen();
  const q = ME.id && D.requests[ME.id];
  if (q) return `<div class="center">${ic('check', 28)}<h2>Запрос отправлен владельцу</h2><p class="sub">Вы выбрали профиль: <b>${esc(who(q.staff).n)}</b>. Как только владелец подтвердит, здесь откроются ваши разделы — обновлять страницу не нужно.</p><button class="mini" data-act="unreq">Выбрать другой профиль</button></div>`;
  if (!ME.id) return `<div class="center">${ic('lock', 28)}<h2>Войдите в Claude</h2><p class="sub">Чтобы работать в системе, откройте страницу под своим аккаунтом Claude.</p></div>`;
  return `<div class="center wide"><h2>Здравствуйте${ME.name ? ', ' + esc(ME.name.split(' ')[0]) : ''}! Кто вы в команде?</h2><p class="sub">Выберите себя в списке. Владелец получит запрос и подтвердит доступ — после этого откроются разделы для вашей работы.</p>
    <div class="pick">${STAFF().map(s => `<button class="pk1" data-act="req" data-arg="${s.id}"><span class="av">${ini(s)}</span><span><b>${esc(s.n)}</b><small>${ROLES[s.role] || ''}</small></span></button>`).join('') || '<p class="sub">Владелец ещё не добавил сотрудников.</p>'}</div></div>`;
}

/* ===== Работа с базой ===== */
const ERR = e => ({ invalid_argument: 'Нет права сохранять. Попросите владельца открыть вам доступ «вносить изменения».', quota_exceeded: 'База заполнена: удалите старые записи и повторите.', resource_exhausted: 'Слишком много действий подряд — подождите пару секунд.' }[e && e.code] || 'Не сохранилось. Проверьте интернет и повторите.');
/* В демо уведомления «приходят», когда гость переключается на роль получателя */
function sbAlerts() {
  const r = R(); let n = 0;
  for (const [k, o] of Object.entries(SB)) {
    const [c, id] = k.split('/'); if (c !== 'orders' || !o) continue;
    if (r.r === 'wh' && o.st === 3) { n++; notify({ docChanges: () => [{ type: 'modified', doc: { id, data: () => o, metadata: {} } }] }, { ...o, st: 2 }); }
    if (r.r === 'mgr' && o.st === 0 && o.m === r.id) { n++; notify({ docChanges: () => [{ type: 'added', doc: { id, data: () => o, metadata: {} } }] }, null); }
  }
  return n;
}
function sbApply(c, m) { for (const [k, v] of Object.entries(SB)) { const [cc, id] = k.split('/'); if (cc !== c) continue; if (v === null) delete m[id]; else m[id] = v; } return m; }
async function put(path, data, how = 'set') {
  if (G() || TV.on) {
    const [c, id] = path.split('/'), cur = c === 'settings' ? D.settings : D[c] && D[c][id];
    if (TV.on && !(path in TB)) TB[path] = { had: path in SB, sb: SB[path], d: cur === undefined || cur === null ? undefined : cur };
    if (how === 'update' && !cur) { toast(ERR({ code: 'not_found' })); return false; }
    const v = how === 'delete' ? null : how === 'update' ? { ...cur, ...data } : { ...data };
    SB[path] = v;
    if (c === 'settings') D.settings = v; else { D[c] = { ...D[c] }; if (v === null) delete D[c][id]; else D[c][id] = v; }
    await sleep(120); schedule(); return true;
  }
  if (!db) { toast(ERR({ code: 'unavailable' })); return false; }
  try { const d = db.doc(path); await (how === 'set' ? d.set(data) : how === 'update' ? d.update(data) : d.delete()); return true; }
  catch (e) { toast(`${ic('alert', 16)}${ERR(e)}`); return false; }
}
const del = path => put(path, null, 'delete');
function listen() {
  let first = true;
  const timer = setTimeout(() => { if (S.load === 'wait') { S.load = 'slow'; render(); } }, 10000);
  const done = () => { if (got.has('settings') && COLS.every(c => got.has(c))) { clearTimeout(timer); if (S.load !== 'ok') { S.load = 'ok'; shellKey = ''; route(); render(false); } } };
  const fail = e => { clearTimeout(timer); if (S.load !== 'ok') { S.load = 'deny'; render(); } console.warn(e); };
  db.doc('settings/main').onSnapshot(s => { D.settings = 'settings/main' in SB ? SB['settings/main'] : s.exists ? s.data() : null; if (!s.metadata.fromCache) got.add('settings'); schedule(); done(); }, fail);
  for (const c of COLS) {
    db.collection(c).onSnapshot(snap => {
      if (c === 'orders' && !first && !G()) notify(snap);
      const m = {}; snap.docs.forEach(d => m[d.id] = d.data()); D[c] = sbApply(c, m);
      if (!snap.metadata.fromCache) { got.add(c); if (c === 'orders') first = false; }
      schedule(); done();
    }, fail);
  }
}
/* Уведомления: складу — новый оплаченный заказ, менеджеру — новая заявка на него */
let actx;
function beep() { try { actx = actx || new AudioContext(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.12, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + .35); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + .36); } catch { /* звук не обязателен */ } }
function notify(snap, prev) {
  const r = R();
  for (const ch of snap.docChanges()) {
    if (ch.type === 'removed' || ch.doc.metadata.hasPendingWrites) continue;
    const o = ch.doc.data(), was = prev !== undefined ? prev : D.orders[ch.doc.id];
    const k = ch.doc.id;
    if (o.st === 3 && (!was || was.st !== 3)) {
      if (r.r === 'wh') { alertBox(k, 'Новый заказ на сборку', `№${o.no} · ${esc(o.city || '')}${o.adr ? ', ' + esc(o.adr) : ''}`, esc(itxt(o)) + ` · ${tg(o.sum || 0)}`, `<button class="btn ghost sm" data-act="alopen" data-arg="${k}">Карточка</button><button class="btn sm" data-act="alacc" data-arg="${k}">${ic('pack', 15)}Принять в сборку</button>`); beep(); }
      else if (r.r === 'owner') toast(`${ic('bell', 16)}Новый заказ на сборку: №${o.no} · ${esc(o.city)} · ${esc(itxt(o))}`, 6000);
    }
    if (o.st !== 3 && r.r === 'wh') alDrop(k);
    if (o.st === 0 && !was && r.r === 'mgr' && o.m === r.id) { alertBox(k, 'Новая заявка из эфира', `${esc(o.n)} · ${esc(o.ph)}`, o.want ? 'интересуется: ' + esc(prod(o.want).n) : esc(o.src || ''), `<button class="btn sm" data-act="alopen" data-arg="${k}">${ic('phone', 15)}Открыть заявку</button>`); beep(); }
    if (o.st !== 0 && r.r === 'mgr') alDrop(k);
  }
}
/* Уведомление, которое висит, пока сотрудник не отреагирует */
const alDrop = k => { const x = document.querySelector(`#alerts .al[data-k="${k}"]`); if (x) x.outerHTML = ''; };
function alertBox(k, h, l1, l2, acts) {
  let box = $('#alerts'); if (!box) { box = document.createElement('div'); box.id = 'alerts'; box.setAttribute('aria-live', 'polite'); document.body.append(box); }
  alDrop(k);
  box.insertAdjacentHTML('afterbegin', `<div class="al" data-k="${k}" role="alert"><div class="alh">${ic('bell', 16)}<b>${h}</b><button class="ib sm" data-act="alx" data-arg="${k}" aria-label="Скрыть">${ic('x', 14)}</button></div><div class="alb"><b>${l1}</b><span>${l2}</span></div><div class="ala">${acts}</div></div>`);
  $$('.al', box).slice(4).forEach(x => { x.outerHTML = ''; });
}
async function boot() {
  for (let i = 0; i < 50 && !(window.claude && window.claude.use); i++) await sleep(100);
  if (!(window.claude && window.claude.use)) { S.load = 'deny'; render(); return; }
  [db, U] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
  if (U) { const me = await U.me(); ME.id = me.id; ME.owner = me.isOwner; ME.name = me.name || ''; }
  if (!ME.owner) S.as = '';
  if (!db) { S.load = 'deny'; render(); return; }
  listen();
}

/* ===== Формы ===== */
const modal = $('#modal');
let SH = null; // как перерисовать открытую карточку, если данные поменялись
const opts = (o, v) => o.map(x => { const [ov, ol] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(ov)}"${String(ov) === String(v) ? ' selected' : ''}>${esc(ol)}</option>`; }).join('');
const field = f => {
  if (f.t === 'calc') return `<div class="calc" id="calc" aria-live="polite"></div>`;
  if (f.t === 'html') return f.h;
  const id = 'f-' + f.k, v = f.v ?? '';
  const a = `id="${id}" name="${f.k}"${f.req ? ' required' : ''}`;
  const c = f.t === 'select' ? `<select ${a}>${opts(f.o, v)}</select>`
    : f.t === 'area' ? `<textarea ${a} rows="2"${f.ph ? ` placeholder="${esc(f.ph)}"` : ''}>${esc(v)}</textarea>`
    : f.t === 'check' ? `<span class="ckb"><input ${a} type="checkbox"${v ? ' checked' : ''}><span>${f.cl}</span></span>`
    : `<input ${a} type="${f.t || 'text'}" value="${esc(v)}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ''}${f.t === 'number' ? ` min="${f.min ?? 0}" step="${f.step || 1}" inputmode="decimal"` : ''}>`;
  return `<label class="fl${f.w ? ' full' : ''}" for="${id}">${f.l}${c}${f.h2 ? `<small>${f.h2}</small>` : ''}</label>`;
};
let lastFocus;
function form(title, sub, fields, save, after, extra = '') {
  lastFocus = document.activeElement; SH = null;
  modal.innerHTML = `<form class="dlg" id="frm" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="ch" style="margin:0"><h3>${esc(title)}</h3><button type="button" class="ib" data-act="close" aria-label="Закрыть">${ic('x', 18)}</button></div><p class="sub">${sub}</p>
  <div class="fg">${fields.map(field).join('')}</div><div class="fa">${extra}<span class="sp"></span><button type="button" class="btn ghost" data-act="close">Отмена</button><button class="btn" type="submit" id="sbm">${ic('check', 16)}<span>Сохранить</span></button></div></form>`;
  modal.hidden = false;
  const frm = $('#frm');
  frm.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(frm)); $$('input[type=checkbox]', frm).forEach(c => d[c.name] = c.checked);
    const b = $('#sbm'); b.disabled = true;
    const ok = await save(d, frm);
    if (ok !== false) closeM(); else b.disabled = false;
  });
  if (after) after(frm);
  setTimeout(() => { const f = $('input:not([type=checkbox]),select', frm); if (f) f.focus(); }, 50);
}
function sheet(title, sub, html, re) {
  if (!re) lastFocus = document.activeElement;
  modal.innerHTML = `<div class="dlg wide" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="ch" style="margin:0"><div><h3>${esc(title)}</h3><p class="sub" style="margin:4px 0 0">${sub}</p></div><button type="button" class="ib" data-act="close" aria-label="Закрыть">${ic('x', 18)}</button></div>${html}</div>`;
  modal.hidden = false;
  if (!re) setTimeout(() => { const b = $('.dlg .ib', modal); if (b) b.focus(); }, 50);
}
function closeM() { modal.hidden = true; modal.innerHTML = ''; SH = null; if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus(); }
const mgrOpts = () => MGR().map(m => [m.id, m.n]);
const myMgr = () => R().r === 'mgr' ? R().id : (MGR()[0] || {}).id;
const nextNo = () => Math.max(2740, ...ORD().map(o => o.no || 0)) + 1;
const logE = (s, w = myName()) => ({ d: TODAY(), t: hm(), s, w });
const prOpts = () => [['', '— не знаю, уточню —'], ...PR().map(p => [p.id, `${p.n} — ${tg(p.p)} · свободно ${free(p)} шт`])];

/* Новая заявка из эфира: имя и телефон */
function leadForm() {
  const s = SET(), t = hm(), lv = (s.live || []).filter(x => x <= t).pop();
  form('Новая заявка', 'Имя и телефон из эфира. Заявка попадёт в колонку «Новые заявки», дальше ведёте её по воронке.', [
    { k: 'n', l: 'Имя клиента', req: 1, ph: 'Как представился в эфире' },
    { k: 'ph', l: 'Телефон', v: '+7 ', t: 'tel', req: 1 },
    { k: 'src', l: 'Откуда', t: 'select', o: [...(s.live || []).map(x => 'Эфир ' + x), 'Директ / сообщения', 'Повторный клиент', 'Другое'], v: lv ? 'Эфир ' + lv : 'Директ / сообщения' },
    { k: 'want', l: 'Что интересует', t: 'select', o: prOpts(), v: '' },
    ...(R().r === 'owner' ? [{ k: 'm', l: 'Менеджер', t: 'select', o: mgrOpts(), v: nextMgr() }] : []),
    { k: 'note', l: 'Комментарий', t: 'area', w: 1, ph: 'Например: перезвонить после 18:00' }
  ], async d => {
    const ph = d.ph.trim(); if (ph.replace(/\D/g, '').length < 10) { toast(`${ic('alert', 16)}Проверьте номер телефона`); return false; }
    const dup = ORD().find(o => o.ph.replace(/\D/g, '') === ph.replace(/\D/g, '') && o.st <= 2);
    const m = d.m || myMgr(), no = nextNo();
    const o = { no, n: d.n.trim(), ph, src: d.src, want: d.want || null, m, st: 0, day: TODAY(), t: hm(), log: [logE('Заявка внесена', `${d.src} · ${fn(who(m))}`)] };
    if (d.note.trim()) o.note = d.note.trim();
    if (!await put('orders/' + uid('o'), o)) return false;
    toast(`${ic('check', 16)}Заявка №${no} добавлена${dup ? ` — у этого номера уже есть заявка №${dup.no}` : ''}`);
    if (S.s !== 'orders' && navFor().some(n => n.id === 'orders')) go('orders');
  });
}
/* Менеджер с наименьшим числом открытых заявок */
const nextMgr = () => MGR().map(m => [m.id, ORD().filter(o => o.m === m.id && o.st <= 2).length]).sort((a, b) => a[1] - b[1])[0]?.[0];

/* Оформление заказа: город, адрес, наборы, сумма, оплата */
function orderForm(o) {
  const items = o && its(o).length ? its(o).map(x => ({ ...x })) : [{ it: o?.want || PR()[0]?.id, q: 1 }];
  const firstCity = SET().cities[0]?.n || '';
  const city = o?.city || firstCity;
  const row = (x, i) => `<div class="irow" data-i="${i}"><select name="it${i}" aria-label="Набор">${opts(PR().map(p => [p.id, `${p.n} — ${tg(p.p)} · свободно ${free(p)} шт`]), x.it)}</select><input name="q${i}" type="number" min="1" step="1" value="${x.q}" aria-label="Количество" inputmode="numeric"><button type="button" class="ib sm" data-rm="${i}" aria-label="Убрать набор"${items.length < 2 ? ' disabled' : ''}>${ic('x', 15)}</button></div>`;
  const editing = o && o.st >= 2;
  form(o ? (editing ? `Заказ №${o.no} · изменить` : `Оформить заказ · ${o.n}`) : 'Заказ без заявки',
    'Если оплата уже получена или это наложенный платёж, заказ сразу уйдёт на склад и склад получит уведомление. Иначе он будет ждать оплату.', [
    { k: 'n', l: 'Имя клиента', v: o?.n, req: 1 },
    { k: 'ph', l: 'Телефон', v: o?.ph || '+7 ', t: 'tel', req: 1 },
    { k: 'city', l: 'Город', t: 'select', o: SET().cities.map(c => [c.n, `${c.n} — доставка ${tg(c.c)}`]), v: city },
    { k: 'adr', l: 'Адрес', v: o?.adr, ph: 'Улица, дом, квартира', req: 1 },
    { t: 'html', h: `<div class="fl full"><span>Наборы и количество</span><div id="items">${items.map(row).join('')}</div><button type="button" class="mini" id="addit" style="justify-self:start">${ic('plus', 14)}Ещё набор</button></div>` },
    { k: 'sum', l: 'Сумма заказа, ₸', t: 'number', v: o?.sum ?? '', h2: 'Считается по ценам, можно изменить при скидке' },
    { k: 'dl', l: 'Доставка, ₸ (платим мы)', t: 'number', v: o?.dl ?? DLV(city) },
    { k: 'pay', l: 'Способ оплаты', t: 'select', o: PAYS, v: o?.pay || PAYS[0] },
    { k: 'paid', l: 'Оплата', t: 'check', cl: 'Оплата получена', v: o?.paid },
    ...(R().r === 'owner' ? [{ k: 'm', l: 'Менеджер', t: 'select', o: mgrOpts(), v: o?.m || nextMgr() }] : []),
    { k: 'note', l: 'Комментарий для склада', t: 'area', v: o?.note, ph: 'Например: позвонить за час до доставки', w: 1 },
    { t: 'calc' }
  ], async (d, frm) => {
    const its2 = $$('.irow', frm).map(r => ({ it: $('select', r).value, q: Math.max(1, Math.round(+$('input', r).value || 1)) }));
    const merged = []; its2.forEach(x => { const y = merged.find(z => z.it === x.it); if (y) y.q += x.q; else merged.push(x); });
    const toW = d.paid || d.pay === 'Наложенный платёж';
    const base = { n: d.n.trim(), ph: d.ph.trim(), city: d.city, adr: d.adr.trim(), items: merged, sum: Math.round(+d.sum || 0), dl: Math.round(+d.dl || 0), pay: d.pay, paid: !!d.paid, note: d.note.trim() || null, m: d.m || o?.m || myMgr() };
    if (!base.sum) { toast(`${ic('alert', 16)}Укажите сумму заказа`); return false; }
    if (o && o.st >= 3) { // склад уже видит заказ: меняем только данные
      if (!await put('orders/' + o._k, { ...base, log: [...o.log, logE('Заказ изменён')] }, 'update')) return false;
      toast(`${ic('check', 16)}Заказ №${o.no} изменён — склад видит новые данные`); return;
    }
    const st = toW ? 3 : 2, log = [...(o?.log || [{ d: TODAY(), t: hm(), s: 'Заказ создан без заявки', w: myName() }])];
    if (!o || o.st < 2) log.push(logE('Заказ оформлен', `${merged.map(x => prod(x.it).n + ' × ' + x.q).join(', ')} · ${tg(base.sum)}`));
    if (toW) log.push(logE(d.pay === 'Наложенный платёж' ? 'Наложенный платёж, передан на склад' : 'Оплата получена, передан на склад'));
    const doc = { ...(o ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== '_k')) : { no: nextNo(), src: 'Без заявки', day: TODAY(), t: hm() }), ...base, st, log };
    if (toW) { doc.cd = TODAY(); doc.ct = hm(); }
    if (!await put('orders/' + (o?._k || uid('o')), doc)) return false;
    toast(toW ? `${ic('truck', 16)}Заказ №${doc.no} передан на склад — уведомление отправлено` : `${ic('check', 16)}Заказ №${doc.no} оформлен и ждёт оплату`);
  }, frm => {
    const g = k => $(`[name="${k}"]`, frm), box = $('#items', frm);
    let touched = !!(o && o.sum);
    const read = () => $$('.irow', frm).map(r => ({ p: prod($('select', r).value), q: Math.max(1, +$('input', r).value || 1) }));
    const calc = () => {
      const a = read(), s = +g('sum').value || 0, dl = +g('dl').value || 0, cogs = sum(a.map(x => x.p.b * x.q)), set = SET();
      const net = s - cogs - dl - s * (cmr(g('m') ? g('m').value : (o?.m || myMgr())) + set.ck / 100) - set.pack;
      const toW = g('paid').checked || g('pay').value === 'Наложенный платёж';
      const short = a.filter(x => free(x.p) + (o && o.st >= 2 ? sum(its(o).filter(y => y.it === x.p.id).map(y => y.q)) : 0) < x.q);
      $('#calc').innerHTML = `${isO() ? `<div>Закуп<b>${tg(cogs)}</b></div><div>Доставка<b>${tg(dl)}</b></div><div class="pos">Прибыль с заказа<b>${tg(net)}</b></div>` : `<div>Наборов<b>${sum(a.map(x => x.q))} шт</b></div><div>Сумма<b>${tg(s)}</b></div>`}
        <div class="${toW ? 'pos' : ''}">После сохранения<b>${o && o.st >= 3 ? 'изменится на складе' : toW ? 'уйдёт на склад' : 'ждёт оплату'}</b></div>
        ${short.length ? `<div class="bad-t" style="grid-column:1/-1">${ic('alert', 14)} Не хватает на складе: ${esc(short.map(x => x.p.n).join(', '))} — склад увидит, что нужен закуп</div>` : ''}`;
      $('#sbm span').textContent = o && o.st >= 3 ? 'Сохранить' : toW ? 'Передать на склад' : 'Сохранить, ждём оплату';
    };
    const price = () => { if (!touched) g('sum').value = sum(read().map(x => x.p.p * x.q)); calc(); };
    const wire = () => { $$('.irow', frm).forEach(r => { $('select', r).onchange = price; $('input', r).oninput = price; }); $$('[data-rm]', frm).forEach(b => b.onclick = () => { if ($$('.irow', frm).length > 1) { b.closest('.irow').remove(); $$('[data-rm]', frm).forEach(x => x.disabled = $$('.irow', frm).length < 2); price(); } }); };
    $('#addit', frm).onclick = () => { const i = Date.now() % 1e6; box.insertAdjacentHTML('beforeend', row({ it: PR()[0]?.id, q: 1 }, i)); $$('[data-rm]', frm).forEach(x => x.disabled = false); wire(); price(); };
    g('city').addEventListener('change', () => { g('dl').value = DLV(g('city').value); calc(); });
    g('sum').addEventListener('input', () => { touched = true; calc(); });
    ['dl', 'pay', 'paid', 'm'].forEach(k => g(k) && g(k).addEventListener('input', calc));
    g('paid').addEventListener('change', calc);
    wire(); if (!o || !o.sum) price(); else calc();
  });
}
function refuseForm(o) {
  form(`Отказ · ${o.n}`, 'Причина нужна для отчёта: владелец видит, почему теряются заявки.', [
    { k: 'why', l: 'Причина отказа', t: 'select', o: REASONS, w: 1 },
    { k: 'whyc', l: 'Комментарий', t: 'area', w: 1, ph: 'Необязательно: подробности' }
  ], async d => {
    const ok = await put('orders/' + o._k, { st: 9, why: d.why, whyc: d.whyc.trim() || null, rd: TODAY(), pst: o.st, log: [...o.log, logE('Отказ: ' + d.why, d.whyc.trim() || myName())] }, 'update');
    if (ok) toast(`${esc(o.n)} → отказ: ${esc(d.why).toLowerCase()}`); return ok;
  });
}
function shipForm(o) {
  const me = R().r === 'wh' ? R().id : o.pk || WHS()[0]?.id;
  form(`Отправка · заказ №${o.no}`, `${esc(itxt(o))} → ${esc(o.city)}, ${esc(o.adr)}. Остаток на складе уменьшится сразу.`, [
    { k: 'svc', l: 'Служба доставки', t: 'select', o: SVC, v: o.city === (SET().cities[0] || {}).n ? SVC[0] : SVC[1] },
    { k: 'tr', l: 'Трек-номер', ph: 'Если есть' },
    { k: 'pk', l: 'Собрал и отправил', t: 'select', o: WHS().map(s => [s.id, s.n]), v: me }
  ], async d => {
    const items = its(o).map(x => ({ ...x, b: prod(x.it).b }));
    const ok = await put('orders/' + o._k, { st: 5, sd: TODAY(), shT: hm(), svc: d.svc, tr: d.tr.trim() || '', pk: d.pk, items, log: [...o.log, logE('Собран и отправлен', `${fn(who(d.pk))} · ${d.svc}${d.tr.trim() ? ' · трек ' + d.tr.trim() : ''}`)] }, 'update');
    if (!ok) return false;
    for (const x of items) { const p = D.products[x.it]; if (p) await put('products/' + x.it, { st: (p.st || 0) - x.q }, 'update'); }
    toast(`${ic('truck', 16)}№${o.no} отправлен — ${tg(o.sum)} в выручку дня`);
  });
}
function incForm(k) {
  const P = PR(); if (!P.length) return toast('Сначала добавьте наборы в настройках');
  const p0 = prod(k || P[0].id);
  form('Приход товара', 'Закуп у поставщика: остаток вырастет сразу, деньги попадут в «Оплачено поставщикам».', [
    { k: 'it', l: 'Набор', t: 'select', o: P.map(p => [p.id, `${p.n} · сейчас ${p.st || 0} шт`]), v: p0.id, w: 1 },
    { k: 'q', l: 'Количество, шт', t: 'number', v: 12, req: 1, min: 1 },
    { k: 'b', l: 'Цена закупа за штуку, ₸', t: 'number', v: p0.b, req: 1 },
    { k: 'who', l: 'Кто закупил', t: 'select', o: STAFF().map(s => [s.id, s.n]), v: R().id || WHS()[0]?.id },
    { k: 'sup', l: 'Поставщик', t: 'select', o: SET().sups.length ? SET().sups : ['—'] },
    { t: 'calc' }
  ], async d => {
    const p = prod(d.it), q = Math.max(1, Math.round(+d.q || 1)), b = Math.round(+d.b || p.b);
    if (!await put('purchases/' + uid('pu'), { d: TODAY(), t: hm(), it: p.id, q, b, who: d.who, sup: d.sup })) return false;
    await put('products/' + p.id, { st: (D.products[p.id].st || 0) + q, b }, 'update');
    toast(`${ic('check', 16)}Приход: +${q} шт «${esc(p.n)}». Теперь на складе ${(p.st || 0) + q} шт`);
  }, frm => {
    const g = n => $(`[name="${n}"]`, frm);
    const calc = () => { const p = prod(g('it').value), q = +g('q').value || 0, b = +g('b').value || 0; $('#calc').innerHTML = `<div>Сумма закупа<b>${tg(q * b)}</b></div><div>Станет на складе<b>${(p.st || 0) + q} шт</b></div><div class="pos">Наценка<b>${b ? pc((p.p / b - 1) * 100) : '—'}</b></div>`; };
    g('it').addEventListener('change', () => { g('b').value = prod(g('it').value).b; calc(); });
    ['q', 'b'].forEach(n => g(n).addEventListener('input', calc));
    calc();
  });
}
function adjForm(k) {
  const P = PR();
  form('Возврат, списание, пересчёт', 'Возврат добавляет товар на склад, списание убирает. Пересчёт ставит точный остаток после инвентаризации.', [
    { k: 'k', l: 'Что случилось', t: 'select', o: [['ret', 'Возврат на склад'], ['off', 'Списание: брак, бой'], ['inv', 'Пересчёт: точный остаток']], v: 'ret' },
    { k: 'it', l: 'Набор', t: 'select', o: P.map(p => [p.id, `${p.n} · сейчас ${p.st || 0} шт`]), v: k || P[0]?.id },
    { k: 'q', l: 'Количество, шт', t: 'number', v: 1, req: 1, h2: 'Для пересчёта — сколько штук на самом деле' },
    { k: 'w', l: 'Причина', ph: 'Например: клиент не забрал посылку', w: 1 }
  ], async d => {
    const p = prod(d.it), q = Math.max(0, Math.round(+d.q || 0)), cur = p.st || 0;
    const dq = d.k === 'ret' ? q : d.k === 'off' ? -q : q - cur;
    if (!dq) { toast('Остаток не изменился'); return; }
    const w = (d.k === 'ret' ? 'Возврат' : d.k === 'off' ? 'Списание' : 'Пересчёт') + (d.w.trim() ? ': ' + d.w.trim() : '');
    if (!await put('adjust/' + uid('a'), { d: TODAY(), t: hm(), k: d.k, it: p.id, q: dq, w, by: R().id || null })) return false;
    await put('products/' + p.id, { st: cur + dq }, 'update');
    toast(`${ic('check', 16)}«${esc(p.n)}»: ${dq > 0 ? '+' : '−'}${Math.abs(dq)} шт, теперь ${cur + dq} шт`);
  });
}
function expForm(arg) {
  const [c0, to0] = String(arg || '').split('|');
  form('Расход или выплата', 'Эфиры, бензин, связь и прочее попадут в прибыль дня. Аренда, зарплата и упаковка уже распределены по дням — их платёж сохранится в списке выплат, второй раз в прибыль не попадёт.', [
    { k: 'c', l: 'Статья', t: 'select', o: CATS.map(x => x[0]), v: c0 || 'Продвижение эфиров' },
    { k: 'v', l: 'Сумма, ₸', t: 'number', v: '', req: 1, min: 1 },
    { k: 'to', l: 'Кому (для зарплаты)', t: 'select', o: [['', '—'], ['all', 'Всей команде'], ...STAFF().map(s => [s.id, s.n])], v: to0 || '' },
    { k: 'd', l: 'Дата', t: 'date', v: TODAY() },
    { k: 'n', l: 'Комментарий', ph: 'Например: продвижение вечернего эфира', w: 1 }
  ], async d => {
    const v = Math.round(+d.v || 0); if (!v) return false;
    const e = { d: d.d || TODAY(), t: hm(), c: d.c, n: d.n.trim() || (d.to && d.to !== 'all' ? `${d.c}: ${who(d.to).n}` : d.c), v };
    if (d.to) e.to = d.to;
    if (!await put('expenses/' + uid('e'), e)) return false;
    toast(`${ic('check', 16)}${PNL[d.c] ? `Расход ${tg(v)} учтён в прибыли дня` : `Выплата ${tg(v)} записана`}`);
  });
}

/* Карточка заказа */
function orderModal(k, re) {
  const o = ORD().find(x => x._k === k); if (!o) return closeM();
  const r = R().r, own = isO(), nx = NEXT[o.st];
  const net = own && o.st >= 2 && o.st < 9 ? o.sum - sum(its(o).map(x => (x.b ?? prod(x.it).b) * x.q)) - o.dl - o.sum * (cmr(o.m) + SET().ck / 100) - SET().pack : null;
  const facts = o.st <= 1 || (o.st === 9 && !o.items)
    ? `<div>Телефон<b><a href="tel:${esc(o.ph.replace(/[^\d+]/g, ''))}">${esc(o.ph)}</a></b></div><div>Интересуется<b>${o.want ? esc(prod(o.want).n) : '—'}</b></div><div>Цена<b>${o.want ? tg(prod(o.want).p) : '—'}</b></div><div>Менеджер<b>${esc(fn(who(o.m)))}</b></div><div>Заявка<b>${dS(o.day)}, ${o.t}</b></div><div>Источник<b>${esc(o.src || '—')}</b></div>`
    : `<div>Телефон<b><a href="tel:${esc(o.ph.replace(/[^\d+]/g, ''))}">${esc(o.ph)}</a></b></div><div>Город<b>${esc(o.city)}</b></div><div>Адрес<b>${esc(o.adr)}</b></div><div>Сумма<b>${tg(o.sum)}</b></div><div>Оплата<b>${esc(o.pay)}${o.paid ? ' · получена' : o.pay === 'Наложенный платёж' ? ' · при получении' : ' · ждём'}</b></div><div>Доставка (платим мы)<b>${tg(o.dl)}</b></div><div>Менеджер<b>${esc(fn(who(o.m)))}${own ? ' · ' + tg(o.sum * cmr(o.m)) : ''}</b></div>${o.pk ? `<div>Склад<b>${esc(fn(who(o.pk)))}</b></div>` : ''}${o.tr ? `<div>Трек<b>${esc(o.svc || '')} · ${esc(o.tr)}</b></div>` : ''}${net !== null ? `<div>Прибыль с заказа<b class="${net >= 0 ? 'good-t' : 'bad-t'}">${tg(net)}</b></div>` : ''}`;
  const items = its(o).length ? `<div class="pkl big">${its(o).map(x => { const p = prod(x.it), f = free(p); return `<div class="it">${pi(p, 's')}<div class="nm"><b>${esc(p.n)}</b><span>${esc(p.art || '')} · ${tg(p.p)}${o.st >= 2 && o.st <= 4 ? ` · на складе свободно ${f} шт` : ''}</span></div><b class="qn">× ${x.q}</b></div>`; }).join('')}</div>` : '';
  const plan = { 0: ['Менеджер связался', 'Заказ оформлен', 'Оплата, передан на склад', 'Собран и отправлен', 'Доставлен'], 1: ['Заказ оформлен', 'Оплата, передан на склад', 'Собран и отправлен', 'Доставлен'], 2: ['Оплата, передан на склад', 'Склад принял', 'Собран и отправлен', 'Доставлен'], 3: ['Склад принял', 'Собран и отправлен', 'Доставлен'], 4: ['Собран и отправлен', 'Доставлен'], 5: ['Доставлен'] }[o.st] || [];
  const btns = [];
  if (o.st <= 2 && r !== 'wh') btns.push(`<button class="btn danger" data-act="rej" data-arg="${o._k}">${ic('x', 16)}Отказ</button>`);
  if (o.st === 9 && r !== 'wh') btns.push(`<button class="btn ghost" data-act="back" data-arg="${o._k}">${ic('undo', 16)}Вернуть в работу</button>`);
  if (o.st >= 2 && o.st <= 4 && r !== 'wh') btns.push(`<button class="btn ghost" data-act="edit" data-arg="${o._k}">${ic('edit', 16)}Изменить</button>`);
  if (nx && canNext(o)) btns.push(`<button class="btn" data-act="nx" data-arg="${o._k}">${ic('check', 16)}${nx[0]}</button>`);
  SH = () => orderModal(k, true);
  sheet(`Заказ №${o.no} · ${o.n}`, `${stB(o)}${o.st === 9 ? ' · ' + esc(o.why) : ''}`,
    `${items}<div class="facts">${facts}</div>${o.note ? `<div class="hint">${ic('note', 16)}<span>${esc(o.note)}</span></div>` : ''}
    <ol class="tl">${o.log.map(l => `<li><time>${l.d === TODAY() ? l.t : dS(l.d)}</time><i></i><div>${esc(l.s)}<br><span>${esc(l.w)}</span></div></li>`).join('')}${o.st !== 9 ? plan.map(s => `<li class="f"><time></time><i></i><div><span>${s}</span></div></li>`).join('') : ''}</ol>
    <div class="fa">${btns.join('')}</div>`, re);
}
function prodModal(k, re) {
  const p = prod(k), mv = moves('0000').filter(m => m.it === p.id).slice(0, 8), f = free(p), canW = R().r === 'wh';
  SH = () => prodModal(k, true);
  sheet(p.n, `${esc(p.art || '')} · ${p.pcs || '?'} ${plw(p.pcs || 0, 'предмет', 'предмета', 'предметов')} в наборе · ${badge(...stState(p))}`,
    `<div class="facts"><div>Остаток<b>${p.st || 0} шт</b></div><div>В резерве<b>${reserved(p.id)} шт</b></div><div>Свободно<b class="${f <= 0 ? 'bad-t' : ''}">${f} шт</b></div><div>Продано за 7 дней<b>${s7(p.id)} шт</b></div>${isO() ? `<div>Закуп / цена<b>${tg(p.b)} / ${tg(p.p)}</b></div><div>Маржа с набора<b>${tg(p.p - p.b)}</b></div>` : `<div>Цена<b>${tg(p.p)}</b></div>`}</div>
    <h4 style="margin:18px 0 4px">Последнее движение</h4>${mv.map(m => { const [t, c, i] = MVK[m.k] || MVK.inv; return `<div class="li"><div class="ico ${c}">${ic(i, 18)}</div><div class="tx"><b>${t}</b><span>${dS(m.d)} ${m.t || ''} · ${esc(m.w)}</span></div><div class="am ${m.q > 0 ? 'good-t' : ''}">${m.q > 0 ? '+' : '−'}${Math.abs(m.q)} шт</div></div>`; }).join('') || '<p class="sub">Движений не было</p>'}
    <div class="fa">${canW ? `<button class="btn ghost" data-act="adj" data-arg="${p.id}">${ic('undo', 16)}Возврат / списание</button><button class="btn" data-act="inc" data-arg="${p.id}">${ic('cart', 16)}Закупить</button>` : ''}</div>`, re);
}

/* Настройки */
async function saveSet(patch) { const s = { ...SET(), ...patch }; return put('settings/main', s); }
function staffForm(id) {
  const s = id ? who(id) : null;
  form(s ? s.n : 'Новый сотрудник', 'Роль определяет, какие разделы откроются у сотрудника.', [
    { k: 'n', l: 'Имя и фамилия', v: s?.n, req: 1, w: 1 },
    { k: 'role', l: 'Роль', t: 'select', o: Object.entries(ROLES), v: s?.role || 'mgr' },
    { k: 'sal', l: 'Оклад в месяц, ₸', t: 'number', v: s?.sal ?? 150000 },
    { k: 'cm', l: 'Комиссия с отправленных заказов, %', t: 'number', v: s?.cm ?? (s ? 0 : 3), step: .1 }
  ], async d => {
    const x = { ...(s || { id: uid('s') }), n: d.n.trim(), role: d.role, sal: Math.round(+d.sal || 0), cm: +d.cm || 0 };
    const staff = SET().staff.filter(y => y.id !== x.id); staff.push(x);
    return saveSet({ staff });
  }, null, s ? `<button type="button" class="btn danger" data-act="staffoff" data-arg="${s.id}">${ic('trash', 16)}Уволить</button>` : '');
}
function prodForm(id) {
  const p = id ? prod(id) : null;
  form(p ? p.n : 'Новый набор', 'Цены можно менять в любой момент: уже отправленные заказы сохраняют свою себестоимость.', [
    { k: 'n', l: 'Название', v: p?.n, req: 1, w: 1 },
    { k: 'art', l: 'Артикул', v: p?.art || 'НБ-' + (101 + PR().length) },
    { k: 'pcs', l: 'Предметов в наборе', t: 'number', v: p?.pcs ?? '' },
    { k: 'p', l: 'Цена продажи, ₸', t: 'number', v: p?.p ?? '', req: 1 },
    { k: 'b', l: 'Цена закупа, ₸', t: 'number', v: p?.b ?? '', req: 1 },
    { k: 'i', l: 'Значок', t: 'select', o: PICONS, v: p?.i || 'pot' },
    ...(p ? [] : [{ k: 'st', l: 'Остаток сейчас, шт', t: 'number', v: 0 }])
  ], async d => {
    const x = { n: d.n.trim(), art: d.art.trim(), pcs: Math.round(+d.pcs || 0), p: Math.round(+d.p || 0), b: Math.round(+d.b || 0), i: d.i };
    if (p) return put('products/' + p.id, x, 'update');
    return put('products/' + uid('p'), { ...x, st: Math.round(+d.st || 0), ord: PR().length + 1 });
  }, null, p ? `<button type="button" class="btn danger" data-act="prodoff" data-arg="${p.id}">${ic('trash', 16)}Убрать из продажи</button>` : '');
}
function cityForm(i) {
  const c = i !== undefined && i !== '' ? SET().cities[+i] : null;
  form(c ? c.n : 'Новый город', 'Стоимость доставки подставится в заказ автоматически, менеджер может её изменить.', [
    { k: 'n', l: 'Город', v: c?.n, req: 1 },
    { k: 'c', l: 'Доставка, ₸', t: 'number', v: c?.c ?? '', req: 1 }
  ], async d => {
    const cities = SET().cities.slice(), x = { n: d.n.trim(), c: Math.round(+d.c || 0) };
    if (c) cities[+i] = x; else cities.push(x);
    return saveSet({ cities });
  }, null, c ? `<button type="button" class="btn danger" data-act="citydel" data-arg="${i}">${ic('trash', 16)}Удалить</button>` : '');
}
function fixedForm() {
  const s = SET();
  form('Постоянные расходы и план', 'Аренда и оклады делятся на число дней месяца и вычитаются из прибыли каждого дня.', [
    { k: 'rent', l: 'Аренда в месяц, ₸ (склад и студия)', t: 'number', v: s.rent },
    { k: 'plan', l: 'План выручки на месяц, ₸', t: 'number', v: s.plan },
    { k: 'pack', l: 'Упаковка на один заказ, ₸', t: 'number', v: s.pack },
    { k: 'ck', l: 'Комиссия Kaspi / банка, %', t: 'number', v: s.ck, step: .01 },
    { k: 'live', l: 'Время эфиров через запятую', v: (s.live || []).join(', '), w: 1, ph: '11:00, 13:30, 19:00' },
    { k: 'sups', l: 'Поставщики, каждый с новой строки', t: 'area', v: s.sups.join('\n'), w: 1 }
  ], d => saveSet({ rent: Math.round(+d.rent || 0), plan: Math.round(+d.plan || 0), pack: Math.round(+d.pack || 0), ck: +d.ck || 0, live: d.live.split(',').map(x => x.trim()).filter(x => /^\d{1,2}:\d{2}$/.test(x)).map(x => x.padStart(5, '0')).sort(), sups: d.sups.split('\n').map(x => x.trim()).filter(Boolean) }));
}
function confirmBox(title, text, btn, fnc) {
  lastFocus = document.activeElement; SH = null;
  modal.innerHTML = `<div class="dlg" role="alertdialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3><p class="sub" style="margin:10px 0 0">${text}</p><div class="fa"><button class="btn ghost" data-act="close">Отмена</button><button class="btn danger solid" id="cfm">${btn}</button></div></div>`;
  modal.hidden = false;
  $('#cfm').onclick = async () => { $('#cfm').disabled = true; await fnc(); closeM(); };
  setTimeout(() => $('#cfm').focus(), 50);
}
function menu(btn) {
  const r = R(), m = $('#menu');
  if (!m.hidden) { m.hidden = true; return; }
  const b = btn.getBoundingClientRect();
  m.innerHTML = ME.owner || G()
    ? `<div class="mh">Смотреть систему глазами сотрудника</div><button data-act="as" data-arg="" class="${!r.as ? 'on' : ''}">${ic('user', 16)}Владелец — все разделы</button>${STAFF().filter(s => s.role === 'mgr' || s.role === 'wh').map(s => `<button data-act="as" data-arg="${s.id}" class="${S.as === s.id ? 'on' : ''}"><span class="avs">${ini(s)}</span>${esc(s.n)} · ${ROLES[s.role].toLowerCase()}</button>`).join('')}<div class="mh">Так вы проверите, что увидит каждый, не выходя из своего аккаунта.</div>`
    : `<div class="mh">${esc(ME.name || '')}</div><div class="mh">Вы работаете как ${esc(who(r.id).n)}. Сменить профиль может владелец в настройках.</div>`;
  m.style.top = b.bottom + 8 + 'px'; m.style.right = Math.max(8, innerWidth - b.right) + 'px';
  m.hidden = false;
}

/* ===== Действия ===== */
let toastT;
function toast(h, ms = 3600) { const t = $('#toast'); t.innerHTML = h; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
async function advance(k) {
  const o = ORD().find(x => x._k === k); if (!o) return;
  if (o.st === 0) { await put('orders/' + k, { st: 1, log: [...o.log, logE('Менеджер связался, в работе')] }, 'update'); return toast(`${ic('phone', 16)}${esc(o.n)} — в работе. Когда договоритесь, нажмите «Оформить заказ»`); }
  if (o.st === 1) { closeM(); return orderForm(o); }
  if (o.st === 2) { if (await put('orders/' + k, { st: 3, paid: true, cd: TODAY(), ct: hm(), log: [...o.log, logE('Оплата получена, передан на склад')] }, 'update')) toast(`${ic('truck', 16)}Заказ №${o.no} передан на склад — уведомление отправлено`); return; }
  if (o.st === 3) { const pk = R().r === 'wh' ? R().id : WHS()[0]?.id; if (await put('orders/' + k, { st: 4, pk, log: [...o.log, logE('Склад принял, собирает', fn(who(pk)))] }, 'update')) toast(`${ic('pack', 16)}№${o.no}: ${esc(fn(who(pk)))} собирает заказ`); return; }
  if (o.st === 4) {
    const short = its(o).filter(x => (D.products[x.it]?.st || 0) < x.q);
    if (short.length) return toast(`${ic('alert', 16)}На складе нет «${esc(prod(short[0].it).n)}» — сначала оформите приход`);
    closeM(); return shipForm(o);
  }
  if (o.st === 5) { if (await put('orders/' + k, { st: 6, dd: TODAY(), paid: true, log: [...o.log, logE('Доставлен клиенту', o.pay === 'Наложенный платёж' ? 'деньги от службы доставки придут через 2–3 дня' : myName())] }, 'update')) toast(`${ic('check', 16)}№${o.no} доставлен`); }
}
/* Владелец только наблюдает: рабочие действия делают менеджеры и склад */
const OPS = new Set(['lead', 'new', 'nx', 'rej', 'edit', 'back', 'inc', 'adj', 'alacc']);
const ACT = {
  lead: () => { closeM(); leadForm(); }, new: () => { closeM(); orderForm(); }, exp: a => { closeM(); expForm(a); }, close: closeM,
  inc: k => { closeM(); incForm(k); }, adj: k => { closeM(); adjForm(k); },
  alx: k => alDrop(k), alopen: k => { alDrop(k); orderModal(k); }, alacc: async k => { alDrop(k); await advance(k); if (S.s !== 'pack' && navFor().some(n => n.id === 'pack')) go('pack'); },
  allmv: () => { S.allMv = !S.allMv; render(false); },
  go: s => go(s), nx: advance, ord: k => orderModal(k), prod: k => prodModal(k),
  rej: k => { const o = ORD().find(x => x._k === k); if (o) { closeM(); refuseForm(o); } },
  edit: k => { const o = ORD().find(x => x._k === k); if (o) { closeM(); orderForm(o); } },
  back: async k => { const o = ORD().find(x => x._k === k); if (o && await put('orders/' + k, { st: o.pst ?? 1, why: null, rd: null, log: [...o.log, logE('Возвращён в работу')] }, 'update')) toast(`${esc(o.n)} снова в работе`); },
  mf: m => { S.mf = m; render(); }, sf: f => { S.sf = f; render(); }, mvf: f => { S.mvf = f; render(); },
  per: p => setPer(p), chart: m => { S.chart = m; render(false); },
  allpay: () => { S.allPay = !S.allPay; render(); },
  all: st => { S.all[st] = !S.all[st]; $('#kb').innerHTML = kanban(); },
  menu: (a, el) => menu(el),
  tour: a => a === 'menu' ? tourMenu() : a === 'here' ? tourHere() : tourStart(a),
  guest: a => { if (a === 'staff') { S.guest = 'staff'; render(false); return; } if (!a) { S.guest = ''; S.as = ''; for (const k in SB) delete SB[k]; location.reload(); return; } S.guest = '1'; S.as = a === 'owner' ? '' : a; S.s = ''; shellKey = ''; scrollTo(0, 0); render(false); toast(`${ic('check', 16)}Вы в демо. Переключать роль можно в жёлтой полосе сверху`, 5000); },
  as: id => { if (G()) { S.as = id; $('#menu').hidden = true; S.s = ''; scrollTo(0, 0); render(false); sbAlerts(); return; } S.as = id; try { localStorage.setItem('as', id); } catch { /* без памяти между визитами */ } $('#menu').hidden = true; S.s = ''; render(false); },
  req: async id => { if (ME.id) await put('requests/' + ME.id, { staff: id, at: TODAY() + ' ' + hm() }); },
  unreq: () => ME.id && del('requests/' + ME.id),
  rejreq: id => del('requests/' + id),
  revoke: id => confirmBox('Отключить сотрудника?', 'Он больше не увидит разделы системы, пока вы снова не подтвердите доступ.', 'Отключить', () => del('access/' + id)),
  staff: id => staffForm(id), pedit: id => prodForm(id), city: i => cityForm(i), fixed: fixedForm,
  staffoff: id => confirmBox('Уволить сотрудника?', 'Он пропадёт из списков и расчёта окладов. История его заказов сохранится.', 'Уволить', () => saveSet({ staff: SET().staff.map(s => s.id === id ? { ...s, off: true } : s) })),
  prodoff: id => confirmBox('Убрать набор из продажи?', 'Он пропадёт из списков заказа и склада. Отправленные заказы и отчёты сохранятся.', 'Убрать', () => put('products/' + id, { off: true }, 'update')),
  citydel: i => confirmBox('Удалить город?', 'Заказы в этот город сохранятся, но в новых заказах его не будет.', 'Удалить', () => saveSet({ cities: SET().cities.filter((_, j) => j !== +i) })),
  delexp: k => confirmBox('Удалить расход?', 'Запись пропадёт из отчётов. Восстановить её не получится.', 'Удалить', () => del('expenses/' + k)),
  demo: () => confirmBox('Удалить демо-данные?', 'Будут удалены все демонстрационные заказы, закупы, расходы, возвраты и итоги прошлых месяцев. Наборы, сотрудники, города и настройки останутся. После этого пересчитайте остатки на складе через «Возврат, списание, пересчёт». Отменить удаление нельзя.', 'Удалить демо', clearDemo),
  csv: async () => {
    const P = per(), T = tot(P.a, P.b);
    const r = [['День', 'Заказов', 'Выручка', 'Закуп', 'Доставка', 'Зарплаты', 'Аренда', 'Эфиры', 'Комиссии', 'Упаковка и прочее', 'Чистая прибыль'], ...T.days.map(x => [x.k.split('-').reverse().join('.'), x.ord, x.rev, x.cogs, x.dl, x.sal, x.rent, x.ad, x.cm + x.ck, x.pk + x.ex, x.net])];
    const txt = r.map(x => x.map(v => typeof v === 'number' ? Math.round(v) : v).join('\t')).join('\n');
    try { await navigator.clipboard.writeText(txt); toast(`${ic('check', 16)}Отчёт скопирован — вставьте в Excel или Google Таблицы`); } catch { toast('Браузер не дал скопировать — выделите таблицу вручную'); }
  }
};
async function clearDemo() {
  const list = ['orders', 'purchases', 'expenses', 'adjust', 'history', 'months'].flatMap(c => ent(c).filter(x => x.demo).map(x => c + '/' + x._k));
  let n = 0;
  for (const p of list) { if (!await put(p, null, 'delete')) break; n++; if (n % 10 === 0) { toast(`Удаляем демо-данные: ${n} из ${list.length}…`, 9000); await sleep(400); } }
  await saveSet({ demo: false });
  toast(`${ic('check', 16)}Удалено ${n} демо-записей. Можно работать`);
}
document.addEventListener('click', e => {
  const m = $('#menu');
  if (!m.hidden && !e.target.closest('#menu,[data-act=menu]')) m.hidden = true;
  const a = e.target.closest('[data-act]');
  if (!a) { if (e.target === modal) closeM(); return; }
  if (a.disabled) return;
  e.preventDefault();
  if (R().r === 'owner' && OPS.has(a.dataset.act)) return;
  ACT[a.dataset.act]?.(a.dataset.arg, a);
});
document.addEventListener('change', async e => {
  const el = e.target.closest('[data-chg]'); if (!el) return;
  if (el.dataset.chg === 'per' && el.value) setPer(el.value);
  if ((el.dataset.chg === 'pfrom' || el.dataset.chg === 'pto') && el.value) { const P = per(); setPer(el.dataset.chg === 'pfrom' ? `r:${el.value}:${P.b}` : `r:${P.a}:${el.value}`); }
  if (el.dataset.chg === 'grant' && el.value) { const id = el.dataset.uid; if (await put('access/' + id, { staff: el.value, at: TODAY() })) { await del('requests/' + id); toast(`${ic('check', 16)}Доступ открыт: ${esc(who(el.value).n)}`); } }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!modal.hidden) closeM(); $('#menu').hidden = true; }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { const q = $('#q'); if (q && q.offsetParent) { e.preventDefault(); q.focus(); } }
  if (e.key === 'Enter' && e.target.matches('[data-act][tabindex]')) { const t = e.target; ACT[t.dataset.act]?.(t.dataset.arg); }
});
/* ===== Видеоинструкция: система сама показывает, как всё работает ===== */
const TV = { on: false, name: '', i: 0, to: 0, steps: [], play: true, voice: true, tok: 0, fast: false, busy: false, ready: false, as0: '', raf: 0, el: null };
const TB = {};                       // что поменяла демонстрация — вернём как было
const CANCEL = new Error('tour-cancel');
const tw = ms => new Promise((res, rej) => { const k = TV.tok; setTimeout(() => (k === TV.tok && TV.on ? res() : rej(CANCEL)), TV.fast ? 0 : ms); });
const need = async (f, ms = 3000) => { for (let t = 0; t < ms; t += 80) { const v = f(); if (v) return v; await tw(80); } return null; };
const H3 = t => { const h = $$('#view h3').find(x => x.textContent.trim().startsWith(t)); return h && h.closest('.card'); };
const KP = i => $$('#view .k5 > *')[i];
const LC = t => $$('#view .lc').find(x => x.textContent.includes(t));
const DLG = () => $('#modal .dlg');
const isPh = () => innerWidth <= 720;
function tbRestore() {
  for (const [p, v] of Object.entries(TB)) {
    if (v.had) SB[p] = v.sb; else delete SB[p];
    const [c, id] = p.split('/');
    if (c === 'settings') D.settings = v.d ?? null; else { D[c] = { ...D[c] }; if (v.d === undefined) delete D[c][id]; else D[c][id] = v.d; }
    delete TB[p];
  }
  schedule();
}
function setRole(r) {
  if (!(ME.owner || G())) return;
  const id = r === 'mgr' ? MGR()[0]?.id : r === 'wh' ? WHS()[0]?.id : '';
  if ((S.as || '') !== (id || '')) { S.as = id || ''; S.s = ''; shellKey = ''; render(false); }
}
async function goTo(s) {
  if (S.s !== s) { go(s); await need(() => S.s === s && !view.classList.contains('out'), 3000); await tw(380); }
  else if (scrollY > 0) { scrollTo({ top: 0, behavior: 'smooth' }); await tw(350); }
}

/* --- рука-курсор и действия --- */
function cur() { let c = $('#tcur'); if (!c) { c = document.createElement('div'); c.id = 'tcur'; c.innerHTML = '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M5 2l14 9.5-6.2 1.3 3.6 7.1-2.7 1.4-3.6-7.2L5 18z" fill="#111827" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'; document.body.append(c); c.style.transform = `translate(${innerWidth / 2}px,${innerHeight - 120}px)`; } return c; }
async function point(el) {
  if (!el) return;
  if (!inView(el)) { await scrollToEl(el); }
  const r = el.getBoundingClientRect(), c = cur();
  c.classList.add('on'); c.style.transform = `translate(${r.left + Math.min(r.width / 2, 60)}px,${r.top + r.height / 2}px)`;
  await tw(650);
}
async function tap(el) {
  if (typeof el === 'function') el = await need(el);
  if (!el) return;
  await point(el); const c = cur(); c.classList.add('tap'); await tw(220); c.classList.remove('tap');
  el.click(); await tw(450);
}
async function typeIn(name, text) {
  const e = await need(() => $(`#modal [name="${name}"]`)); if (!e) return;
  await point(e); e.value = '';
  for (const ch of text) { e.value += ch; e.dispatchEvent(new Event('input', { bubbles: true })); await tw(55); }
  e.dispatchEvent(new Event('change', { bubbles: true })); await tw(250);
}
async function pickIn(name, v) {
  const e = await need(() => $(`#modal [name="${name}"]`)); if (!e) return;
  await point(e); e.value = typeof v === 'number' ? e.options[Math.min(v, e.options.length - 1)].value : v;
  e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); await tw(450);
}
const inView = el => { const r = el.getBoundingClientRect(); return r.top >= 70 && r.bottom <= innerHeight - (isPh() ? 90 : 20); };
async function scrollToEl(el) {
  const box = el.closest('.dlg');
  if (box) { el.scrollIntoView({ block: 'center', behavior: TV.fast ? 'auto' : 'smooth' }); await tw(420); return; }
  const r = el.getBoundingClientRect(), top = isPh() ? 76 : Math.max(80, (innerHeight - Math.min(r.height, innerHeight * .7)) / 2.4);
  scrollTo({ top: Math.max(0, scrollY + r.top - top), behavior: TV.fast ? 'auto' : 'smooth' }); await tw(480);
}

/* --- озвучка --- */
let ruVoice = null;
const voices = () => { try { ruVoice = speechSynthesis.getVoices().find(v => /^ru/i.test(v.lang)) || null; } catch { ruVoice = null; } };
try { voices(); speechSynthesis.onvoiceschanged = voices; } catch { /* озвучки нет */ }
function say(text) {
  return new Promise(res => {
    if (!TV.voice || !ruVoice) return res();
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/₸/g, 'тенге').replace(/→/g, ', ').replace(/−/g, 'минус ').replace(/×/g, 'на'));
      u.voice = ruVoice; u.lang = ruVoice.lang; u.rate = 1.05; u.onend = u.onerror = () => res();
      setTimeout(res, Math.max(9000, text.length * 110));
      speechSynthesis.speak(u);
    } catch { res(); }
  });
}

/* --- экран инструкции --- */
function tourUI() {
  let t = $('#tour'); if (t) return t;
  t = document.createElement('div'); t.id = 'tour';
  t.innerHTML = `<div class="tblk"></div><div class="tspot"></div><div class="tcard" role="dialog" aria-live="polite"><div class="tbar"><i></i></div><div class="thd"><span class="tch"></span><span class="tno"></span></div><h4></h4><p></p><div class="tex"></div>
    <div class="tct"><button class="ib sm" data-t="back" aria-label="Назад">${ic('undo', 16)}</button><button class="btn sm tpl" data-t="play"></button><button class="btn ghost sm" data-t="next">Далее ${ic('arrow', 14)}</button><span class="sp"></span>${ruVoice ? `<button class="ib sm tvo" data-t="voice" aria-label="Озвучка"></button>` : ''}<button class="ib sm" data-t="close" aria-label="Закрыть">${ic('x', 16)}</button></div></div>`;
  document.body.append(t);
  t.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; e.stopPropagation(); ({ back: tBack, next: tNext, play: tPlay, close: tourEnd, voice: tVoice })[b.dataset.t]?.(); });
  return t;
}
const PLAY_I = '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
const PAUSE_I = '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M7 4h3.6v16H7zM13.4 4H17v16h-3.6z" fill="currentColor"/></svg>';
const VOL_I = on => `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke="none"/>${on ? '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`;
function paintCtl() {
  const t = $('#tour'); if (!t) return;
  $('.tpl', t).innerHTML = TV.play ? PAUSE_I + 'Пауза' : PLAY_I + (TV.ready ? 'Дальше' : 'Смотреть');
  const v = $('.tvo', t); if (v) { v.innerHTML = VOL_I(TV.voice); v.classList.toggle('off', !TV.voice); }
  $('.tbar', t).classList.toggle('paused', !TV.play);
  t.classList.toggle('fin', TV.ready && !TV.play);
}
function place() {
  if (!TV.on) return;
  const t = $('#tour'), st = TV.steps[TV.i]; if (!t || !st) return;
  const spot = $('.tspot', t), card = $('.tcard', t);
  let els = st.el ? st.el() : null; if (els && !Array.isArray(els)) els = [els]; els = (els || []).filter(Boolean);
  if (els.length) {
    const rs = els.map(e => e.getBoundingClientRect()), pad = 8;
    let l = Math.min(...rs.map(r => r.left)) - pad, tp = Math.min(...rs.map(r => r.top)) - pad, rr = Math.max(...rs.map(r => r.right)) + pad, b = Math.max(...rs.map(r => r.bottom)) + pad;
    tp = Math.max(tp, 4); b = Math.min(b, innerHeight - 4); l = Math.max(l, 4); rr = Math.min(rr, innerWidth - 4);
    Object.assign(spot.style, { left: l + 'px', top: tp + 'px', width: Math.max(0, rr - l) + 'px', height: Math.max(0, b - tp) + 'px', opacity: 1 });
    const cw = card.offsetWidth, ch = card.offsetHeight;
    if (isPh()) { const low = (tp + b) / 2 > innerHeight * .5; card.style.left = '10px'; card.style.top = low ? '10px' : ''; card.style.bottom = low ? '' : 'calc(74px + env(safe-area-inset-bottom))'; }
    else {
      let y = b + 14 + ch < innerHeight - 10 ? b + 14 : tp - 14 - ch > 10 ? tp - 14 - ch : innerHeight - ch - 20;
      let x = Math.min(Math.max(12, l), innerWidth - cw - 12);
      if (y === innerHeight - ch - 20 && rr + 16 + cw < innerWidth) { x = rr + 16; y = Math.min(Math.max(12, tp), innerHeight - ch - 12); }
      card.style.left = x + 'px'; card.style.top = y + 'px'; card.style.bottom = '';
    }
  } else {
    Object.assign(spot.style, { left: innerWidth / 2 + 'px', top: innerHeight / 2 + 'px', width: '0px', height: '0px', opacity: 0 });
    card.style.left = Math.max(10, (innerWidth - card.offsetWidth) / 2) + 'px'; card.style.top = Math.max(10, (innerHeight - card.offsetHeight) / 2.2) + 'px'; card.style.bottom = '';
  }
}
function loop() { place(); if (TV.on) TV.raf = requestAnimationFrame(loop); }

async function runStep(i) {
  const k = ++TV.tok, st = TV.steps[i]; TV.i = i; TV.ready = false; TV.fast = false; TV.busy = true;
  try { speechSynthesis.cancel(); } catch { /* нет озвучки */ }
  const t = tourUI(), card = $('.tcard', t);
  card.classList.add('swap');
  try {
    if (st.role) setRole(st.role);
    if (st.go) { if (!modal.hidden) closeM(); await goTo(st.go); }
    if (st.per) { setPer(st.per); await tw(250); }
    if (st.pre) await st.pre();
    const e0 = st.el && st.el(), first = Array.isArray(e0) ? e0[0] : e0;
    if (first && !inView(first)) await scrollToEl(first);
  } catch (e) { if (e !== CANCEL) console.warn(e); if (k !== TV.tok) return; }
  if (k !== TV.tok) return;
  $('.tch', t).textContent = st.ch || ''; $('.tno', t).textContent = `${i - TV.from + 1} из ${TV.to - TV.from + 1}`;
  $('h4', t).textContent = st.t; $('p', t).innerHTML = st.x; $('.tex', t).innerHTML = st.ex ? st.ex() : '';
  card.classList.remove('swap'); $('.tcur')?.classList.remove('on');
  const read = Math.max(4200, st.x.replace(/<[^>]+>/g, '').length * 62);
  const bar = $('.tbar i', t); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = `tprog ${read}ms linear forwards`;
  paintCtl();
  const talk = say(st.t + '. ' + st.x.replace(/<[^>]+>/g, ''));
  let act = Promise.resolve();
  if (st.do) act = (async () => { await tw(900); await st.do(); })().catch(e => { if (e !== CANCEL) console.warn(e); });
  await Promise.all([act, talk, new Promise(r => setTimeout(r, read))]);
  if (k !== TV.tok) return;
  TV.busy = false; TV.ready = true; $('.tcur')?.classList.remove('on'); paintCtl();
  if (TV.play) setTimeout(() => { if (k === TV.tok && TV.play) tNext(); }, 700);
}
function tNext() {
  if (!TV.on) return;
  if (TV.busy && TV.steps[TV.i].do && !TV.fast) { TV.fast = true; const k = TV.tok; const w = setInterval(() => { if (k !== TV.tok) return clearInterval(w); if (!TV.busy) { clearInterval(w); tNext(); } }, 60); try { speechSynthesis.cancel(); } catch { /* */ } return; }
  if (TV.i >= TV.to) return tourEnd(true);
  runStep(TV.i + 1);
}
function tBack() {
  if (!TV.on) return;
  const st = TV.steps[TV.i];
  if (st.live) {                     // живую демонстрацию переигрываем с начала главы
    tbRestore(); closeM(); $$('#alerts .al').forEach(x => { x.outerHTML = ''; });
    let j = TV.i; while (j > TV.from && TV.steps[j - 1].live && !TV.steps[j].start) j--;
    if (j === TV.i && j > TV.from) { j--; while (j > TV.from && !TV.steps[j].start) j--; }
    return runStep(Math.max(TV.from, j));
  }
  if (TV.i > TV.from) runStep(TV.i - 1); else runStep(TV.i);
}
function tPlay() { TV.play = !TV.play; try { TV.play ? speechSynthesis.resume() : speechSynthesis.pause(); } catch { /* */ } paintCtl(); if (TV.play && TV.ready) tNext(); }
function tVoice() { TV.voice = !TV.voice; if (!TV.voice) try { speechSynthesis.cancel(); } catch { /* */ } try { localStorage.setItem('tvoice', TV.voice ? '1' : '0'); } catch { /* */ } paintCtl(); }

function tourStart(name, sec) {
  const steps = TOURS[name](); if (!steps.length) return;
  if (!ME.owner && !hasAcc() && SET().demo && !S.guest) S.guest = '1';
  if (TV.on) tourEnd(false, true);
  closeM(); $('#menu').hidden = true;
  steps.forEach((s, i) => { s.start = i === 0 || s.ch !== steps[i - 1].ch; });
  let from = 0, to = steps.length - 1;
  if (sec) { const a = steps.findIndex(s => s.sec === sec); if (a >= 0) { from = a; to = a; while (to + 1 < steps.length && steps[to + 1].sec === sec) to++; } }
  Object.assign(TV, { on: true, name, steps, from, to, play: true, as0: S.as || '' });
  try { TV.voice = localStorage.getItem('tvoice') !== '0'; } catch { TV.voice = true; }
  document.documentElement.classList.add('touring');
  tourUI(); cancelAnimationFrame(TV.raf); loop();
  runStep(from);
}
function tourEnd(done, quiet) {
  if (!TV.on) return;
  const name = TV.name, sec = TV.to < TV.steps.length - 1 || TV.from > 0;
  TV.on = false; TV.tok++; cancelAnimationFrame(TV.raf);
  try { speechSynthesis.cancel(); } catch { /* */ }
  $('#tour')?.remove(); $('#tcur')?.remove(); document.documentElement.classList.remove('touring');
  closeM(); $$('#alerts .al').forEach(x => { x.outerHTML = ''; });
  tbRestore();
  if (ME.owner || G()) { S.as = TV.as0; S.s = ''; shellKey = ''; render(false); }
  scrollTo({ top: 0 });
  if (done && !quiet) tourDone(name, sec);
}
function tourDone(name, sec) {
  const left = tourList().filter(x => x[0] !== name);
  form('Инструкция закончилась', sec ? 'Вы посмотрели этот раздел. Можно посмотреть всю инструкцию целиком или другие роли.' : 'Всё, что вы видели, — демонстрация: данные вернулись как были. Теперь можно попробовать самому.', [
    { t: 'html', h: `<div class="tlist">${(sec ? tourList().filter(x => x[0] === name) : []).concat(left).map(([k, t, d, i]) => `<button type="button" class="dm1" data-act="tour" data-arg="${k}"><span class="ico">${ic(i, 22)}</span><span><b>${sec && k === name ? 'Вся инструкция: ' + t.toLowerCase() : t}</b><small>${d}</small></span>${PLAY_I}</button>`).join('')}</div>` }
  ], async () => true);
  const s = $('#sbm span'); if (s) s.textContent = 'Понятно';
  const c = $('#modal .fa .btn.ghost[data-act="close"]'); if (c) c.style.display = 'none';
}
function tourList() {
  const r = R().r, all = ME.owner || G() || (!!SET().demo && !hasAcc());
  return [
    ['owner', 'Как владелец видит бизнес', 'прибыль по дням, окупаемость, склад, финансы, команда', 'grid'],
    ['mgr', 'Как работает менеджер', 'заявка из эфира → звонок → заказ → оплата → склад', 'inbox'],
    ['wh', 'Как работает склад', 'уведомление → сборка → отправка → приход товара', 'pack']
  ].filter(([k]) => all || k === r);
}
function tourMenu() {
  form('Видеоинструкция', 'Система сама пройдёт по разделам: подсветит нужное, нажмёт кнопки и объяснит, как всё считается. Можно ставить на паузу и листать назад. Ваши данные не меняются.', [
    { t: 'html', h: `<div class="tlist">${tourList().map(([k, t, d, i]) => `<button type="button" class="dm1" data-act="tour" data-arg="${k}"><span class="ico">${ic(i, 22)}</span><span><b>${t}</b><small>${d}</small></span>${PLAY_I}</button>`).join('')}</div>` }
  ], async () => true);
  const s = $('#sbm'); if (s) s.style.display = 'none';
  const c = $('#modal .fa [data-act="close"]'); if (c) c.textContent = 'Закрыть';
}
function tourHere() {
  const r = R().r;
  if (r === 'mgr') return tourStart('mgr');
  if (r === 'wh') return tourStart('wh', S.s === 'stock' ? 'wstock' : null);
  tourStart('owner', S.s);
}

/* --- сценарии --- */
const TOURS = {
  owner: () => {
    const ch = 'Владелец';
    return [
      { sec: 'dash', ch: ch + ' · Обзор', role: 'owner', go: 'dash', per: 'yest', el: () => $('#view .lead .ph'), t: 'Сколько заработали чистыми', x: 'Самая важная цифра — сверху: сколько бизнес заработал <b>чистыми</b> за выбранный период. Это деньги, которые остались после закупа товара, доставки, комиссий, рекламы эфиров, зарплат и аренды.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => $('#view .pbar'), t: 'Выбор периода', x: 'Период выбирается в один клик: сегодня, вчера, 7, 14 или 30 дней, этот или прошлый месяц — или свои даты «с … по …». Все цифры на странице сразу пересчитываются.',
        do: async () => { const c = l => () => $$('#view .pbar .chip').find(b => b.textContent.trim() === l); await tap(c('7 дней')); await tw(900); await tap(c('Сегодня')); await tw(900); await tap(c('Вчера')); } },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => KP(0), t: 'Как считается чистая прибыль', x: 'Выручка отправленных заказов <b>минус</b> закуп проданного товара, доставка, комиссии менеджеров и Kaspi, упаковка, реклама эфиров и прочие расходы. Зарплаты и аренда делятся по дням месяца. Справа — сравнение с прошлым таким же периодом.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => [KP(1), KP(2)], t: 'Выручка и расходы', x: 'Выручка — сумма заказов, которые склад отправил. Расходы — всё, что ушло: отдельно закуп проданного товара и отдельно прочие расходы.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => [KP(3), KP(4)], t: 'Заказы и заявки', x: 'Сколько заказов отправлено и сколько заявок пришло из эфиров. Конверсия показывает, какая доля заявок дошла до оплаты.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => $('#view [data-chart]')?.closest('.card'), t: 'График по дням', x: 'Светлый столбец — выручка дня, синий — чистая прибыль. Пунктир — план продаж на день. Наведите на столбец, чтобы увидеть расходы этого дня.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('Окупаемость'), t: 'Окупаемость', x: 'Сколько прибыли приносит каждый тенге расходов, сколько выручки даёт 1 ₸ на продвижение эфиров, сколько стоит одна заявка и одна продажа, валовая маржа и сколько заплачено поставщикам.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('Куда ушли деньги'), t: 'Куда ушли деньги', x: 'Все расходы по статьям: в тенге и в доле от всех трат. Сразу видно, что больше всего съедает прибыль.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('Эфиры'), t: 'Эфиры → заказы', x: 'Воронка: сколько заявок пришло, сколько передано на склад и сколько отправлено. Ниже — причины отказов, которые указывают менеджеры.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('Менеджеры'), t: 'Менеджеры', x: 'Кто сколько продал за период: заявки, переданные на склад, отказы и конверсия каждого менеджера.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('По дням'), t: 'Заработок по дням', x: 'Таблица по дням: вчера заработали столько, позавчера — столько. Заявки, заказы, штуки товара, выручка, расходы и чистая прибыль каждого дня.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('Что продали'), t: 'Что продали', x: 'Какие наборы продали за период: сколько штук, на какую сумму и сколько прибыли с продаж принёс каждый.' },
      { sec: 'orders', ch: ch + ' · Воронка', go: 'orders', el: () => $('#view .kb'), t: 'Где сейчас каждая заявка', x: 'Воронка продаж: новые заявки → в работе → ждут оплату → на складе → отправлены → доставлены. Владелец только наблюдает — заявки ведут менеджеры.' },
      { sec: 'orders', ch: ch + ' · Воронка', el: () => DLG() || $('#view .kb .lc'), t: 'История любого заказа', x: 'Нажмите на карточку — откроется весь путь заказа: когда пришла заявка, кто звонил, когда оформили, приняли оплату, собрали и отправили.', do: async () => { await tap(() => $$('#view .kb .lc')[1] || $('#view .kb .lc')); } },
      { sec: 'pack', ch: ch + ' · Сборка', go: 'pack', el: () => $('#view .kb'), t: 'Сборка на складе', x: 'Оплаченные заказы, которые ждут склад, которые сейчас собирают, и отправленные сегодня — с трек-номерами.' },
      { sec: 'stock', ch: ch + ' · Склад', go: 'stock', el: () => $('#view .k5'), t: 'Остатки на складе', x: 'Сколько штук лежит на складе и на какую сумму — в закупочных ценах и в ценах продажи. Сколько в резерве под заказы, сколько продано и пришло за период.' },
      { sec: 'stock', ch: ch + ' · Склад', el: () => H3('Движение товара'), t: 'Движение товара', x: 'По каждому набору: остаток на начало + приход − продано ± возвраты и списания = остаток на конец. Рядом — выручка, себестоимость и прибыль с продаж.' },
      { sec: 'money', ch: ch + ' · Финансы', go: 'money', el: () => $('#view .k5'), t: 'Финансы', x: 'Выручка, закуп проданного, прочие расходы и чистая прибыль за выбранный период — со сравнением с прошлым периодом.' },
      { sec: 'money', ch: ch + ' · Финансы', el: () => H3('Прибыль и убытки'), t: 'Прибыль и убытки', x: 'Отчёт по строкам: от выручки отнимаются закуп, доставка, комиссии, упаковка, эфиры, зарплаты и аренда — внизу остаётся чистая прибыль.' },
      { sec: 'money', ch: ch + ' · Финансы', el: () => H3('Закуп и платежи'), t: 'Все платежи', x: 'Закупы у поставщиков и расходы за период. Кнопка «Скопировать отчёт» сверху даёт таблицу для Excel или Google Таблиц.' },
      { sec: 'team', ch: ch + ' · Команда', go: 'team', el: () => H3('Зарплаты и комиссии'), t: 'Зарплаты и комиссии', x: 'Оклад каждого сотрудника, комиссия менеджера с проданного и итог к выплате за месяц — считаются сами.' },
      { sec: 'settings', ch: ch + ' · Настройки', go: 'settings', el: () => H3('Наборы посуды'), t: 'Настройки', x: 'Здесь наборы и цены, сотрудники и их доступ, стоимость доставки по городам, аренда и план продаж. Изменения сразу попадают в расчёты.' },
      { sec: 'end', ch: ch, go: 'dash', el: null, t: 'Всё считается само', x: 'Владельцу ничего не нужно вносить: цифры собираются из работы менеджеров и склада в реальном времени. Дальше можно посмотреть, как работают менеджер и склад.' }
    ];
  },
  mgr: () => {
    const ch = 'Менеджер', nm = 'Асель Бекова'; let rejDone = 0;
    const card = () => LC(nm), nx = () => card()?.querySelector('[data-act="nx"]');
    return [
      { ch, live: 1, role: 'mgr', go: 'orders', el: () => $('#view .lead'), t: 'Своя воронка', x: 'Менеджер видит только свои заявки: новые, в работе, переданные на склад, свои продажи за месяц и свою комиссию.' },
      { ch, live: 1, el: () => $('#view .k5 .hero'), t: 'Комиссия считается сама', x: 'Комиссия — процент от суммы отправленных заказов. Чем больше заявок менеджер доводит до оплаты, тем больше получает.' },
      { ch, live: 1, el: () => DLG() || $('#view .lead .pa'), t: 'Новая заявка из эфира', x: 'В эфире зритель оставил имя и телефон. Менеджер нажимает «Новая заявка» и вносит их — это занимает 10 секунд.',
        do: async () => { await tap(() => $('#view .lead [data-act="lead"]')); await typeIn('n', nm); await typeIn('ph', '+7 707 555 12 34'); await pickIn('want', 3); await tap(() => $('#sbm')); } },
      { ch, live: 1, el: card, t: 'Заявка в колонке «Новые»', x: 'Заявка появилась в воронке. Менеджер звонит клиенту и нажимает «Позвонил» — заявка переходит в работу.', do: async () => { await tw(1200); await tap(nx); } },
      { ch, live: 1, el: () => DLG() || card(), t: 'Оформление заказа', x: 'Договорились — «Оформить заказ». Город (доставка подставится сама), адрес, наборы и количество. Сумма считается по ценам автоматически.',
        do: async () => { await tap(nx); await pickIn('city', 2); await typeIn('adr', 'пр. Мангилик Ел, 55, кв. 12'); const q = $('#modal [name="q0"]'); if (q) { await point(q); q.value = '2'; q.dispatchEvent(new Event('input', { bubbles: true })); await tw(500); } await point($('#modal [name="sum"]')); await tw(500); await tap(() => $('#sbm')); } },
      { ch, live: 1, el: card, t: 'Ждём оплату', x: 'Заказ оформлен и ждёт оплату. Клиент перевёл деньги на Kaspi — менеджер нажимает «Оплата получена».', do: async () => { await tw(1400); await tap(nx); } },
      { ch, live: 1, el: card, t: 'Заказ ушёл на склад', x: 'Готово: заказ сразу появился у склада, и склад получил уведомление со звуком. Комиссия начислится, когда склад отправит заказ.' },
      { ch, live: 1, el: () => DLG() || (rejDone ? H3('Отказы сегодня') : $$('#view .kb .lc').find(x => !x.textContent.includes(nm))), t: 'Если клиент отказался', x: 'Открываем заявку, нажимаем «Отказ» и выбираем причину: «дорого», «не берёт трубку» и другие. Так владелец видит, почему теряются продажи.',
        do: async () => { await tap(() => $$('#view .kb .lc').find(x => !x.textContent.includes(nm))); await tap(() => $('#modal [data-act="rej"]')); await pickIn('why', 1); await tap(() => $('#sbm')); rejDone = 1; } },
      { ch, live: 1, el: () => H3('Причины отказов'), t: 'Причины отказов', x: 'Все причины собираются в статистику — и у менеджера, и у владельца.' },
      { ch, live: 1, el: () => H3('Что есть в наличии'), t: 'Что есть в наличии', x: 'Внизу — сколько каждого набора свободно на складе, чтобы не продать то, чего нет. Закупочные цены менеджер не видит.' }
    ];
  },
  wh: () => {
    const ch = 'Склад', nm = 'Динара Алиева';
    const card = () => LC(nm), nx = () => card()?.querySelector('[data-act="nx"]');
    const mk = async () => {
      if (ORD().some(o => o.n === nm)) return;
      const p = PR().find(x => free(x) > 3) || PR()[0], t = TODAY(), no = Math.max(0, ...ORD().map(o => o.no || 0)) + 1, c = SET().cities[0] || { n: 'Алматы', c: 1500 };
      const o = { no, n: nm, ph: '+7 701 222 33 44', src: 'Эфир', m: MGR()[0]?.id || null, st: 3, day: t, t: hm(), city: c.n, dl: c.c || 0, adr: 'ул. Сатпаева, 30, кв. 7', items: [{ it: p.id, q: 2, b: p.b }], sum: p.p * 2, pay: 'Kaspi перевод', paid: true, cd: t, ct: hm(), log: [logE('Заявка из эфира'), logE('Заказ оформлен'), logE('Оплата получена, передан на склад')] };
      const id = uid('tour'); await put('orders/' + id, o);
      notify({ docChanges: () => [{ type: 'modified', doc: { id, data: () => o, metadata: {} } }] }, { ...o, st: 2 });
    };
    return [
      { ch, live: 1, role: 'wh', go: 'pack', pre: mk, el: () => $('#alerts .al'), t: 'Пришёл новый заказ', x: 'Как только менеджер отметил оплату, складу приходит уведомление со звуком: номер заказа, адрес, что собрать и сумма.' },
      { ch, live: 1, el: card, t: 'Принять в сборку', x: 'Складчик нажимает «Принять в сборку». Заказ переходит в «Собираются», и все видят, кто его собирает.', do: async () => { await tap(() => $('#alerts [data-act="alacc"]')); } },
      { ch, live: 1, el: card, t: 'Всё для сборки в карточке', x: 'В карточке: какие наборы и сколько штук, адрес, телефон клиента и способ оплаты. Если товара не хватает — карточка предупредит.' },
      { ch, live: 1, el: () => DLG() || card(), t: 'Отправка с трек-номером', x: 'Собрали — «Отправить»: выбираем службу доставки и вводим трек-номер. Остаток на складе уменьшится сам.',
        do: async () => { await tap(nx); await pickIn('svc', 1); await typeIn('tr', 'KZ482910375'); await tap(() => $('#sbm')); } },
      { ch, live: 1, el: card, t: 'Заказ отправлен', x: 'Заказ в колонке «Отправлены сегодня». Выручка сразу попала в отчёт владельца, а менеджеру начислилась комиссия.' },
      { ch, live: 1, sec: 'wstock', el: () => DLG() || $('#view .lead .pa'), t: 'Приход товара', x: 'Привезли товар от поставщика — «Приход товара»: выбираем набор, количество и цену закупа. Остаток вырастет сразу, платёж попадёт владельцу в финансы.',
        do: async () => { await tap(() => $('#view .lead [data-act="inc"]')); await typeIn('q', '20'); await tap(() => $('#sbm')); } },
      { ch, live: 1, sec: 'wstock', go: 'stock', per: 'today', el: () => H3('Журнал операций'), t: 'Журнал склада', x: 'Каждый приход, отправка, возврат и списание записываются в журнал — с датой, временем и тем, кто это сделал.' },
      { ch, live: 1, sec: 'wstock', el: () => $('#view .lead [data-act="adj"]'), t: 'Возврат или списание', x: 'Клиент вернул товар или нашли брак — «Возврат или списание». Остаток поправится автоматически, а владелец увидит это в движении товара.' }
    ];
  }
};

document.addEventListener('keydown', e => {
  if (!TV.on) return;
  const k = { Escape: tourEnd, ArrowRight: tNext, ArrowLeft: tBack, ' ': tPlay }[e.key];
  if (k) { e.preventDefault(); e.stopImmediatePropagation(); k(); }
}, true);
addEventListener('hashchange', route);
render();
boot();
}
