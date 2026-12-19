/* Посуда · учёт. Заявки из эфиров, воронка менеджеров, склад, финансы.
   Данные хранятся в общей базе артефакта и обновляются у всех в реальном времени. */
{
/* ===== Утилиты ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('ru-RU');
const num = n => (n < 0 ? '−' : '') + nf.format(Math.abs(Math.round(n || 0)));
const tg = n => num(n) + '\u00a0₸';
const mln = n => (n < 0 ? '−' : '') + (Math.abs(n) / 1e6).toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '\u00a0млн\u00a0₸';
const tys = n => (n < 0 ? '−' : '') + nf.format(Math.round(Math.abs(n) / 1000)) + '\u00a0тыс\u00a0₸';
const big = n => Math.abs(n) >= 1e6 ? mln(n) : tg(n);
const sgn = n => (n > 0 ? '+' : n < 0 ? '−' : '') + nf.format(Math.abs(Math.round(n))) + '%';
const pc = n => isFinite(n) ? (Math.round(n * 10) / 10).toLocaleString('ru-RU') + '%' : '—';
const FMT = { num, tg, mln, tys, big, pct: sgn, p: pc, sht: n => num(n) + '\u00a0шт' };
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
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  note: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3.5"/>',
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
/* Оплата: способ (наличные, Kaspi, карта другого банка, рассрочка) и сколько оплачено (100%, предоплата, при получении) */
const PM = ['Наличные', 'Kaspi', 'Банк', 'Рассрочка'];
const PML = { 'Банк': 'Другой банк' };
const BANKS = ['Halyk Bank', 'Freedom Bank', 'Jusan Bank', 'ForteBank', 'Bank CenterCredit', 'Home Credit Bank', 'Bereke Bank', 'Евразийский банк', 'Другой банк'];
const RBANKS = ['Kaspi', 'Halyk Bank', 'Home Credit Bank'];
const TERMS = [3, 6, 12, 24];
const PMODE = [['full', 'Оплачено 100%'], ['pre', 'Предоплата'], ['cod', 'При получении']];
const PAYOLD = { 'Kaspi перевод': 'Kaspi', 'Наличные курьеру': 'Наличные', 'Карта / терминал': 'Банк', 'Карта / банк': 'Банк' };
const SRC = ['Повторный клиент', 'Instagram', 'WhatsApp', 'По рекомендации', 'Другое'];
/* Старые записи «Эфир 11:00» показываем как «TikTok эфир 11:00» */
const srcN = x => x && /^Эфир/.test(x) ? 'TikTok эфир' + x.slice(4) : x;
/* Откуда клиент: сначала эфиры по времени из настроек, потом другие источники. По умолчанию — последний начавшийся эфир */
const srcOpts = () => [...(SET().live || []).map(x => 'TikTok эфир ' + x), 'TikTok эфир (другое время)', ...SRC];
const srcNow = () => { const t = hm(), l = (SET().live || []).filter(x => x <= t).pop() || (SET().live || [])[0]; return l ? 'TikTok эфир ' + l : srcOpts()[0]; };
const WEXP = 'Склад: мелочи';
const SVC = ['Курьер по городу', 'Транспортная компания', 'Казпочта', 'Самовывоз'];
/* Статьи расходов. pnl: попадает в прибыль дня. Аренда, зарплата и упаковка уже распределены по дням — платёж идёт в выплаты. */
const CATS = [
  ['Продвижение эфиров', 1], ['Таргет', 1], ['Продукты', 1], ['Расходники', 1], ['Рабочие телефоны', 1], ['Коммунальные услуги', 1], ['Вакансии', 1], ['Бензин и транспорт', 1], ['Прочее', 1],
  [WEXP, 1], ['Зарплата', 0], ['Аванс', 0], ['Аренда', 0], ['Упаковка: коробки, плёнка', 0]
];
const PNL = Object.fromEntries([...CATS, ['Связь и сервисы', 1], ['Премии', 1], ['Ремонт и хозтовары', 1], ['Зарплата и аванс', 0]]);
/* Раздел администратора: его статьи расходов */
const ADMC = [['Зарплата', 'user', 'оклад и бонусы'], ['Аванс', 'user', 'выдали вперёд'], ['Аренда', 'lock', 'склад, офис, студия'], ['Коммунальные услуги', 'note', 'свет, вода, интернет'], ['Продвижение эфиров', 'live', 'TikTok эфиры'], ['Таргет', 'bell', 'реклама в соцсетях'], ['Вакансии', 'users', 'поиск сотрудников'], ['Продукты', 'cart', 'для команды'], ['Расходники', 'box', 'скотч, пакеты, коробки'], ['Рабочие телефоны', 'phone', 'связь, телефоны']];
const ADMN = ADMC.map(x => x[0]);
/* Как статья называется на экране: зарплата записывается вместе с бонусом */
const ACL = c => c === 'Зарплата' ? 'Зарплата и бонусы' : c;
const ROLES = { adm: 'Администратор', am: 'Админ и менеджер', mgr: 'Менеджер', team: 'Общий аккаунт', wh: 'Склад', host: 'Ведущая эфиров', other: 'Другое' };
const DEF = { staff: [], cities: [], rent: 0, ck: 0.95, pack: 600, plan: 0, sups: [], live: [] };
const NOG = 'Без подарка';

/* ===== Данные ===== */
const COLS = ['products', 'orders', 'purchases', 'expenses', 'adjust', 'history', 'months', 'access', 'requests'];
const D = Object.fromEntries(COLS.map(c => [c, {}]));
D.settings = null;
let db = null, U = null, VER = 0, AS = null;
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
const MGR = () => STAFF().filter(s => s.role === 'mgr' || s.role === 'am');
const WHS = () => STAFF().filter(s => s.role === 'wh' || s.role === 'adm');
const WH1 = () => STAFF().find(s => s.role === 'wh');
const ADM1 = () => STAFF().find(s => s.role === 'adm');
/* Админ и менеджер в одном лице: продаёт как менеджер и ведёт расходы и зарплату */
const AM1 = () => STAFF().find(s => s.role === 'am');
/* Общий аккаунт менеджеров: в каждой карточке клиента менеджер выбирает своё имя */
const TEAM = () => STAFF().find(s => s.role === 'team');
const MG1 = () => TEAM() || MGR()[0];
const rOf = (s, as) => ({ r: ['host', 'other', 'team', 'am'].includes(s.role) ? 'mgr' : s.role, id: s.id, ...(s.role === 'team' ? { team: 1 } : {}), ...(s.role === 'am' ? { adm: 1 } : {}), ...(as ? { as: true } : {}) });
const isTeam = () => !!R().team;
const isWh = () => R().r === 'wh' || R().r === 'adm';
/* Доставка по Алматы: везут ребята со склада, каждый отмечает себя */
const CITY0 = 'Алматы';
const isLoc = o => String(o.city || '').trim().toLowerCase() === CITY0.toLowerCase();
const needDlv = o => isLoc(o) && isSale(o) && o.st !== 6 && !o.dv;
/* Другие города: склад упаковывает и отправляет службой доставки */
const needShip = o => !isLoc(o) && isSale(o) && o.st !== 6 && !o.sh;
const SHV = ['Казпочта', 'CDEK', 'Яндекс Доставка', 'Автобус / такси', 'Другое'];
const shLine = o => o.sh ? `Отправил(а) ${fn(who(o.sh.w))} · ${o.sh.svc || ''}${o.sh.trk ? ' · трек ' + o.sh.trk : ''} · ${o.sh.d === TODAY() ? 'сегодня' : dS(o.sh.d)}` : 'Ждёт отправки';
const wayLine = o => isLoc(o) ? dvLine(o) : shLine(o);
const wayDone = o => isLoc(o) ? !!o.dv : !!o.sh;
/* Кто платит за доставку: по Алматы бесплатно (везут свои ребята), в города — мы или клиент при получении */
const DPAY = [['we', 'Мы'], ['cl', 'Клиент']];
const dpay = o => isLoc(o) ? 'loc' : o.dp === 'cl' ? 'cl' : 'we';
const dlCost = o => dpay(o) === 'we' ? (o.sh && o.sh.c != null ? o.sh.c : (o.dl || 0)) : 0;
const dpLine = o => dpay(o) === 'loc' ? 'Бесплатно — развозят ребята склада' : dpay(o) === 'cl' ? 'Клиент, при получении' : `Мы, за свой счёт · ${tg(dlCost(o))}`;
const dpShort = o => dpay(o) === 'cl' ? 'платит клиент' : `за наш счёт ${tg(dlCost(o))}`;
const shUrl = o => o.sh && o.sh.ph ? (o.sh.ph.url || (o.sh.ph.id ? '/_blob/' + o.sh.ph.id : '')) : '';
const photoBox = (id, b, sm) => `<label class="invup" tabindex="0"><input type="file" accept="image/*" capture="environment" id="${id}" aria-label="${b}"><span class="iu-e">${ic('camera', 22)}<b>${b}</b><small>${sm}</small></span><img class="iu-p" alt="${b}" hidden><span class="iu-x" hidden>Переснять</span></label>`;
const wirePhoto = (frm, id) => { const fi = $('#' + id, frm), box = fi.closest('.invup');
  fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; if (!f) return; frm._inv = f; const im = $('.iu-p', box); im.src = URL.createObjectURL(f); im.hidden = false; $('.iu-x', box).hidden = false; $('.iu-e', box).hidden = true; box.classList.remove('need'); box.classList.add('has'); });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } }); };
/* Общий аккаунт склада: человек выбирает себя, телефон запоминает выбор */
const lastWho = () => { if (R().r === 'adm' && WHS().some(x => x.id === R().id)) return R().id; let v = ''; try { v = localStorage.getItem('who') || ''; } catch { /* */ } return WHS().some(x => x.id === v) ? v : (isWh() && WHS().some(x => x.id === R().id) ? R().id : WHS()[0]?.id || ''); };
const keepWho = id => { try { localStorage.setItem('who', id); } catch { /* */ } };
const whoSeg = (lab, cur = lastWho()) => WHS().length < 2 ? `<input type="hidden" name="who" value="${esc(cur)}">`
  : `<div class="fl full"><span>${lab}</span><div class="seg who" role="radiogroup" aria-label="${lab}">${WHS().map(x => `<label class="chip${x.id === cur ? ' on' : ''}" data-who="${x.id}"><input type="radio" name="who" value="${x.id}"${x.id === cur ? ' checked' : ''}>${esc(fn(x))}</label>`).join('')}</div></div>`;
const dvLine = o => o.dv ? `Доставил(а) ${fn(who(o.dv.w))} · ${o.dv.d === TODAY() ? 'сегодня' : dS(o.dv.d)} ${o.dv.t || ''}` : 'Ждёт доставки';
const cmr = id => (who(id).cm || 0) / 100;
const salM = () => sum(STAFF().map(s => +s.sal || 0));
const PR = () => memo('pr', () => ent('products').filter(p => !p.off).map(p => ({ ...p, id: p._k })).sort((a, b) => (a.ord || 0) - (b.ord || 0) || a.n.localeCompare(b.n)));
const SPR = () => memo('spr', () => PR().filter(p => !p.gift));
const GIFTS = () => memo('gfs', () => PR().filter(p => p.gift));
/* Стоимость подарка в заказе: цена закупа на момент продажи */
const giftC = o => o.gid ? (o.gb ?? prod(o.gid).b ?? 0) : 0;
const prod = id => D.products[id] ? { ...D.products[id], id } : { id, n: 'Набор удалён', p: 0, b: 0, st: 0, i: 'box', art: '' };
const DLV = c => isLoc({ city: c }) ? 0 : (SET().cities.find(x => x.n === c) || {}).c || 0;
const ORD = () => ent('orders');
const its = o => o.items || [];
const itxt = o => its(o).map(x => `${prod(x.it).n} × ${x.q}`).join(', ');
const qty = o => sum(its(o).map(x => x.q));
/* Продажа — карточка клиента с товарами. Старые заказы из воронки считаются, если дошли до оплаты. */
const pinfo = o => o._k ? memo('pi' + o._k, () => pcalc(o)) : pcalc(o);
const pcalc = o => {
  let m = PAYOLD[o.pay] || o.pay || 'Kaspi', mode = o.pmode;
  if (o.pay === 'Наложенный платёж') { m = 'Наличные'; mode = mode || ((o.pre || 0) > 0 ? 'pre' : 'cod'); }
  if (m === 'Частями') { m = o.pm || 'Kaspi'; mode = mode || ((o.pre || 0) > 0 ? 'pre' : 'cod'); }
  if (!PM.includes(m)) m = 'Kaspi';
  if (m === 'Рассрочка' || !mode) mode = 'full';
  const s = o.sum || 0, pre = mode === 'full' ? s : mode === 'cod' ? 0 : Math.min(s, o.pre || 0);
  return { m, bank: o.bank || '', term: +o.term || 0, mode, pre, rest: s - pre };
};
/* Короткое название способа: Kaspi, Halyk Bank, Наличные, Рассрочка Kaspi */
const TOPB = ['Halyk Bank', 'Home Credit Bank'], TOPL = { 'Home Credit Bank': 'Home Credit' }, PAYG = ['Kaspi', ...TOPB, 'Наличные', 'Рассрочка'];
const payG = o => { const P = pinfo(o); return P.m === 'Банк' ? (TOPB.includes(P.bank) ? P.bank : 'Другие банки') : P.m; };
const payRows = (a, tt) => { const r = {}; PAYG.forEach(k => r[k] = { n: 0, v: 0 }); a.forEach(o => { const k = payG(o); r[k] = r[k] || { n: 0, v: 0 }; r[k].n++; r[k].v += o.sum || 0; });
  return Object.entries(r).map(([l, x], i) => ({ l: esc(l), v: x.v, i, s: x.n ? `${x.n} ${plw(x.n, 'продажа', 'продажи', 'продаж')} · ${pc(tt ? x.v / tt * 100 : 0)}` : 'нет продаж' })).sort((a, b) => b.v - a.v || a.i - b.i); };
const payN = o => { const P = pinfo(o); return P.m === 'Банк' ? (P.bank || 'Карта банка') : P.m === 'Рассрочка' ? `Рассрочка${P.bank ? ' ' + P.bank : ''}` : P.m; };
/* Полное: Halyk Bank · карта, Рассрочка Kaspi · 12 мес */
const payL = o => { const P = pinfo(o); return P.m === 'Банк' ? `${P.bank || 'Банк'} · карта` : P.m === 'Рассрочка' ? `Рассрочка ${P.bank || ''}${P.term ? ` · ${P.term}\u00a0мес` : ''}` : P.m; };
const isSale = o => o.st !== 9 && its(o).length > 0 && (o.st >= 2 || !!o.sd);
const sday = o => o.sd || o.cd || o.day;
const owe = o => { const P = pinfo(o); return P.mode !== 'full' && !o.pp && !o.paid ? Math.max(0, P.rest) : 0; };
/* Статус оплаты: оплачено 100%, предоплата, при получении, рассрочка */
const payS = o => { const P = pinfo(o), w = owe(o); return P.m === 'Рассрочка' ? 'Рассрочка' : P.mode === 'full' ? 'Оплачено 100%' : w ? (P.mode === 'pre' ? 'Предоплата' : 'При получении') : 'Оплачено'; };
/* Деньги от клиентов: кто оплатил 100%, кто внёс предоплату, кто платит при получении и сколько ещё получить */
const payBox = a => {
  const g = { full: [], inst: [], pre: [], cod: [] }; a.forEach(o => { const P = pinfo(o); g[P.m === 'Рассрочка' ? 'inst' : P.mode].push(o); });
  const S_ = l => sum(l.map(o => o.sum || 0)), W = a.filter(o => owe(o) > 0), ow = sum(W.map(owe)), cl = n => `${n} ${plw(n, 'клиент', 'клиента', 'клиентов')}`;
  const preIn = sum(g.pre.map(o => pinfo(o).pre)), preW = g.pre.filter(o => owe(o) > 0), codW = g.cod.filter(o => owe(o) > 0);
  const row = (l, n, v, sub, c = '') => `<div class="pr ${c}"><span>${l}<small>${sub}</small></span><b>${n}</b><em>${v}</em></div>`;
  return `<div class="pbx">
    ${row('Оплатили 100% сразу', cl(g.full.length), tg(S_(g.full)), 'деньги уже у нас')}
    ${g.inst.length ? row('Рассрочка', cl(g.inst.length), tg(S_(g.inst)), 'банк перечисляет всю сумму') : ''}
    ${row('Внесли предоплату', cl(g.pre.length), tg(preIn), `внесено из ${tg(S_(g.pre))}${preW.length ? ` · ${preW.length} ещё доплатят ${tg(sum(preW.map(owe)))}` : ''}`)}
    ${row('Ещё не оплатили', cl(codW.length), tg(sum(codW.map(owe))), 'оплатят всё при получении')}
    ${row('Остаток к получению', cl(W.length), tg(ow), 'доплата при получении всех заказов', ow ? 'tot warn' : 'tot')}
  </div>`;
};
const payStat = a => { const g = { full: { n: 0, v: 0 }, pre: { n: 0, v: 0 }, cod: { n: 0, v: 0 } }; a.forEach(o => { const x = g[pinfo(o).mode]; x.n++; x.v += o.sum || 0; });
  return `<div class="pst">${PMODE.map(([k, l]) => `<div><span>${l}</span><b>${g[k].n} ${plw(g[k].n, 'продажа', 'продажи', 'продаж')}</b><small>${tg(g[k].v)}</small></div>`).join('')}</div>`; };
const SALES = (a, b) => memo(`sl${a}${b}`, () => ORD().filter(o => isSale(o) && sday(o) >= a && sday(o) <= b).sort((x, y) => (sday(y) + (y.shT || y.t || '')) > (sday(x) + (x.shT || x.t || '')) ? 1 : -1));
const pv = p => p.v ?? (p.q || 0) * (p.b || 0);

/* ===== Кто смотрит ===== */
const S = { s: '', tm: '', mf: 'all', oq: '', sf: 'all', sq: '', mvf: 'all', per: (() => { try { return localStorage.getItem('per') || 'today'; } catch { return 'today'; } })(), chart: 'days', as: (() => { try { return localStorage.getItem('as') || ''; } catch { return ''; } })(), all: {}, load: 'wait', pf: 'all', cf: 'all', oday: '' };
/* Демо-режим: гость без доступа пробует систему за любую роль, его изменения живут только у него в браузере */
const hasAcc = () => !!(ME.id && D.access[ME.id] && D.access[ME.id].staff);
const G = () => !ME.owner && !!S.guest && !!SET().demo && !hasAcc();
const SB = {};          // песочница гостя: путь → документ (null — удалён)
function role() {
  if (G()) {
    if (S.as) { const s = who(S.as); if (s.role) return rOf(s, 1); }
    return { r: 'owner', id: null };
  }
  if (ME.owner) {
    if (S.as) { const s = who(S.as); if (s.role) return rOf(s, 1); }
    return { r: 'owner', id: null };
  }
  const a = ME.id && D.access[ME.id];
  if (a && a.staff) { const s = who(a.staff); if (s.role && !s.off) return rOf(s); }
  return null;
}
const R = () => role() || { r: 'none' };
const isO = () => R().r === 'owner';
const myName = () => isO() ? 'Владелец' : isTeam() ? 'Менеджеры' : fn(who(R().id));

/* ===== Расчёты ===== */
function idx() {
  return memo('idx', () => {
    const days = {};
    const g = k => days[k] || (days[k] = { k, L: 0, conf: 0, ord: 0, rev: 0, cogs: 0, gf: 0, dl: 0, cm: 0, ad: 0, ex: 0, ref: 0, pu: 0, it: {}, iv: {}, ic: {}, inq: {}, adq: {}, mg: {}, pkr: {}, rs: {} });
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
      const sdy = isSale(o) ? sday(o) : null;
      if (sdy) {
        const s = g(sdy), c = (o.sum || 0) * cmr(o.m), y = mg(s, o.m);
        s.ord++; s.rev += o.sum || 0; s.dl += dlCost(o); s.cm += c; y.ord++; y.rev += o.sum || 0; y.cm += c;
        const lr = sum(its(o).map(x => x.q * (prod(x.it).p || 0)));
        for (const x of its(o)) { const c = (x.b ?? prod(x.it).b) * x.q; s.cogs += c; s.it[x.it] = (s.it[x.it] || 0) + x.q; s.ic[x.it] = (s.ic[x.it] || 0) + c; s.iv[x.it] = (s.iv[x.it] || 0) + (lr ? x.q * (prod(x.it).p || 0) * (o.sum || 0) / lr : 0); }
        if (o.gid) { const c = giftC(o); s.gf += c; s.it[o.gid] = (s.it[o.gid] || 0) + 1; s.ic[o.gid] = (s.ic[o.gid] || 0) + c; }
        if (o.pk) s.pkr[o.pk] = (s.pkr[o.pk] || 0) + 1;
      }
    }
    for (const p of ent('purchases')) if (p.d) { const x = g(p.d); x.pu += pv(p); x.inq[p.it] = (x.inq[p.it] || 0) + (p.q || 0); }
    for (const a of ent('adjust')) if (a.d && a.it) { const x = g(a.d); x.adq[a.it] = (x.adq[a.it] || 0) + (a.q || 0); }
    for (const e of ent('expenses')) if (PNL[e.c]) { const x = g(e.d); if (e.c === 'Продвижение эфиров' || e.c === 'Таргет') x.ad += e.v; else x.ex += e.v; } else if (e.bn) g(e.d).ex += e.bn;
    return days;
  });
}
const EMPTY = k => ({ k, L: 0, conf: 0, ord: 0, rev: 0, cogs: 0, gf: 0, dl: 0, cm: 0, ad: 0, ex: 0, ref: 0, pu: 0, it: {}, iv: {}, ic: {}, inq: {}, adq: {}, mg: {}, pkr: {}, rs: {} });
function dayX(k) {
  const x = idx()[k] || EMPTY(k), s = SET(), n = dim(k);
  const ck = x.rev * (s.ck || 0) / 100, pk = x.ord * (s.pack || 0), sal = salM() / n, rent = (s.rent || 0) / n;
  const net = x.rev - x.cogs - x.gf - x.dl - x.cm - ck - pk - x.ad - x.ex - sal - rent;
  return { ...x, ck, pk, sal, rent, net, exp: x.rev - net };
}
const KEYS = ['L', 'conf', 'ord', 'rev', 'cogs', 'gf', 'dl', 'cm', 'ad', 'ex', 'ref', 'pu', 'ck', 'pk', 'sal', 'rent', 'net', 'exp'];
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
const EXL = [['cogs', 'Закуп проданного товара'], ['gf', 'Подарки клиентам'], ['dl', 'Доставка'], ['sal', 'Зарплаты (оклады)'], ['ad', 'Продвижение эфиров и таргет'], ['rent', 'Аренда'], ['cm', 'Комиссии менеджерам'], ['pk', 'Упаковка'], ['ck', 'Комиссия Kaspi / банка'], ['ex', 'Бензин, связь, прочее']];

/* Склад */
const reserved = id => memo('res', () => { const r = {}; for (const o of ORD()) if (o.st === 3 || o.st === 4 || o.st === 2) for (const x of its(o)) r[x.it] = (r[x.it] || 0) + x.q; return r; })[id] || 0;
const free = p => (p.st || 0) - reserved(p.id);
const s7 = id => memo('s7', () => tot(addD(TODAY(), -6), TODAY()).it)[id] || 0;
const cover = p => s7(p.id) ? Math.floor(free(p) / (s7(p.id) / 7)) : 99;
const stState = p => free(p) <= 0 ? ['Нет в наличии', 'bad'] : cover(p) <= 5 ? ['Заканчивается', 'warn'] : ['В наличии', 'good'];
const lowList = () => PR().filter(p => free(p) <= 0 || cover(p) <= 5).sort((a, b) => cover(a) - cover(b));
const queue = () => ORD().filter(o => o.st === 3 || o.st === 4).sort((a, b) => (a.cd + (a.ct || '')) > (b.cd + (b.ct || '')) ? 1 : -1);
const mine = o => isO() || isWh() || isTeam() || o.m === R().id;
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
  `<div class="card kpi ${cls}"><div class="l"><span>${l}</span>${extra}</div><div class="v" data-n="${v}" data-f="${f}" data-k="${S.s}${l}">${FMT[f](v)}</div><div class="s">${String(s).replace(/ · /g, '<span class="sep"> · </span>')}</div></div>`;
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
const hbars = (rows, max) => rows.length ? `<div class="hb">${rows.map((r, i) => `<div class="hr"><span class="n">${r.l}</span><div class="trk"><i style="width:${r.v > 0 ? Math.max(1.5, r.v / (max || 1) * 100) : 0}%;--d:${i};${r.c ? 'background:' + r.c : ''}"></i></div><span class="val">${r.f ? r.f(r.v) : tg(r.v)}${r.s ? `<small>${r.s}</small>` : ''}</span></div>`).join('')}</div>` : '<p class="sub">Пока нет данных</p>';
const legend = () => `<div class="lg"><span><i style="background:var(--c-rev)"></i>Выручка</span><span><i style="background:var(--c-prof)"></i>Чистая прибыль</span><span><i style="border:1px dashed var(--mute)"></i>Прогноз</span></div>`;
const stB = o => badge(STG[o.st].t, STG[o.st].c);
const empty = (t, s, i = 'check') => `<div class="li"><div class="ico good">${ic(i, 18)}</div><div class="tx"><b>${t}</b><span>${s}</span></div></div>`;
const reasonBars = rs => { const a = Object.entries(rs).map(([l, v]) => ({ l: esc(l), v, f: num })).sort((x, y) => y.v - x.v); const t = sum(a.map(x => x.v)); a.forEach(x => x.s = pc(x.v / t * 100)); return hbars(a, a[0]?.v); };
const PER_O = [['today', 'Сегодня'], ['yest', 'Вчера'], ['7', '7 дней'], ['14', '14 дней'], ['30', '30 дней'], ['month', 'Этот месяц'], ['pm', 'Прошлый месяц']];
const perSel = () => { const P = per(), cu = S.per.startsWith('r:'), ms = monthsList();
  return `<label class="psel">${ic('cal', 17)}<select data-chg="per" aria-label="Период">${PER_O.map(([k, l]) => `<option value="${k}"${S.per === k ? ' selected' : ''}>${l}</option>`).join('')}
    ${ms.length ? `<optgroup label="Месяцы">${ms.map(m => `<option value="m:${m}"${S.per === 'm:' + m ? ' selected' : ''}>${mL(m)}</option>`).join('')}</optgroup>` : ''}
    ${cu ? `<option value="${esc(S.per)}" selected>${esc(P.l)}</option>` : ''}<option value="custom">Свои даты…</option></select><span class="pv">${esc(P.ll)}</span></label>`; };
const perChips = simple => { const P = per(), t = TODAY(), cu = S.per.startsWith('r:');
  if (simple) return `<div class="pbar pper">${perSel()}<div class="chips">${[['today', 'Сегодня'], ['yest', 'Вчера'], ['7', '7 дней'], ['month', 'Этот месяц']].map(([k, l]) => chip(S.per === k, 'per', k, l)).join('')}</div></div>`;
  return `<div class="pbar pper${cu ? ' cu' : ''}">${perSel()}<div class="chips">${PER_O.map(([k, l]) => chip(S.per === k, 'per', k, l)).join('')}</div>
  <div class="dr${cu ? ' on' : ''}"><span>${ic('cal', 15)}${cu ? 'Свои даты' : 'Свои даты:'}</span><label>с <input type="date" data-chg="pfrom" value="${P.a}" max="${t}" aria-label="Начало периода"></label><label>по <input type="date" data-chg="pto" value="${P.b}" max="${t}" aria-label="Конец периода"></label></div>
  ${monthsList().length ? `<label class="selc"><select data-chg="per" aria-label="Другой месяц"><option value="">Месяц…</option>${monthsList().map(m => `<option value="m:${m}"${S.per === 'm:' + m ? ' selected' : ''}>${mL(m)}</option>`).join('')}</select></label>` : ''}</div>`; };

/* ===== Разделы ===== */
const VIEWS = {
  /* --- Обзор владельца --- */
  dash() {
    const t = TODAY(), P = per(), T = tot(P.a, P.b), TP = cmpPer(P), isT = P.a === t && P.b === t, part = dayPart();
    const n = range(P.a, P.b).length, SL = SALES(P.a, P.b), ow = sum(SL.map(owe)), wx = sum(ent('expenses').filter(e => e.c === WEXP && e.d >= P.a && e.d <= P.b).map(e => e.v || 0));
    const pays = payRows(SL, sum(SL.map(o => o.sum || 0)));
    const ex = EXL.map(([k, l]) => ({ l, v: T[k], s: T.exp ? pc(T[k] / T.exp * 100) : '' })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
    const best = MGR().map(m => ({ m, ...(T.mg[m.id] || { ord: 0, rev: 0, cm: 0 }) })).sort((a, b) => b.rev - a.rev);
    const cmpL = P.m ? 'к тем же дням прошлого месяца' : isT ? 'сравнение со вчера на это же время' : P.one ? 'к предыдущему дню' : `к предыдущим ${n} ${plw(n, 'дню', 'дням', 'дням')}`;
    const dlt = (k, inv) => !TP.has || (isT && k === 'net') ? '' : delta(T[k], TP[k] * (isT && k !== 'exp' ? part : 1), inv);
    const roi = T.exp ? T.net / T.exp * 100 : 0, roas = T.ad ? T.rev / T.ad : 0, cps = T.ord ? T.ad / T.ord : 0;
    const h = isT ? (T.net >= 0 ? `Сегодня ${tys(T.net)} чистыми` : `Сегодня пока минус ${tys(-T.net)}`) : (T.net >= 0 ? `${P.l}: ${big(T.net)} чистыми` : `${P.l}: минус ${big(-T.net)}`);
    const wdn = WDL[(new Date().getDay() + 6) % 7];
    const sub = isT
      ? `${wdn[0].toUpperCase() + wdn.slice(1)}, ${dL(t)}, ${hm()}. Продано ${T.ord} ${plw(T.ord, 'заказ', 'заказа', 'заказов')} на ${tg(T.rev)}, склад закупил товара на ${tg(T.pu)}.${ow ? ` Клиенты доплатят при получении ${tg(ow)}.` : ''}`
      : `${P.ll[0].toUpperCase() + P.ll.slice(1)}. Выручка ${big(T.rev)}, все расходы ${big(T.exp)}, ${T.ord} ${plw(T.ord, 'продажа', 'продажи', 'продаж')}, закуп товара ${big(T.pu)}.`;
    return lead(h, sub, `<button class="btn ghost dsk" data-act="go" data-arg="sales">${ic('inbox', 16)}Продажи</button><button class="btn dsk" data-act="go" data-arg="money">${ic('wallet', 16)}Финансы</button>`, 
      kpi('Чистая прибыль', T.net, 'big', `рентабельность ${pc(T.rev ? T.net / T.rev * 100 : 0)}${TP.has && !isT ? ' · ' + cmpL : ''}`, 'hero', dlt('net')) +
      kpi('Выручка', T.rev, 'big', isT ? `прогноз на день ${tys(T.rev / part)}${TP.has ? ' · ' + cmpL : ''}` : P.one ? `${T.ord} ${plw(T.ord, 'продажа', 'продажи', 'продаж')} · средний чек ${tg(T.ord ? T.rev / T.ord : 0)}` : `в среднем ${tys(T.rev / n)} в день`, '', dlt('rev')) +
      kpi('Расходы', T.exp, 'big', `товар ${tys(T.cogs)} · прочее ${tys(T.exp - T.cogs)}`, '', dlt('exp', 1)) +
      kpi('Продаж', T.ord, 'num', `${num(sum(Object.values(T.it)))} шт товара · средний чек ${tg(T.ord ? T.rev / T.ord : 0)}`, '', dlt('ord')) +
      kpi('Закуп товара', T.pu, 'big', `${num(sum(Object.values(T.inq)))} шт · мелочи склада ${tg(wx)}`), perChips()) + `
    <div class="grid g21">
      <div class="card"><div class="ch"><div><h3>Выручка и чистая прибыль по дням</h3><div class="sub">${P.one ? `14 дней до ${dL(P.b)}, выбранный день выделен` : P.ll} · наведите на столбец, чтобы увидеть расходы дня</div></div>${legend()}</div>
        <div class="sums"><div>Выручка<b>${big(T.rev)}</b></div><div>Чистая прибыль<b>${big(T.net)}</b></div>${P.m === t.slice(0, 7) ? `<div>Прогноз на месяц<b>${big(fcMonth())}</b></div>` : `<div>Средняя прибыль в день<b>${big(T.net / n)}</b></div>`}${SET().plan && P.m ? `<div>План месяца<b>${big(SET().plan)}</b></div>` : ''}</div>
        <svg class="chart" data-chart="dash" style="height:270px" role="img" aria-label="Выручка и прибыль по дням"></svg></div>
      <div class="card"><div class="ch"><div><h3>Окупаемость</h3><div class="sub">${P.ll}</div></div>${ring(Math.max(0, roi))}</div>
        <div class="facts f2" style="margin-top:4px">
          <div>Окупаемость расходов<b class="${roi >= 0 ? 'good-t' : 'bad-t'}">${pc(roi)}</b><small>на 1 ₸ расходов — ${(T.exp ? T.net / T.exp : 0).toFixed(2).replace('.', ',')} ₸ прибыли</small></div>
          <div>Окупаемость эфиров<b>${roas ? roas.toFixed(1).replace('.', ',') + '×' : '—'}</b><small>выручки на 1 ₸ продвижения</small></div>
          <div>Средний чек<b>${tg(T.ord ? T.rev / T.ord : 0)}</b><small>выручка на одну продажу</small></div>
          <div>Стоимость продажи<b>${cps ? tg(cps) : '—'}</b><small>продвижения на одну продажу</small></div>
          <div>Валовая маржа<b>${pc(T.rev ? (T.rev - T.cogs) / T.rev * 100 : 0)}</b><small>выручка минус закуп проданного</small></div>
          <div>Закуплено товара<b>${big(T.pu)}</b><small>склад записал закупы у поставщиков</small></div>
        </div></div>
    </div>
    <div class="grid g11 gtop">
      <div class="card"><div class="ch"><div><h3>Куда ушли деньги</h3><div class="sub">Все расходы: ${tg(T.exp)}</div></div><a class="lnk" href="#money">Финансы ${ic('arrow', 14)}</a></div>
        ${hbars(ex, ex[0]?.v)}
        <div class="li" style="margin-top:8px"><div class="tx"><b>Чистая прибыль</b><span>выручка ${tg(T.rev)} минус все расходы</span></div><div class="am ${T.net >= 0 ? 'good-t' : 'bad-t'}">${tg(T.net)}</div></div></div>
      <div class="stk"><div class="card"><div class="ch"><div><h3>Как платят клиенты</h3><div class="sub">Через какой банк или способ</div></div><a class="lnk" href="#sales">Продажи ${ic('arrow', 14)}</a></div>
        ${hbars(pays, pays[0]?.v)}</div>
      <div class="card"><div class="ch"><div><h3>Предоплаты и остатки</h3><div class="sub">${P.ll} · ${SL.length} ${plw(SL.length, 'клиент', 'клиента', 'клиентов')}</div></div><a class="lnk" href="#sales">Продажи ${ic('arrow', 14)}</a></div>${payBox(SL)}</div>
      ${MGR().length < 2 ? '' : `<div class="card"><div class="ch"><div><h3>Менеджеры</h3><div class="sub">Продажи и комиссия за период</div></div><a class="lnk" href="#sales">Продажи ${ic('arrow', 14)}</a></div>
        ${best.map(b => `<div class="li"><span class="av">${ini(b.m)}</span><div class="tx"><b>${esc(fn(b.m))}</b><span>${b.ord} ${plw(b.ord, 'продажа', 'продажи', 'продаж')}<br>комиссия ${tg(b.cm)}</span></div><div class="am">${tg(b.rev)}<small>продано</small></div></div>`).join('')}</div>`}</div>
    </div>
    <div class="grid g11 gtop">
      <div class="card"><div class="ch"><div><h3>По дням</h3><div class="sub">${P.one ? `7 дней до ${dL(P.b)}` : P.ll} · сколько заработали каждый день</div></div><a class="lnk" href="#money">Подробно ${ic('arrow', 14)}</a></div>
        <div class="scroll"><table class="tbl"><thead><tr><th>День</th><th class="r">Продаж</th><th class="r">Товара</th><th class="r">Выручка</th><th class="r">Закуп товара</th><th class="r">Расходы</th><th class="r">Чистая прибыль</th></tr></thead><tbody>
        ${(P.one ? range(addD(P.b, -6), P.b).map(dayX) : T.days).slice().reverse().map(x => `<tr class="${x.k === P.a && P.one ? 'now' : ''}"><td style="white-space:nowrap">${dS(x.k)}, ${wd(x.k)}</td><td class="r">${num(x.ord)}</td><td class="r">${num(sum(Object.values(x.it)))} шт</td><td class="r">${num(x.rev)}</td><td class="r">${num(x.pu)}</td><td class="r">${num(x.exp)}</td><td class="r"><b class="${x.net >= 0 ? 'good-t' : 'bad-t'}">${num(x.net)}</b></td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><div class="ch"><div><h3>Что продали</h3><div class="sub">${P.ll} · ${num(sum(Object.entries(T.it).filter(([i]) => !prod(i).gift).map(([, q]) => q)))} шт на ${big(T.rev)}</div></div><a class="lnk" href="#sales">Продажи ${ic('arrow', 14)}</a></div>
        ${Object.entries(T.it).filter(([i, q]) => q > 0 && !prod(i).gift).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([i, q]) => { const p = prod(i), r = T.iv[i] || 0, c = T.ic[i] || 0; return `<div class="li cl" data-act="prod" data-arg="${i}">${pi(p)}<div class="tx"><b>${esc(p.n)}</b><span>${num(q)} шт · прибыль с продаж ${tg(r - c)}</span></div><div class="am">${tg(r)}<small>выручка</small></div></div>`; }).join('') || empty('За период ничего не продано', 'Продажи менеджеров появятся здесь', 'box')}</div>
    </div>`;
  },

  /* --- Менеджер: карточки клиентов --- */
  clients() {
    const tm = isTeam(), me = tm ? (MGR().some(m => m.id === S.tm) ? S.tm : '') : R().id, t = TODAY(), P = per(), q = S.oq.trim().toLowerCase();
    const mine = ORD().filter(o => isSale(o) && (me ? o.m === me : true)), inP = mine.filter(o => sday(o) >= P.a && sday(o) <= P.b);
    const td = mine.filter(o => sday(o) === t), M = per('month'), TM = tot(M.a, M.b), z = { rev: 0, ord: 0, cm: 0 };
    const mm = me ? TM.mg[me] || z : Object.values(TM.mg).reduce((a, x) => ({ rev: a.rev + (x.rev || 0), ord: a.ord + (x.ord || 0), cm: a.cm + (x.cm || 0) }), z);
    const wait = mine.filter(o => owe(o) > 0), mon = MN[+t.slice(5, 7) - 1].toLowerCase();
    const list = (S.cf === 'wait' ? wait : inP).filter(o => !q || [o.n, o.ph, o.city, o.adr, String(o.no)].some(x => String(x || '').toLowerCase().includes(q)));
    const team = tm && !me ? MGR().map(m => ({ m, ...(TM.mg[m.id] || z) })).sort((a, b) => b.rev - a.rev) : [];
    return lead(tm ? (me ? `Клиенты: ${esc(fn(who(me)))}` : 'Клиенты всех менеджеров') : `Ваши клиенты, ${esc(fn(who(me)))}`,
      tm ? 'Аккаунт у менеджеров общий. Клиент готов купить — «Новый клиент», и в карточке обязательно выберите своё имя: продажа и комиссия запишутся на вас. Ниже можно оставить только свои карточки.' : 'Клиент из эфира готов купить — «Новый клиент»: имя, телефон, эфир, товары, адрес и оплата. Сумма и доплата считаются сами, владелец видит продажу сразу.',
      `<button class="btn" data-act="new">${ic('plus', 16)}Новый клиент</button>`,
      kpi('Клиентов сегодня', td.length, 'num', `на ${tg(sum(td.map(o => o.sum || 0)))}`) +
      kpi(`Продано за ${mon}`, mm.rev, 'big', `${mm.ord} ${plw(mm.ord, 'продажа', 'продажи', 'продаж')}`) +
      kpi('Ждут доплату', sum(wait.map(owe)), 'tg', wait.length ? `${wait.length} ${plw(wait.length, 'клиент платит', 'клиента платят', 'клиентов платят')} при получении` : 'все оплатили') +
      (me ? kpi(`${tm ? 'Комиссия: ' + esc(fn(who(me))) : 'Ваша комиссия'} за ${mon}`, mm.cm, 'tg', `${num(cmr(me) * 100)}% от проданного${td.length ? ` · сегодня +${tg(sum(td.map(o => o.sum || 0)) * cmr(me))}` : ''}`, 'hero')
        : kpi(`Комиссия менеджеров за ${mon}`, mm.cm, 'tg', 'у каждого своя — выберите имя ниже', 'hero')),
      perChips(1)) + `
    ${tm ? `<div class="tools tmf"><div class="chips">${chip(!me, 'tmf', '', 'Все менеджеры')}${MGR().map(m => chip(me === m.id, 'tmf', m.id, esc(fn(m)))).join('')}</div></div>
    ${team.length ? `<div class="card tmc"><div class="ch"><div><h3>Кто сколько продал за ${mon}</h3><div class="sub">Нажмите на имя — останутся только карточки этого менеджера</div></div></div><div class="rgrid">${team.map(x => `<div class="li cl" data-act="tmf" data-arg="${x.m.id}"><span class="av">${ini(x.m)}</span><div class="tx"><b>${esc(fn(x.m))}</b><span>${x.ord} ${plw(x.ord, 'продажа', 'продажи', 'продаж')} · комиссия ${tg(x.cm)}</span></div><div class="am">${tg(x.rev)}</div></div>`).join('')}</div></div>` : ''}` : ''}
    <div class="tools"><div class="chips">${chip(S.cf !== 'wait', 'cf', 'all', `${P.l} · ${inP.length}`)}${chip(S.cf === 'wait', 'cf', 'wait', `Ждут доплату · ${wait.length}`)}</div><div class="sp"></div>
      <label class="inp s">${ic('search', 16)}<input id="oq" value="${esc(S.oq)}" placeholder="Имя, телефон, город" autocomplete="off" aria-label="Поиск клиента"></label></div>
    <div class="cgrid">${list.map(ccard).join('') || `<div class="card">${empty(q ? 'Никого не нашли' : 'Клиентов пока нет', 'Нажмите «Новый клиент», чтобы создать карточку', 'user')}</div>`}</div>`;
  },

  /* --- Владелец: продажи и карточки клиентов --- */
  sales() {
    const P = per(), q = S.oq.trim().toLowerCase(), all = SALES(P.a, P.b);
    const rev = sum(all.map(o => o.sum || 0)), n = all.length, u = sum(all.map(qty)), wait = all.filter(o => owe(o) > 0), ow = sum(wait.map(owe));
    const by = k => { const r = {}; all.forEach(o => { const x = k(o); r[x] = r[x] || { n: 0, v: 0 }; r[x].n++; r[x].v += o.sum || 0; }); return Object.entries(r).map(([l, x]) => ({ l: esc(l), v: x.v, s: `${x.n} ${plw(x.n, 'продажа', 'продажи', 'продаж')} · ${pc(rev ? x.v / rev * 100 : 0)}` })).sort((a, b) => b.v - a.v); };
    const pays = payRows(all, rev), srcs = by(o => srcN(o.src) || 'Не указано'), gifts = (() => { const r = {}; all.forEach(o => { const g = o.gid ? prod(o.gid).n : o.gift || 'Не указан'; r[g] = (r[g] || 0) + 1; }); return Object.entries(r).map(([l, v]) => ({ l: esc(l), v, f: v => `${v}\u00a0шт`, s: pc(n ? v / n * 100 : 0) })).sort((a, b) => b.v - a.v); })(), first = memo('fs', () => ORD().filter(isSale).map(sday).sort()[0]);
    const pfOk = o => { const P = pinfo(o); return S.pf === 'all' || (S.pf === 'wait' ? owe(o) > 0 : S.pf === 'inst' ? P.m === 'Рассрочка' : P.mode === S.pf && P.m !== 'Рассрочка'); };
    const f = o => pfOk(o) && (!q || [o.n, o.ph, o.city, o.adr, String(o.no)].some(x => String(x || '').toLowerCase().includes(q)));
    const list = all.filter(f), lim = S.allS ? list.length : 24;
    const mg = MGR().map(m => { const a = all.filter(o => o.m === m.id); return { m, n: a.length, v: sum(a.map(o => o.sum || 0)) }; }).sort((a, b) => b.v - a.v);
    return lead(n ? `${P.l}: ${n} ${plw(n, 'продажа', 'продажи', 'продаж')} на ${big(rev)}` : `${P.l}: продаж пока нет`,
      `Каждая продажа — карточка клиента, которую заполнил менеджер: телефон, адрес, что купил, на какую сумму и как оплатил. Нажмите на карточку, чтобы открыть её целиком.${first && P.a < first ? ` Карточки клиентов ведутся с ${dL(first)} — более ранние дни есть в «Обзоре» и «Финансах» итогами.` : ''}`, '',
      kpi('Продаж', n, 'num', `${num(u)} шт товара`) +
      kpi('Выручка', rev, 'big', `средний чек ${tg(n ? rev / n : 0)}`, 'hero') +
      kpi('Деньги получены', rev - ow, 'big', '100% и предоплаты') +
      kpi('Ждём доплату', ow, 'tg', wait.length ? `${wait.length} ${plw(wait.length, 'клиент оплатит', 'клиента оплатят', 'клиентов оплатят')} при получении` : 'долгов нет'),
      perChips()) + `
    <div class="grid g11 gtop">
      <div class="card"><div class="ch"><div><h3>Предоплаты и остатки</h3><div class="sub">${P.ll} · ${n} ${plw(n, 'клиент', 'клиента', 'клиентов')}</div></div></div>${payBox(all)}</div>
      <div class="stk"><div class="card"><div class="ch"><div><h3>Как платят клиенты</h3><div class="sub">Через какой банк или способ</div></div></div>${hbars(pays, pays[0]?.v)}</div>
      <div class="card"><div class="ch"><div><h3>Откуда клиенты</h3><div class="sub">С какого TikTok эфира или откуда ещё</div></div></div>${hbars(srcs, srcs[0]?.v)}</div>
      <div class="card"><div class="ch"><div><h3>Какие подарки выбирают</h3><div class="sub">Сколько подарков ушло за период · ${tg(sum(all.map(giftC)))} по закупу</div></div></div>${hbars(gifts, gifts[0]?.v)}</div>
      ${mg.length < 2 ? '' : `<div class="card"><div class="ch"><div><h3>Менеджеры</h3><div class="sub">Продажи и комиссия за период</div></div></div>${mg.map(x => `<div class="li"><span class="av">${ini(x.m)}</span><div class="tx"><b>${esc(fn(x.m))}</b><span>${x.n} ${plw(x.n, 'продажа', 'продажи', 'продаж')}<br>комиссия ${tg(x.v * cmr(x.m.id))}</span></div><div class="am">${tg(x.v)}</div></div>`).join('')}</div>`}</div>
    </div>
    <div class="tools"><div class="chips">${[['all', 'Все'], ['full', 'Оплачено 100%'], ['pre', 'Предоплата'], ['cod', 'При получении'], ['inst', 'Рассрочка'], ['wait', 'Ждём доплату']].map(([k, l]) => chip(S.pf === k, 'pf', k, l)).join('')}</div><div class="sp"></div>
      <label class="inp s">${ic('search', 16)}<input id="oq" value="${esc(S.oq)}" placeholder="Имя, телефон, город" autocomplete="off" aria-label="Поиск клиента"></label></div>
    <div class="cgrid">${list.slice(0, lim).map(ccard).join('') || `<div class="card">${empty('Продаж не нашлось', 'Выберите другой период или способ оплаты', 'user')}</div>`}</div>
    ${list.length > 24 ? `<div style="display:flex;justify-content:center;margin-top:12px"><button class="mini" data-act="alls">${S.allS ? 'Свернуть' : `Показать все ${list.length}`}</button></div>` : ''}`;
  },

  /* --- Владелец: заказы за день --- */
  orders() {
    const t = TODAY(), y = addD(t, -1), d = S.oday && S.oday <= t ? S.oday : t, a = SALES(d, d), x = dayX(d);
    const hist = !a.length && x.ord > 0, n = hist ? x.ord : a.length, u = hist ? sum(Object.values(x.it)) : sum(a.map(qty)), v = hist ? x.rev : sum(a.map(o => o.sum || 0));
    const days = range(addD(t, -13), t).map(k => ({ k, n: SALES(k, k).length || dayX(k).ord })), mx = Math.max(1, ...days.map(z => z.n));
    const dl = d === t ? 'Сегодня' : d === y ? 'Вчера' : dL(d);
    return lead(`${dl}: ${n} ${plw(n, 'заказ', 'заказа', 'заказов')}`,
      `${dL(d)}, ${wd(d)}. ${num(u)} шт товара на ${tg(v)}. ${hist ? 'За этот день в системе сохранён только итог, без карточек клиентов.' : 'Нажмите на карточку, чтобы увидеть, что заказал клиент, адрес и оплату.'}`, '',
      kpi('Заказов', n, 'num', dl.toLowerCase()) + kpi('Товара', u, 'sht', 'штук в заказах') + kpi('На сумму', v, 'big', `средний чек ${tg(n ? v / n : 0)}`, 'hero'),
      `<div class="pbar"><div class="chips">${chip(d === t, 'oday', t, 'Сегодня')}${chip(d === y, 'oday', y, 'Вчера')}</div><div class="dr dnav${d < y ? ' on' : ''}"><button class="ib sm" data-act="oday" data-arg="${addD(d, -1)}" aria-label="Предыдущий день">‹</button><label>День <input type="date" data-chg="oday" value="${d}" max="${t}" aria-label="Выбрать день"></label><button class="ib sm" data-act="oday" data-arg="${d < t ? addD(d, 1) : t}" aria-label="Следующий день"${d >= t ? ' disabled' : ''}>›</button></div></div>`) + `
    ${(() => { const w = ORD().filter(o => needDlv(o) || needShip(o)), dd = ORD().filter(o => o.dv && o.dv.d === d), ss = ORD().filter(o => o.sh && o.sh.d === d); return `<div class="card dvsum" style="margin-bottom:14px"><div class="ch"><div><h3>Доставка и отправка</h3><div class="sub">${dl}: по ${CITY0} ${dd.length} · в города ${ss.length} · ждут ${w.length}</div><div class="sub">Доставка за наш счёт ${tg(sum(ss.map(dlCost)))} · клиент платит сам: ${ss.filter(o => dpay(o) === 'cl').length} · по ${CITY0} бесплатно</div></div><a class="lnk" href="#dlv">Подробно ${ic('arrow', 14)}</a></div>
      ${WHS().map(x => { const n = dd.filter(o => o.dv.w === x.id).length, m = ss.filter(o => o.sh.w === x.id).length; return `<div class="li"><span class="avs">${ini(x)}</span><div class="tx"><b>${esc(x.n)}</b><span>доставил(а) ${n} · отправил(а) ${m}</span></div><div class="am">${n + m}</div></div>`; }).join('')}</div>`; })()}
    <div class="card" style="margin-bottom:14px"><div class="ch"><div><h3>Заказы по дням</h3><div class="sub">Последние 14 дней · нажмите на день</div></div></div>
      <div class="dbars">${days.map(z => `<button class="db${z.k === d ? ' on' : ''}" data-act="oday" data-arg="${z.k}" title="${dL(z.k)}: ${z.n} ${plw(z.n, 'заказ', 'заказа', 'заказов')}"><b>${z.n}</b><i style="height:${Math.max(4, z.n / mx * 70)}px"></i><span>${+z.k.slice(8)}</span></button>`).join('')}</div></div>
    <div class="cgrid">${a.map(ccard).join('') || `<div class="card">${empty(hist ? 'Карточек за этот день нет' : 'В этот день заказов нет', hist ? 'Есть только итог дня — он учтён в отчётах' : 'Выберите другой день', 'box')}</div>`}</div>`;
  },

  /* --- Склад: закуп товара и мелкие расходы --- */
  stock() {
    const wh = R().r === 'wh', act = isWh(), P = per(), T = tot(P.a, P.b);
    const pu = ent('purchases').filter(p => p.d >= P.a && p.d <= P.b), ex = ent('expenses').filter(e => e.c === WEXP && e.d >= P.a && e.d <= P.b);
    const puV = T.pu, puQ = sum(Object.values(T.inq)), exV = sum(ex.map(e => e.v || 0)), all = puV + exV;
    const exD = {}; ex.forEach(e => exD[e.d] = (exD[e.d] || 0) + (e.v || 0));
    const docQ = {}, docV = {}; pu.forEach(p => { docQ[p.it] = (docQ[p.it] || 0) + (p.q || 0); docV[p.it] = (docV[p.it] || 0) + pv(p); });
    const byP = Object.entries(T.inq).filter(([, q]) => q > 0).map(([i, q]) => ({ p: prod(i), q, v: (docV[i] || 0) + (q - (docQ[i] || 0)) * (prod(i).b || 0) })).sort((a, b) => b.v - a.v);
    const jr = [...pu.map(p => ({ d: p.d, t: p.t, ic: 'cart', c: 'info', b: `${prod(p.it).n} × ${p.q}`, s: `${tg(Math.round(pv(p) / (p.q || 1)))} за шт${p.sup && p.sup !== '—' ? ' · ' + p.sup : ''}`, nt: p.nt, by: p.who, v: pv(p), k: p._k, del: 'delpu', inv: p.inv ? (invUrl(p) || 'demo') : 'none' })),
      ...ex.map(e => ({ d: e.d, t: e.t, ic: 'wallet', c: 'warn', b: e.n || 'Мелкий расход', s: 'мелкий расход', by: e.by, v: e.v, k: e._k, del: 'delexp' }))].sort((a, b) => (b.d + (b.t || '')) > (a.d + (a.t || '')) ? 1 : -1);
    const lim = S.allMv ? jr.length : 12, t = TODAY();
    const kp = kpi('Закуп товара', -puV, 'big', `${num(puQ)}\u00a0шт товара`) + kpi('Мелкие расходы', -exV, 'big', `${ex.length} ${plw(ex.length, 'покупка', 'покупки', 'покупок')}`) + kpi('Все расходы склада', -all, 'big', P.ll, 'hero');
    const wact = `<div class="dms wact"><button class="dm1" data-act="inc"><span class="ico">${ic('cart', 22)}</span><span><b>Закуп товара</b><small>какой товар, сколько штук, на какую сумму</small></span>${ic('plus', 16)}</button><button class="dm1" data-act="wexp"><span class="ico">${ic('wallet', 22)}</span><span><b>Мелкий расход</b><small>скотч, коробки, плёнка, инструменты</small></span>${ic('plus', 16)}</button></div>`;
    return lead(`${P.l}: расходы склада ${big(-all)}`,
      act ? 'Купили товар — «Закуп товара»: что, сколько штук и на какую сумму. Цена у поставщика меняется — указывайте ту, по которой купили. Скотч, коробки, инструменты — «Мелкий расход». Владелец видит каждую запись сразу.'
         : 'Что склад закупил и сколько на это потрачено: товар у поставщиков и мелочи — скотч, коробки, инструменты. Записи вносит склад, они сразу попадают в финансы.',
      act ? `<button class="btn ghost dsk" data-act="wexp">${ic('wallet', 16)}Мелкий расход</button><button class="btn dsk" data-act="inc">${ic('cart', 16)}Закуп товара</button>` : '',
      wh ? '' : kp, perChips(wh)) + `
    ${act ? wact : ''}${wh ? `<div class="grid k5 wk">${kp}</div>` : ''}
    <div class="grid${wh ? '' : ' g11'}">
      <div class="card"><div class="ch"><div><h3>Журнал закупа</h3><div class="sub">${P.ll} · ${jr.length} ${plw(jr.length, 'запись', 'записи', 'записей')}</div></div></div>
        ${jr.slice(0, lim).map(x => `<div class="li jr">${x.inv && x.inv !== 'none' ? `<button class="ico thumb" data-act="inv" data-arg="${x.k}" aria-label="Открыть накладную">${x.inv === 'demo' ? ic('note', 18) : `<img src="${esc(x.inv)}" alt="">`}</button>` : `<div class="ico ${x.c}">${ic(x.ic, 18)}</div>`}<b class="jt">${esc(x.b)}</b><div class="am bad-t">${tg(-x.v)}</div>${x.nt ? `<span class="js jnt">${ic('note', 13)}${esc(x.nt)}</span>` : ''}<span class="js">${dS(x.d)} ${x.t || ''} · ${esc(x.s)}${x.by ? ' · ' + esc(fn(who(x.by))) : ''}${x.inv === 'none' ? ' · <em class="warn-t">без накладной</em>' : x.inv ? ` · <a href="#" data-act="inv" data-arg="${x.k}">накладная</a>` : ''}</span>${act && x.d === t ? `<button class="ib sm" data-act="${x.del}" data-arg="${x.k}" aria-label="Удалить запись">${ic('trash', 15)}</button>` : ''}</div>`).join('') || `<p class="sub">${wh ? 'Записей пока нет — нажмите «Закуп товара» или «Мелкий расход».' : 'За период склад ничего не записывал.'}</p>`}
        ${jr.length > 12 ? `<button class="mini" data-act="allmv" style="margin-top:10px">${S.allMv ? 'Свернуть' : `Показать все ${jr.length}`}</button>` : ''}</div>
      ${wh ? '' : `<div class="card"><div class="ch"><div><h3>Что закупали</h3><div class="sub">${P.ll} · ${num(puQ)} шт на ${big(puV)}</div></div></div>
        ${byP.slice(0, 10).map(x => `<div class="li cl" data-act="prod" data-arg="${x.p.id}">${pi(x.p)}<div class="tx"><b>${esc(x.p.n)}</b><span>${num(x.q)} шт · в среднем ${tg(x.v / x.q)} за шт</span></div><div class="am">${tg(-x.v)}</div></div>`).join('') || empty('За период товар не закупали', 'Закупы склада появятся здесь', 'cart')}</div>`}
    </div>
    ${restCard(T, P)}
    ${wh ? '' : (() => { const dv = ORD().filter(o => o.dv && o.dv.d >= P.a && o.dv.d <= P.b), sh = ORD().filter(o => o.sh && o.sh.d >= P.a && o.sh.d <= P.b); return `<div class="card" style="margin-top:14px"><div class="ch"><div><h3>Ребята склада</h3><div class="sub">${P.ll} · кто закупал, развозил и отправлял</div></div></div>
      ${WHS().map(x => { const a = pu.filter(p => p.who === x.id), e = ex.filter(y => y.by === x.id), n = dv.filter(o => o.dv.w === x.id).length + sh.filter(o => o.sh.w === x.id).length; return `<div class="li"><span class="avs">${ini(x)}</span><div class="tx"><b>${esc(x.n)}</b><span>${a.length ? `${a.length} ${plw(a.length, 'закуп', 'закупа', 'закупов')} на ${tg(sum(a.map(pv)))}` : 'закупов нет'}${e.length ? ` · мелочи ${tg(sum(e.map(y => y.v || 0)))}` : ''}</span></div><div class="am">${n}<small>${plw(n, 'заказ', 'заказа', 'заказов')} увёз</small></div></div>`; }).join('') || empty('Ребят склада пока нет', 'Добавьте их в настройках с ролью «Склад»', 'user')}</div>`; })()}
    ${wh ? '' : `<div class="card" style="margin-top:14px"><div class="ch"><div><h3>По дням</h3><div class="sub">${P.one ? `7 дней до ${dL(P.b)}` : P.ll} · сколько ушло на склад каждый день</div></div></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>День</th><th class="r">Товара, шт</th><th class="r">Закуп товара</th><th class="r">Мелкие расходы</th><th class="r">Всего расходов</th></tr></thead><tbody>
      ${(P.one ? range(addD(P.b, -6), P.b).map(dayX) : T.days).slice().reverse().map(z => { const m = exD[z.k] || (P.one ? sum(ent('expenses').filter(e => e.c === WEXP && e.d === z.k).map(e => e.v || 0)) : 0); return `<tr class="${z.k === P.a && P.one ? 'now' : ''}"><td style="white-space:nowrap">${dS(z.k)}, ${wd(z.k)}</td><td class="r">${num(sum(Object.values(z.inq)))}</td><td class="r">${num(-z.pu)}</td><td class="r">${num(-m)}</td><td class="r"><b class="bad-t">${num(-(z.pu + m))}</b></td></tr>`; }).join('')}
      ${!P.one && T.days.length > 1 ? `<tr class="tot"><td>Итого</td><td class="r">${num(puQ)}</td><td class="r">${num(-puV)}</td><td class="r">${num(-exV)}</td><td class="r"><b class="bad-t">${num(-all)}</b></td></tr>` : ''}</tbody></table></div></div>`}`;
  },

  /* --- Администратор: расходы по статьям --- */
  adm() {
    const P = per(), byd = (a, b) => (b.d + (b.t || '')) > (a.d + (a.t || '')) ? 1 : -1;
    const ex = ent('expenses').filter(e => ADMN.includes(e.c) && e.d >= P.a && e.d <= P.b).sort(byd), all = sum(ex.map(e => e.v || 0));
    const cv = c => sum(ex.filter(e => e.c === c).map(e => e.v || 0)), bn = sum(ex.map(e => e.bn || 0)), pn = sum(ex.filter(e => PNL[e.c]).map(e => e.v || 0)) + bn, t = TODAY();
    const kp = kpi('Все расходы', -all, 'big', `${ex.length} ${plw(ex.length, 'запись', 'записи', 'записей')}`, 'hero') + kpi('Зарплата, бонусы, аванс', -(cv('Зарплата') + cv('Аванс')), 'big', bn ? `в т.ч. бонусы ${tg(bn)}` : 'выплаты команде') + kpi('Эфиры и таргет', -(cv('Продвижение эфиров') + cv('Таргет')), 'big', 'реклама') + kpi('Остальное', -(all - cv('Зарплата') - cv('Аванс') - cv('Продвижение эфиров') - cv('Таргет')), 'big', 'аренда, коммуналка, вакансии и др.');
    return lead(`${P.l}: расходы ${big(-all)}`, 'Записывайте каждый расход по статье: зарплата и бонусы, аванс, аренда, коммуналка, эфиры, таргет, вакансии, продукты, расходники, телефоны. Владелец видит всё сразу в финансах.',
      `<button class="btn dsk" data-act="aexp">${ic('plus', 16)}Новый расход</button>`, '', perChips(1)) + `
    <div class="dms acat">${ADMC.map(([c, i, d]) => `<button class="dm1" data-act="aexp" data-arg="${esc(c)}"><span class="ico">${ic(i, 20)}</span><span><b>${esc(ACL(c))}</b><small>${cv(c) ? tg(cv(c)) : d}</small></span>${ic('plus', 16)}</button>`).join('')}</div>
    <div class="grid k5 wk">${kp}</div>
    <div class="grid g11 gtop">
      <div class="card"><div class="ch"><div><h3>Журнал расходов</h3><div class="sub">${P.ll} · ${ex.length} ${plw(ex.length, 'запись', 'записи', 'записей')}${pn !== all ? ` · в прибыль дня ${tg(pn)}` : ''}</div></div></div>
        ${ex.slice(0, S.allMv ? ex.length : 15).map(e => `<div class="li jr"><div class="ico ${PNL[e.c] ? 'warn' : 'good'}">${ic((ADMC.find(x => x[0] === e.c) || [])[1] || 'wallet', 18)}</div><b class="jt">${esc(e.n || e.c)}</b><div class="am bad-t">${tg(-(e.v || 0))}</div><span class="js">${e.d === t ? 'сегодня' : dS(e.d)} ${e.t || ''} · ${esc(ACL(e.c))}${e.bn ? ' · бонус ' + tg(e.bn) : ''}${e.to && e.to !== 'all' ? ' · ' + esc(who(e.to).n) : ''}${e.by ? ' · записал(а) ' + esc(fn(who(e.by))) : ''}</span>${e.by === R().id && e.d === t ? `<button class="ib sm" data-act="delexp" data-arg="${e._k}" aria-label="Удалить запись">${ic('trash', 15)}</button>` : ''}</div>`).join('') || empty('За период расходов нет', 'Нажмите на статью выше, чтобы записать расход', 'wallet')}
        ${ex.length > 15 ? `<button class="mini" data-act="allmv" style="margin-top:10px">${S.allMv ? 'Свернуть' : `Показать все ${ex.length}`}</button>` : ''}</div>
      <div class="card"><div class="ch"><div><h3>По статьям</h3><div class="sub">${P.ll} · куда ушли деньги</div></div></div>
        ${ADMC.map(([c, i]) => ({ c, i, v: cv(c), n: ex.filter(e => e.c === c).length })).sort((a, b) => b.v - a.v).map(x => `<div class="li"><div class="ico ${PNL[x.c] ? 'warn' : 'good'}">${ic(x.i, 18)}</div><div class="tx"><b>${esc(ACL(x.c))}</b><span>${x.n ? `${x.n} ${plw(x.n, 'запись', 'записи', 'записей')} · ${pc(all ? x.v / all * 100 : 0)}` : 'нет расходов'}</span></div><div class="am">${tg(-x.v)}</div></div>`).join('')}</div>
    </div>`;
  },

  /* --- Доставка по Алматы: склад отвозит и отмечает, владелец видит --- */
  dlv() {
    const wh = isWh(), P = per(), by = (x, y) => (sday(x) + (x.shT || x.t || '')) > (sday(y) + (y.shT || y.t || '')) ? 1 : -1;
    const wait = ORD().filter(needDlv).sort(by), ship = ORD().filter(needShip).sort(by);
    const done = ORD().filter(o => o.dv && o.dv.d >= P.a && o.dv.d <= P.b), sent = ORD().filter(o => o.sh && o.sh.d >= P.a && o.sh.d <= P.b);
    const take = sum(wait.map(owe)), got = sum(done.map(o => o.dv.v || 0)), all = wait.length + ship.length;
    const kp = kpi('Ждут', all, 'num', `по ${CITY0} ${wait.length} · в города ${ship.length}`, 'hero')
      + kpi(`Доставили по ${CITY0}`, done.length, 'num', P.ll) + kpi('Отправили в города', sent.length, 'num', `за доставку заплатили ${tg(sum(sent.map(dlCost)))}`) + kpi('Взяли доплату', got, 'big', take ? `ещё взять ${tg(take)}` : 'при получении');
    const head = o => `<div class="lt"><span class="sub">№${o.no} · ${sday(o) === TODAY() ? 'сегодня' : dS(sday(o))} ${o.shT || o.t || ''}</span>`;
    const body = o => `<div class="meta">${esc(o.n)}</div>
      <div class="meta tel">${ic('phone', 13)}<a href="tel:${esc(String(o.ph || '').replace(/[^\d+]/g, ''))}">${esc(o.ph)}</a></div>
      <div class="pkl">${its(o).map(x => { const p = prod(x.it); return `<div class="it">${pi(p, 's')}<div class="nm"><b>${esc(p.n)}</b></div><b class="qn">× ${x.q}</b></div>`; }).join('')}</div>
      ${o.gift && o.gid ? `<div class="meta gift">${ic('gift', 13)}<span>Подарок: <b>${esc(o.gift)}</b></span></div>` : ''}
      ${o.note ? `<div class="meta">${ic('note', 13)}<span>${esc(o.note)}</span></div>` : ''}`;
    const card = o => { const ow = owe(o); return `<div class="lc dvc" data-act="ord" data-arg="${o._k}" tabindex="0" role="button" aria-label="Заказ ${o.no}">
      ${head(o)}${badge(ow ? 'Взять ' + tg(ow) : 'Оплачено', ow ? 'warn' : 'good', false)}</div>
      <div class="dva">${ic('pin', 18)}<b>${esc(o.adr || 'Адрес не указан — позвоните клиенту')}</b></div>${body(o)}
      ${wh ? `<div class="la"><button class="btn wide" data-act="dlvd" data-arg="${o._k}">${ic('check', 16)}Доставлено</button></div>` : ''}</div>`; };
    const scard = o => { const ow = owe(o); return `<div class="lc dvc shc" data-act="ord" data-arg="${o._k}" tabindex="0" role="button" aria-label="Заказ ${o.no}">
      ${head(o)}${badge(ow ? 'Наложенный ' + tg(ow) : 'Оплачено', ow ? 'warn' : 'good', false)}</div>
      <div class="dva">${ic('truck', 18)}<b>${esc(o.city || 'Город не указан')}</b></div>
      <div class="meta">${ic('pin', 13)}<span>${esc(o.adr || 'адрес не указан')}</span></div>
      <div class="meta dpm ${dpay(o)}">${ic('wallet', 13)}<span>${dpay(o) === 'cl' ? 'Доставку оплачивает <b>клиент</b> — отправить с оплатой получателем' : `Доставку оплачиваем <b>мы</b>${o.dl ? ' · около ' + tg(o.dl) : ''}`}</span></div>${body(o)}
      ${wh ? `<div class="la"><button class="btn wide" data-act="shipd" data-arg="${o._k}">${ic('truck', 16)}Отправлено</button></div>` : ''}</div>`; };
    const hist = [...done.map(o => ({ o, k: 'dv', x: o.dv })), ...sent.map(o => ({ o, k: 'sh', x: o.sh }))].sort((a, b) => (b.x.d + b.x.t) > (a.x.d + a.x.t) ? 1 : -1);
    const team = WHS().map(x => { const a = done.filter(o => o.dv.w === x.id), b = sent.filter(o => o.sh.w === x.id); return { x, n: a.length, m: b.length, v: sum(a.map(o => o.dv.v || 0)) }; }).sort((a, b) => (b.n + b.m) - (a.n + a.m));
    return lead(all ? `Доставка: ждут ${all}` : 'Доставка: всё отправлено',
      wh ? `По ${CITY0} отвозите сами — «Доставлено». В другие города отправляете службой — «Отправлено». Каждый раз выбираете себя, так видно, кто что сделал.`
         : `По ${CITY0} заказы развозят ребята со склада, в другие города — отправляют службой доставки. Каждый отмечает, что сделал, — здесь видно, кто сколько.`,
      '', wh ? '' : kp, perChips(wh)) + `
    ${wh ? `<div class="grid k5 wk">${kp}</div>` : ''}
    <div class="card" style="margin-bottom:14px"><div class="ch"><div><h3>Отвезти по ${CITY0}</h3><div class="sub">${wait.length ? `${wait.length} ${plw(wait.length, 'заказ', 'заказа', 'заказов')} · сначала самые ранние` : 'Новых заказов по городу нет'}</div></div></div>
      ${wait.length ? `<div class="cgrid">${wait.map(card).join('')}</div>` : empty('Все заказы доставлены', 'Новые заказы по ' + CITY0 + ' появятся здесь сразу после продажи', 'truck')}</div>
    <div class="card" style="margin-bottom:14px"><div class="ch"><div><h3>Отправить в другие города</h3><div class="sub">${ship.length ? `${ship.length} ${plw(ship.length, 'заказ', 'заказа', 'заказов')} · сначала самые ранние` : 'Все посылки отправлены'}</div></div></div>
      ${ship.length ? `<div class="cgrid">${ship.map(scard).join('')}</div>` : empty('Все посылки отправлены', 'Заказы в другие города появятся здесь сразу после продажи', 'truck')}</div>
    <div class="grid g11 gtop">
      <div class="card"><div class="ch"><div><h3>Доставили и отправили</h3><div class="sub">${P.ll} · ${hist.length} ${plw(hist.length, 'заказ', 'заказа', 'заказов')}</div></div></div>
        ${hist.slice(0, S.allMv ? hist.length : 12).map(({ o, k, x }) => `<div class="li jr cl" data-act="ord" data-arg="${o._k}">${k === 'sh' && x.ph ? `<button class="ico thumb" data-act="shph" data-arg="${o._k}" aria-label="Фото отправки">${shUrl(o) ? `<img src="${esc(shUrl(o))}" alt="">` : ic('camera', 18)}</button>` : `<div class="ico ${k === 'dv' ? 'good' : 'info'}">${ic(k === 'dv' ? 'check' : 'truck', 18)}</div>`}<b class="jt">${k === 'dv' ? esc(o.adr || o.city) : esc(o.city) + ' · ' + esc(x.svc || '')}</b><div class="am">${x.v ? '+' + tg(x.v) : k === 'sh' ? (dpay(o) === 'cl' ? '<small>платит клиент</small>' : '−' + tg(dlCost(o))) : ''}</div><span class="js">${x.d === TODAY() ? 'сегодня' : dS(x.d)} ${x.t || ''} · №${o.no} · ${esc(o.n)} · ${k === 'dv' ? 'доставил(а)' : 'отправил(а)'} <b>${esc(fn(who(x.w)))}</b>${x.trk ? ' · трек ' + esc(x.trk) : ''}${x.n ? ' · ' + esc(x.n) : ''}</span></div>`).join('') || empty('За период ничего не доставили и не отправили', 'Отметки «Доставлено» и «Отправлено» появятся здесь', 'truck')}
        ${hist.length > 12 ? `<button class="mini" data-act="allmv" style="margin-top:10px">${S.allMv ? 'Свернуть' : `Показать все ${hist.length}`}</button>` : ''}</div>
      ${cityCard(done, sent, P)}
      <div class="card"><div class="ch"><div><h3>Кто сколько</h3><div class="sub">${P.ll} · доставил по ${CITY0} и отправил в города</div></div></div>
        ${team.map(t => `<div class="li"><span class="avs">${ini(t.x)}</span><div class="tx"><b>${esc(t.x.n)}</b><span>доставил(а) ${t.n} · отправил(а) ${t.m}${t.v ? ` · доплата ${tg(t.v)}` : ''}</span></div><div class="am">${t.n + t.m}<small>${plw(t.n + t.m, 'заказ', 'заказа', 'заказов')}</small></div></div>`).join('') || empty('Ребят склада пока нет', 'Добавьте их в настройках с ролью «Склад»', 'user')}</div>
    </div>`;
  },

  /* --- Финансы --- */
  money() {
    const P = per(), T = tot(P.a, P.b), TP = cmpPer(P), opex = T.exp - T.cogs, s = SET();
    const arch = P.m && !Object.keys(idx()).some(k => k.startsWith(P.m)) ? D.months[P.m] : null;
    const pay = [...ent('purchases').filter(p => p.d >= P.a && p.d <= P.b).map(p => ({ d: p.d, t: p.t, ic: 'cart', c: 'info', b: `Закуп: ${prod(p.it).n} × ${p.q}`, s: `${p.sup && p.sup !== '—' ? p.sup + ' · ' : ''}${fn(who(p.who))}`, v: pv(p) })),
      ...ent('expenses').filter(e => e.d >= P.a && e.d <= P.b).map(e => ({ d: e.d, t: e.t, ic: 'wallet', c: PNL[e.c] ? 'warn' : 'good', b: e.n || e.c, s: e.c + (e.by ? ' · ' + fn(who(e.by)) : '') + (PNL[e.c] ? '' : ' · уже распределено по дням'), v: e.v, k: e._k }))]
      .sort((a, b) => (b.d + b.t) > (a.d + a.t) ? 1 : -1);
    const puM = T.pu;
    if (arch) return lead(`${P.l}: ${big(arch.net)} чистой прибыли`, `По этому месяцу в системе сохранены только итоги: выручка ${big(arch.rev)}, чистая прибыль ${big(arch.net)}. Подробная разбивка по статьям есть за месяцы, которые велись в системе.`, '',
      kpi('Выручка', arch.rev, 'big', P.ll) + kpi('Расходы', arch.rev - arch.net, 'big', 'все статьи') + kpi('Чистая прибыль', arch.net, 'big', `рентабельность ${pc(arch.net / arch.rev * 100)}`, 'hero'), perChips()) + chartCard(1);
    const st = [['Выручка', T.rev, 'grp'], ['Закуп проданного товара', -T.cogs, 'ind'], ['Валовая прибыль', T.rev - T.cogs, 'grp'], ...EXL.slice(1).map(([k, l]) => [l, -T[k], 'ind']), ['Чистая прибыль', T.net, 'tot']];
    const ex = EXL.map(([k, l]) => ({ l, v: T[k], s: pc(T[k] / T.exp * 100) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v);
    return lead(`${P.l}: ${big(T.net)} чистой прибыли`,
      `${P.ll[0].toUpperCase() + P.ll.slice(1)}. Выручка ${big(T.rev)}, все расходы ${big(T.exp)}, рентабельность ${pc(T.net / T.rev * 100)}.${S.per === 'month' ? ` Если темп сохранится, месяц закроется с выручкой ${big(fcMonth())}.` : ''}`,
      `<button class="btn ghost dsk" data-act="csv">${ic('copy', 16)}Скопировать отчёт</button><button class="btn" data-act="exp">${ic('plus', 16)}Расход</button>`,
      kpi('Выручка', T.rev, 'big', s.plan && P.m ? `план ${big(s.plan)} · ${pc(T.rev / s.plan * 100)}` : `${T.ord} ${plw(T.ord, 'заказ', 'заказа', 'заказов')} отправлено`, '', TP.has ? delta(T.rev, TP.rev) : '') +
      kpi('Закуп проданного', T.cogs, 'big', `${pc(T.cogs / T.rev * 100)} от выручки`) +
      kpi('Прочие расходы', opex, 'big', 'доставка, зарплаты, аренда, эфиры, комиссии') +
      kpi('Чистая прибыль', T.net, 'big', TP.has ? `${P.m ? 'к тем же дням прошлого месяца' : 'к прошлому периоду'}: ${sgn((T.net / TP.net - 1) * 100)}` : 'сравнить пока не с чем', 'hero', TP.has ? delta(T.net, TP.net) : '') +
      kpi('Оплачено поставщикам', puM, 'big', 'закуп идёт на склад, а не в расход'), perChips()
    ) + `
    ${chartCard()}
    <div class="grid g11 gtop">
      <div class="card"><div class="ch"><div><h3>Прибыль и убытки</h3><div class="sub">${P.ll}</div></div></div>
        <table class="tbl pnl"><tbody>${st.map(([l, v, c]) => `<tr class="${c}"><td>${l}</td><td class="r ${c === 'tot' ? (v >= 0 ? 'good-t' : 'bad-t') : ''}">${tg(v)}</td><td class="r sub">${T.rev ? pc(Math.abs(v) / T.rev * 100) : '—'}</td></tr>`).join('')}</tbody></table>
        <p class="sub" style="margin:12px 0 0">Оклады и аренда распределяются по дням месяца, упаковка — ${tg(s.pack)} на заказ, комиссия Kaspi — ${pc(s.ck)} от выручки.</p></div>
      <div class="card"><div class="ch"><div><h3>Структура расходов</h3><div class="sub">Все расходы: ${tg(T.exp)}</div></div></div>${hbars(ex, ex[0]?.v)}</div>
    </div>
    <div class="grid"><div class="card"><div class="ch"><div><h3>По дням</h3><div class="sub">Каждая строка — полный расчёт прибыли дня</div></div></div>
        <div class="scroll"><table class="tbl"><thead><tr><th>День</th><th class="r">Заказов</th><th class="r">Выручка</th><th class="r">Товар и подарки</th><th class="r">Доставка</th><th class="r">Зарплаты и аренда</th><th class="r">Эфиры</th><th class="r">Комиссии</th><th class="r">Прочее</th><th class="r">Чистая</th></tr></thead>
        <tbody>${T.days.slice().reverse().map(x => `<tr class="${x.k === TODAY() ? 'now' : ''}"><td style="white-space:nowrap">${dS(x.k)}, ${wd(x.k)}</td><td class="r">${x.ord}</td><td class="r">${num(x.rev)}</td><td class="r">${num(x.cogs + x.gf)}</td><td class="r">${num(x.dl)}</td><td class="r">${num(x.sal + x.rent)}</td><td class="r">${num(x.ad)}</td><td class="r">${num(x.cm + x.ck)}</td><td class="r">${num(x.pk + x.ex)}</td><td class="r"><b class="${x.net >= 0 ? 'good-t' : 'bad-t'}">${num(x.net)}</b></td></tr>`).join('')}
        ${T.days.length > 1 ? `<tr class="tot"><td>Итого</td><td class="r">${num(T.ord)}</td><td class="r">${num(T.rev)}</td><td class="r">${num(T.cogs + T.gf)}</td><td class="r">${num(T.dl)}</td><td class="r">${num(T.sal + T.rent)}</td><td class="r">${num(T.ad)}</td><td class="r">${num(T.cm + T.ck)}</td><td class="r">${num(T.pk + T.ex)}</td><td class="r">${num(T.net)}</td></tr>` : ''}</tbody></table></div></div></div>
    <div class="grid"><div class="card"><div class="ch"><div><h3>Закуп и платежи</h3><div class="sub">${P.ll} · ${pay.length} ${plw(pay.length, 'операция', 'операции', 'операций')}</div></div></div>
        ${pay.slice(0, S.allPay ? 999 : 10).map(x => `<div class="li"><div class="ico ${x.c}">${ic(x.ic, 18)}</div><div class="tx"><b>${esc(x.b)}</b><span>${dS(x.d)} ${x.t || ''} · ${esc(x.s)}</span></div><div class="am">−${tg(x.v)}</div>${x.k ? `<button class="ib sm" data-act="delexp" data-arg="${x.k}" aria-label="Удалить расход">${ic('trash', 15)}</button>` : ''}</div>`).join('') || '<p class="sub">Операций нет</p>'}
        ${pay.length > 10 ? `<button class="mini" data-act="allpay" style="margin-top:10px">${S.allPay ? 'Свернуть' : `Показать все ${pay.length}`}</button>` : ''}</div></div>`;
  },

  /* --- Настройки владельца --- */
  settings() {
    const s = SET(), reqs = ent('requests'), acc = ent('access');
    const demoN = sum(['orders', 'purchases', 'expenses', 'adjust', 'history', 'months'].map(c => ent(c).filter(x => x.demo).length));
    return lead('Настройки', 'Сотрудники и их аккаунты, наборы, доставка по городам, постоянные расходы. Менять настройки может только владелец.', '') + `
    ${demoN ? `<div class="card demo"><div class="ch" style="margin:0"><div><h3>Сейчас в системе демонстрационные данные</h3><div class="sub">${demoN} записей: заказы, закупы, расходы и итоги прошлых месяцев. Когда будете готовы работать по-настоящему — удалите их. Наборы, сотрудники и города останутся.</div></div><button class="btn danger" data-act="demo">${ic('trash', 16)}Удалить демо-данные</button></div></div>` : ''}
    <div class="grid g11 gtop">
      <div class="card"><div class="ch"><div><h3>Аккаунты</h3><div class="sub">Кто открыл систему и под каким профилем работает</div></div></div>
        ${reqs.length ? `<div class="grp-t">Ждут подтверждения</div>${reqs.map(q => `<div class="li"><span class="av">${ic('user', 18)}</span><div class="tx"><b data-uid="${esc(q._k)}">Сотрудник</b><span>просит доступ как: ${esc(who(q.staff).n)}</span></div><label class="selc"><select data-chg="grant" data-uid="${esc(q._k)}" aria-label="Профиль сотрудника"><option value="">Подтвердить как…</option>${STAFF().map(x => `<option value="${x.id}">${esc(x.n)} · ${ROLES[x.role]}</option>`).join('')}</select></label><button class="ib sm" data-act="rejreq" data-arg="${esc(q._k)}" aria-label="Отклонить">${ic('x', 15)}</button></div>`).join('')}` : ''}
        ${acc.length ? `<div class="grp-t">Подключены</div>${acc.map(a => `<div class="li"><span class="av">${ini(who(a.staff))}</span><div class="tx"><b data-uid="${esc(a._k)}">Сотрудник</b><span>работает как ${esc(who(a.staff).n)} · ${ROLES[who(a.staff).role] || ''}</span></div><button class="mini" data-act="revoke" data-arg="${esc(a._k)}">Отключить</button></div>`).join('')}` : ''}
        ${!reqs.length && !acc.length ? `<p class="sub">Пока никто из команды не подключился.</p>` : ''}
        <div class="hint">${ic('lock', 16)}<span>Как подключить сотрудника: поделитесь этой страницей с правом «вносить изменения». Сотрудник открывает её, выбирает себя в списке — запрос появится здесь. Вы подтверждаете, и у него откроются только его разделы: менеджеру — карточки клиентов, складу — закуп товара и мелкие расходы.</span></div></div>
      <div class="card"><div class="ch"><div><h3>Сотрудники</h3><div class="sub">Оклад в месяц и комиссия менеджера от продаж. Выплаты — в «Финансах» кнопкой «Расход»</div></div><button class="mini acc" data-act="staff">${ic('plus', 14)}Добавить</button></div>
        ${STAFF().map(x => `<div class="li cl" data-act="staff" data-arg="${x.id}"><span class="avs">${ini(x)}</span><div class="tx"><b>${esc(x.n)}</b><span>${ROLES[x.role] || ''}${x.cm ? ` · комиссия ${x.cm}%` : ''}</span></div><div class="am">${x.role === 'team' ? `<small>вход для всех менеджеров</small>` : `${tg(x.sal || 0)}<small>в месяц</small>`}</div></div>`).join('') || '<p class="sub">Добавьте сотрудников</p>'}</div>
    </div>
    <div class="card" style="margin-bottom:14px"><div class="ch"><div><h3>Наборы посуды</h3><div class="sub">Ассортимент: из него менеджер выбирает товары в карточке клиента, а склад — в закупе</div></div><button class="mini acc" data-act="pedit">${ic('plus', 14)}Добавить набор</button></div>
      <div class="scroll"><table class="tbl"><thead><tr><th>Набор</th><th class="r">Предметов</th><th class="r">Закуп</th><th class="r">Цена</th><th class="r">Маржа</th><th></th></tr></thead><tbody>
      ${SPR().map(p => `<tr class="cl" data-act="pedit" data-arg="${p.id}"><td>${prd(p)}</td><td class="r">${p.pcs || '—'}</td><td class="r">${tg(p.b)}</td><td class="r">${tg(p.p)}</td><td class="r">${pc((p.p - p.b) / p.p * 100)}</td><td class="r">${ic('edit', 16)}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card" style="margin-bottom:14px"><div class="ch"><div><h3>Подарки клиентам</h3><div class="sub">Из них менеджер выбирает подарок в карточке клиента. При продаже подарок списывается со склада, закупочная цена идёт в расходы</div></div><button class="mini acc" data-act="gedit">${ic('plus', 14)}Подарок</button></div>
      ${GIFTS().map(g => `<div class="li cl" data-act="gedit" data-arg="${g.id}"><div class="ico info">${ic('gift', 18)}</div><div class="tx"><b>${esc(g.n)}</b><span>закуп ${tg(g.b || 0)} · на складе ${num(free(g))}\u00a0шт</span></div><div class="am">${ic('edit', 16)}</div></div>`).join('') || '<p class="sub">Добавьте подарки, которые клиент может выбрать</p>'}</div>
    <div class="grid g11 gtop">
      <div class="card"><div class="ch"><div><h3>Доставка по городам</h3><div class="sub">Подставляется в заказ при выборе города</div></div><button class="mini acc" data-act="city">${ic('plus', 14)}Город</button></div>
        <div class="cities">${s.cities.map((c, i) => `<button class="cty" data-act="city" data-arg="${i}"><span>${esc(c.n)}</span><b>${isLoc({ city: c.n }) ? 'бесплатно' : tg(c.c)}</b></button>`).join('')}</div></div>
      <div class="card"><div class="ch"><div><h3>Постоянные расходы и план</h3><div class="sub">Участвуют в расчёте чистой прибыли каждого дня</div></div><button class="mini" data-act="fixed">${ic('edit', 14)}Изменить</button></div>
        <div class="facts f2" style="margin-top:0"><div>Аренда в месяц<b>${tg(s.rent)}</b></div><div>Оклады в месяц<b>${tg(salM())}</b></div><div>Упаковка на заказ<b>${tg(s.pack)}</b></div><div>Комиссия Kaspi / банка<b>${pc(s.ck)}</b></div><div>План выручки на месяц<b>${s.plan ? big(s.plan) : 'не задан'}</b></div><div>Время эфиров<b>${esc((s.live || []).join(', ') || '—')}</b></div></div>
        <div class="ch" style="margin:16px 0 8px"><h3>Поставщики</h3></div><p class="sub" style="margin:0">${esc(s.sups.join(' · ') || 'не указаны')}</p></div>
    </div>`;
  }
};
const chartCard = (fm) => { if (fm) S.chart = 'months'; return `<div class="card" style="margin-bottom:14px"><div class="ch"><div><h3>${S.chart === 'days' ? 'Выручка и чистая прибыль по дням' : 'Выручка и чистая прибыль по месяцам'}</h3><div class="sub">${S.chart === 'days' ? per().ll + ' · пунктир — прогноз на сегодня' : 'Последние 12 месяцев'}</div></div>
  <div class="pa">${legend()}<div class="chips">${chip(S.chart === 'days', 'chart', 'days', 'По дням')}${chip(S.chart === 'months', 'chart', 'months', 'По месяцам')}</div></div></div>
  <svg class="chart" data-chart="${S.chart === 'days' ? 'per' : 'months'}" style="height:290px" role="img" aria-label="График выручки и прибыли"></svg></div>`; };

/* Карточка клиента в списке */
const payB = o => { const w = owe(o), P = pinfo(o); return badge(payS(o), w ? 'warn' : P.m === 'Рассрочка' ? 'info' : 'good', false); };
const payLine = o => { const P = pinfo(o); return `${esc(payL(o))}${P.mode === 'pre' ? ` · предоплата ${tg(P.pre)}` : P.mode === 'cod' ? ' · оплата при получении' : P.m === 'Рассрочка' ? '' : ' · 100%'}`; };
function ccard(o) {
  const r = R().r, w = who(o.m), ow = owe(o);
  return `<div class="lc cc" data-act="ord" data-arg="${o._k}" tabindex="0" role="button" aria-label="Клиент ${esc(o.n)}">
    <div class="lt"><span class="sub">№${o.no} · ${sday(o) === TODAY() ? '' : dS(sday(o)) + ', '}${o.shT || o.t || ''}</span>${o.src ? `<span class="sub">${esc(srcN(o.src))}</span>` : ''}</div>
    <b class="cn">${esc(o.n)}</b>
    <div class="meta tel">${ic('phone', 13)}${esc(o.ph)}</div>
    <div class="meta">${ic('pin', 13)}${esc(o.city || '')}${o.adr ? ', ' + esc(o.adr) : ''}</div>
    <div class="pkl">${its(o).map(x => { const p = prod(x.it); return `<div class="it">${pi(p, 's')}<div class="nm"><b>${esc(p.n)}</b></div><b class="qn">× ${x.q}</b></div>`; }).join('')}</div>
    ${o.gift ? `<div class="meta gift">${ic('gift', 13)}<span>Подарок: <b>${esc(o.gift)}</b></span></div>` : ''}
    ${isSale(o) ? `<div class="meta dvm ${wayDone(o) ? 'good-t' : 'warn-t'}">${ic('truck', 13)}<span>${esc(wayLine(o))}</span></div>` : ''}
    <div class="cf"><b class="sum">${tg(o.sum || 0)}</b>${payB(o)}</div>
    <div class="meta pay">${ic('card', 13)}<span>${payLine(o)}</span></div>
    ${ow ? `<div class="meta warn-t">${ic('alert', 13)}<span>Доплата при получении: <b>${tg(ow)}</b></span></div>` : ''}
    <div class="la"><span class="avs" title="${esc(w.n)}">${ini(w)}</span><span class="sub">${esc(fn(w))}</span><span class="sp"></span>${ow && r === 'mgr' ? `<button class="mini acc" data-act="pp" data-arg="${o._k}">Доплата получена</button>` : ''}</div></div>`;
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
  const step = cw < 26 ? 2 : 1, ci = data.findIndex(m => m.cur);
  /* Подпись дня рядом с выделенным днём не показываем — иначе подписи слипаются */
  const showLab = i => i === ci || (i % step === 0 && !(step > 1 && ci >= 0 && Math.abs(i - ci) === 1));
  data.forEach((m, i) => {
    const cx = P.l + cw * i + cw / 2, cur = m.cur;
    const bw = Math.max(7, Math.min(cw * 0.62, 34)), x = cx - bw / 2, rx = Math.min(8, bw / 2.4);
    let g = '';
    if (cur && opt.fc) g += `<rect class="ghost" x="${x}" y="${y(opt.fc)}" width="${bw}" height="${y0 - y(opt.fc)}" rx="${rx}"/>`;
    g += `<rect class="rev bar" style="--i:${i}" x="${x}" y="${y(m.rev)}" width="${bw}" height="${y0 - y(m.rev)}" rx="${rx}"/>`;
    g += `<rect class="prof bar" style="--i:${i}" x="${x}" y="${y(m.net)}" width="${bw}" height="${y0 - y(m.net)}" rx="${rx}"/>`;
    if (showLab(i)) g += `<text class="ax" x="${cx}" y="${H - (opt.two ? 18 : 6)}" text-anchor="middle"${cur ? ' style="fill:var(--ink);font-weight:600"' : ''}>${m.lab}</text>${opt.two ? `<text class="ax" x="${cx}" y="${H - 4}" text-anchor="middle">${m.lab2}</text>` : ''}`;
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
  { id: 'sales', t: 'Продажи', i: 'inbox', r: ['owner'] },
  { id: 'orders', t: 'Заказы', i: 'pack', r: ['owner'] },
  { id: 'clients', t: 'Клиенты', i: 'inbox', r: ['mgr'] },
  { id: 'stock', t: 'Склад', i: 'box', r: ['owner', 'wh', 'adm'] },
  { id: 'dlv', t: 'Доставка', i: 'truck', r: ['owner', 'wh', 'adm'], hide: ['owner'] },
  { id: 'adm', t: 'Расходы', i: 'wallet', r: ['adm'] },
  { id: 'money', t: 'Финансы', i: 'wallet', r: ['owner'] },
  { id: 'settings', t: 'Настройки', s: 'Опции', i: 'cog', r: ['owner'] }
];
const navFor = all => NAV.filter(n => (n.r.includes(R().r) || (R().adm && n.id === 'adm')) && (all || !(n.hide || []).includes(R().r)));
const home = () => ({ owner: 'dash', mgr: 'clients', wh: 'stock', adm: 'stock' }[R().r] || navFor(1)[0]?.id || 'dash');
const brand = `<a class="brand" href="#"><span class="logo">${ic('pot', 20)}</span><span>Посуда · учёт<small>Эфиры, склад, финансы</small></span></a>`;
function shell() {
  const r = R(), nav = navFor();
  document.documentElement.dataset.role = r.r;
  const who_ = r.r === 'owner' ? { n: ME.name || 'Владелец' } : who(r.id);
  $('#top').innerHTML = `${brand}<nav class="nav" aria-label="Разделы">${nav.map(n => `<a href="#${n.id}" data-id="${n.id}">${ic(n.i, 17)}<span class="t">${n.t}</span>${n.s ? `<span class="ts">${n.s}</span>` : ''}${n.b ? `<span class="cnt"></span>` : ''}</a>`).join('')}</nav><div class="sp"></div>
    ${r.r === 'owner' || r.r === 'mgr' ? `<label class="search">${ic('search', 16)}<input id="q" placeholder="Клиент, телефон, № заказа" autocomplete="off" aria-label="Поиск по клиентам"><kbd>⌘K</kbd></label>` : ''}
    ${r.r !== 'none' ? `<span class="live" id="clock"></span>
    ${r.r === 'mgr' ? `<button class="btn" data-act="new">${ic('plus', 16)}<span class="t">Новый клиент</span></button>` : r.r === 'wh' ? `<button class="btn" data-act="inc">${ic('cart', 16)}<span class="t">Закуп</span></button>` : r.r === 'adm' ? `<button class="btn" data-act="aexp">${ic('plus', 16)}<span class="t">Расход</span></button>` : ''}` : ''}
    ${r.r === 'none' ? '' : `<button class="btn ghost thelp" data-act="tour" data-arg="menu" title="Видеоинструкция">${PLAY_I}<span class="t">Инструкция</span></button>`}
    ${r.r === 'none' ? '' : `<button class="me" data-act="menu" aria-haspopup="true" aria-label="Профиль"><span class="av">${r.r === 'owner' ? 'ВЛ' : ini(who_)}</span><span class="mt"><b>${esc(r.r === 'owner' ? 'Владелец' : fn(who_))}</b><small>${r.r === 'owner' ? 'все разделы' : ROLES[who_.role] || ''}</small></span></button>`}`;
  const q = $('#q');
  if (q) q.addEventListener('keydown', e => { if (e.key === 'Enter') { S.oq = e.target.value; e.target.value = ''; S.pf = 'all'; S.cf = 'all'; if (R().r === 'owner') S.per = '30'; go(R().r === 'mgr' ? 'clients' : 'sales'); render(); } });
  $('#bar').innerHTML = G() ? `<div class="asbar demo">${ic('eye', 16)}<span><b>Демо</b> · вы вошли как ${r.r === 'owner' ? 'владелец' : esc(fn(who(r.id))) + ', ' + esc(ROLES[who(r.id).role] || '').toLowerCase()}. Изменения видны только вам.</span><span class="sp"></span><div class="chips">${[['', 'Владелец'], [MG1()?.id, 'Менеджер'], [AM1()?.id, 'Админ + продажи'], [ADM1()?.id, 'Админ'], [WH1()?.id, 'Склад']].filter(x => x[0] !== undefined).map(([id, t]) => `<button class="chip${(S.as || '') === id ? ' on' : ''}" data-act="as" data-arg="${id}">${t}</button>`).join('')}</div><button class="mini" data-act="guest" data-arg="">Выйти</button></div>` : r.as ? `<div class="asbar">${ic('eye', 16)}<span>Вы смотрите систему глазами: <b>${esc(who(r.id).n)}</b>, ${esc(ROLES[who(r.id).role] || '').toLowerCase()}</span><button class="mini" data-act="as" data-arg="">Вернуться к владельцу</button></div>` : '';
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
  document.title = 'Посуда · учёт';
}

/* ===== Рендер ===== */
const view = $('#view');
let shellKey = '';
/* Плитки в одном ряду: подписи одной высоты, чтобы большие цифры стояли на одной линии */
function eqKpi() {
  $$('#view .kpi:not(.hero) > .l').forEach(l => l.style.minHeight = '');
  const rows = new Map();
  $$('#view .kpi:not(.hero) > .l').forEach(l => { const k = l.closest('.kpi'), y = Math.round(k.getBoundingClientRect().top); if (!k.offsetWidth) return; (rows.get(y) || rows.set(y, []).get(y)).push(l); });
  rows.forEach(ls => { if (ls.length < 2) return; const h = Math.max(...ls.map(l => l.getBoundingClientRect().height)); ls.forEach(l => l.style.minHeight = h + 'px'); });
}
let eqT; addEventListener('resize', () => { clearTimeout(eqT); eqT = setTimeout(eqKpi, 120); });
function render(still = true) {
  const r = R();
  const key = r.r + (r.id || '') + (r.as ? 'as' : '') + (ME.name || '') + (G() ? 'g' : '');
  if (key !== shellKey) { shellKey = key; shell(); if (!navFor(1).some(n => n.id === S.s)) S.s = ''; }
  if (S.load !== 'ok') { view.innerHTML = loadScreen(); return; }
  if (r.r === 'none') { view.innerHTML = gateScreen(); refreshNav(); return; }
  if (!S.s) { S.s = navFor(1).some(n => n.id === location.hash.slice(1)) ? location.hash.slice(1) : home(); }
  view.classList.toggle('still', still);
  view.innerHTML = VIEWS[S.s]();
  $$('svg[data-chart]', view).forEach(svg => {
    if (!still) { svg.classList.add('anim'); setTimeout(() => svg.classList.remove('anim'), 1600); }
    DRAW[svg.dataset.chart](svg); chartHover(svg); chartRO.observe(svg);
  });
  countUp(view);
  $$('.k5', view).forEach(g => { const a = $$(':scope > .kpi:not(.hero)', g); a.forEach(x => x.classList.remove('span')); if (a.length % 2) a[a.length - 1].classList.add('span'); });
  eqKpi();
  /* На телефоне таблицы становятся карточками: каждой ячейке — подпись из заголовка */
  $$('table.tbl', view).forEach(t => { const L = $$('thead th', t).map(h => h.textContent.trim()); if (!L.length) return; t.classList.add('mt'); $$('tbody tr', t).forEach(r => $$('td', r).forEach((d, i) => { if (L[i]) d.dataset.l = L[i]; })); });
  refreshNav();
  bindView();
  fillNames();
}
function bindView() {
  const oq = $('#oq', view);
  if (oq) oq.addEventListener('input', e => { S.oq = e.target.value; const c = e.target.selectionStart; render(); const n = $('#oq', view); if (n) { n.focus(); n.setSelectionRange(c, c); } });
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
  if (!navFor(1).some(n => n.id === s)) s = home();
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
  const m = MG1(), w = WH1(), a = ADM1(), card = (a, i, t, d) => `<button class="dm1" data-act="guest" data-arg="${a}"><span class="ico">${ic(i, 22)}</span><span><b>${t}</b><small>${d}</small></span>${ic('arrow', 16)}</button>`;
  return `<div class="center wide demo"><span class="dtag">Демо-версия</span><h2>Попробуйте систему изнутри</h2><button class="btn tvid" data-act="tour" data-arg="menu">${PLAY_I}Смотреть видеоинструкцию</button><p class="sub">Выберите, за кого войти. Можно создавать карточки клиентов, вносить закуп товара и расходы склада — всё работает по-настоящему. Ваши изменения видны только вам и сбросятся, когда вы закроете страницу.</p>
    <div class="dms">${card('owner', 'grid', 'Владелец', 'чистая прибыль по дням, продажи и клиенты, заказы, закуп, финансы')}${m ? card(m.id, 'inbox', m.role === 'team' ? 'Менеджеры · общий аккаунт' : 'Менеджер · ' + esc(fn(m)), m.role === 'team' ? 'карточка клиента: своё имя, товары, адрес, оплата, комиссия каждого' : 'карточка клиента: товары, адрес, оплата, своя комиссия') : ''}${a ? card(a.id, 'wallet', 'Администратор · ' + esc(fn(a)), 'закуп, остатки на складе, отгрузки по городам, расходы') : ''}${w ? card(w.id, 'box', 'Склад · ' + esc(fn(w)), 'доставка по Алматы, отправка в города с фото') : ''}</div>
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
function sbAlerts() { return 0; }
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
/* Остаток склада: продажа списывает наборы и подарок; при изменении карточки — только разница */
const outQ = o => { const r = {}; if (!o) return r; its(o).forEach(x => { if (x.it) r[x.it] = (r[x.it] || 0) + (x.q || 0); }); if (o.gid) r[o.gid] = (r[o.gid] || 0) + 1; return r; };
async function stockMove(was, now) {
  const a = outQ(was), b = outQ(now);
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const dq = (b[id] || 0) - (a[id] || 0); if (!dq || !D.products[id]) continue;
    await put('products/' + id, { st: (D.products[id].st || 0) - dq }, 'update');
  }
}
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
function notify(snap) {
  if (R().r !== 'owner') return;
  for (const ch of snap.docChanges()) {
    if (ch.type !== 'added' || ch.doc.metadata.hasPendingWrites) continue;
    const o = ch.doc.data(); if (!isSale(o) || sday(o) !== TODAY()) continue;
    toast(`${ic('bell', 16)}Новая продажа: ${esc(o.n)} · ${tg(o.sum || 0)} · ${esc(payN(o))}, ${esc(payS(o).toLowerCase())}`, 6000);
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
  window.claude.use('assets').then(a => { AS = a; }, () => {});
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
const myMgr = () => R().r === 'mgr' && !isTeam() ? R().id : (MGR()[0] || {}).id;
const nextNo = () => Math.max(2740, ...ORD().map(o => o.no || 0)) + 1;
const logE = (s, w = myName()) => ({ d: TODAY(), t: hm(), s, w });
const prOpts = () => [['', '— не знаю, уточню —'], ...SPR().map(p => [p.id, `${p.n} — ${tg(p.p)} · свободно ${free(p)} шт`])];

/* Карточка клиента: имя, телефон, откуда, товары, город, адрес, оплата */
function orderForm(o) {
  const items = o && its(o).length ? its(o).map(x => ({ ...x })) : [{ it: SPR()[0]?.id, q: 1 }];
  const city = o?.city || SET().cities[0]?.n || '', P0 = o ? pinfo(o) : { m: 'Kaspi', bank: '', term: 0, mode: 'full', pre: 0 }, pm0 = P0.m === 'Банк' && TOPB.includes(P0.bank) ? 'top' : P0.m, ch0 = pm0 === 'top' ? P0.bank : pm0;
  const row = (x, i, n) => `<div class="irow" data-i="${i}"><select name="it${i}" aria-label="Товар">${opts(SPR().map(p => [p.id, p.p ? `${p.n} — ${tg(p.p)}` : p.n]), x.it)}</select><input name="q${i}" type="number" min="1" step="1" value="${x.q}" aria-label="Количество" inputmode="numeric"><span class="iq">шт</span><button type="button" class="ib sm" data-rm="${i}" aria-label="Убрать товар"${n < 2 ? ' disabled' : ''}>${ic('x', 15)}</button></div>`;
  const segOf = (nm, list, cur, lab) => `<div class="seg" role="radiogroup" aria-label="${lab}">${list.map(([v, l]) => `<label class="chip${v === cur ? ' on' : ''}" data-${nm}="${v}"><input type="radio" name="${nm}" value="${v}"${v === cur ? ' checked' : ''}>${l}</label>`).join('')}</div>`;
  const seg = `<div class="fl full"><span>Как оплатил</span>${segOf('pay', [['Наличные', 'Наличные'], ['Kaspi', 'Kaspi'], ...TOPB.map(b => [b, TOPL[b] || b]), ...(pm0 === 'Банк' ? [['Банк', 'Другой банк']] : []), ['Рассрочка', 'Рассрочка']], ch0, 'Способ оплаты')}</div>
    <label class="fl full pbank"${pm0 === 'Банк' ? '' : ' style="display:none"'}>Какой банк<select name="bank">${opts(BANKS.filter(b => !TOPB.includes(b)), pm0 === 'Банк' && P0.bank ? P0.bank : BANKS.filter(b => !TOPB.includes(b))[0])}</select></label>
    <div class="fl full pinst"${pm0 === 'Рассрочка' ? '' : ' style="display:none"'}><span>Рассрочка: банк и срок</span><div class="prow"><select name="rbank" aria-label="Банк рассрочки">${opts(RBANKS, P0.m === 'Рассрочка' && P0.bank ? P0.bank : RBANKS[0])}</select><select name="term" aria-label="Срок рассрочки">${opts(TERMS.map(t => [String(t), t + ' мес']), String(P0.term || 12))}</select></div><small>Банк перечисляет магазину всю сумму, клиент платит банку частями</small></div>
    <div class="fl full pmode"${pm0 === 'Рассрочка' ? ' style="display:none"' : ''}><span>Сколько оплатил</span>${segOf('pmode', [['full', 'Оплачено 100%'], ['pre', 'Предоплата, остаток при получении'], ['cod', 'Всё при получении']], P0.mode, 'Сколько оплачено')}</div>`;
  const mm0 = o?.m && MGR().some(m => m.id === o.m) ? o.m : '';
  const mmw = isTeam() ? `<div class="fl full mmw"><span>Кто закрыл сделку — выберите своё имя</span><div class="seg who mms" role="radiogroup" aria-label="Кто закрыл сделку">${MGR().map(m => `<label class="chip${m.id === mm0 ? ' on' : ''}" data-mm="${m.id}"><input type="radio" name="mm" value="${m.id}"${m.id === mm0 ? ' checked' : ''}>${esc(fn(m))}</label>`).join('')}</div></div>` : '';
  form(o ? `${o.n} · изменить` : 'Новый клиент',
    'Заполните карточку после разговора с клиентом. Сумма считается по ценам — при скидке её можно поправить. Укажите, как оплатил клиент: остаток к доплате посчитается сам.', [
    ...(mmw ? [{ t: 'html', h: mmw }] : []),
    { k: 'n', l: 'Имя клиента', v: o?.n, req: 1, ph: 'Как представился' },
    { k: 'ph', l: 'Телефон', v: o?.ph || '+7 ', t: 'tel', req: 1 },
    { k: 'src', l: 'Откуда пришёл: какой TikTok эфир', t: 'select', o: o?.src && !srcOpts().includes(srcN(o.src)) ? [srcN(o.src), ...srcOpts()] : srcOpts(), v: srcN(o?.src) || srcNow(), w: 1, h2: 'Эфир подставляется по текущему времени — поменяйте, если клиент из другого' },
    { t: 'html', h: `<div class="fl full"><span>Что заказывает</span><div id="items">${items.map((x, i) => row(x, i, items.length)).join('')}</div><button type="button" class="mini" id="addit" style="justify-self:start">${ic('plus', 14)}Ещё товар</button></div>` },
    { k: 'gift', l: 'Подарок, который выбрал клиент', t: 'select', o: [['', '— выберите подарок —'], ...GIFTS().map(g => { const f = free(g) + (g.id === o?.gid ? 1 : 0); return [g.id, `${g.n} · ${f > 0 ? `на складе ${f}\u00a0шт` : 'нет на складе'}`]; }), ['none', NOG]], v: o ? (o.gid || (o.gift ? 'none' : '')) : '', req: 1, w: 1, h2: 'Подарок спишется со склада, его закупочная цена — в расходы' },
    { k: 'sum', l: 'Сумма заказа, ₸', t: 'number', v: o?.sum ?? '', h2: 'Считается по ценам, можно изменить при скидке', w: 1 },
    { k: 'city', l: 'Город', t: 'select', o: SET().cities.map(c => c.n), v: city },
    { t: 'html', h: `<div class="fl full dpw"${isLoc({ city }) ? ' style="display:none"' : ''}><span>Кто оплачивает доставку</span>${segOf('dp', DPAY, o?.dp === 'cl' ? 'cl' : 'we', 'Кто оплачивает доставку')}</div>
      <div class="fl full dloc"${isLoc({ city }) ? '' : ' style="display:none"'}><div class="hint">${ic('truck', 16)}<span>По ${CITY0} доставка бесплатная: заказ отвезут ребята со склада.</span></div></div>` },
    { k: 'dlc', l: 'Стоимость доставки, ₸', t: 'number', v: o && !isLoc(o) ? (o.dl ?? DLV(city)) : DLV(city), h2: 'Подставляется по городу, можно изменить' },
    { k: 'adr', l: 'Адрес', v: o?.adr, ph: 'Улица, дом, квартира', req: 1, w: 1 },
    { t: 'html', h: seg },
    { t: 'html', h: `<label class="fl full prepay" for="f-pre"${P0.mode === 'pre' && pm0 !== 'Рассрочка' ? '' : ' style="display:none"'}>Предоплата, ₸<input id="f-pre" name="pre" type="number" min="0" step="1" inputmode="decimal" value="${P0.mode === 'pre' ? P0.pre : ''}" placeholder="Сколько клиент оплатил сейчас"><small>Остаток клиент заплатит при получении — он посчитается ниже</small></label>` },
    { k: 'note', l: 'Комментарий', t: 'area', v: o?.note, ph: 'Например: позвонить за час до доставки', w: 1 },
    { t: 'calc' }
  ], async (d, frm) => {
    const rows = $$('.irow', frm).map(r => ({ it: $('select', r).value, q: Math.max(1, Math.round(+$('input', r).value || 1)) }));
    const merged = []; rows.forEach(x => { const y = merged.find(z => z.it === x.it); if (y) y.q += x.q; else merged.push({ ...x, b: prod(x.it).b }); });
    const mm = isTeam() ? (($('[name="mm"]:checked', frm) || {}).value || '') : '';
    if (isTeam() && !mm) { toast(`${ic('alert', 16)}Выберите своё имя — кто закрыл сделку`); $('.mmw', frm)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return false; }
    const ph = d.ph.trim(), s = Math.round(+d.sum || 0), tb = TOPB.includes(d.pay), pm = tb ? 'Банк' : d.pay || 'Kaspi';
    let mode = pm === 'Рассрочка' ? 'full' : (d.pmode || 'full');
    if (ph.replace(/\D/g, '').length < 10) { toast(`${ic('alert', 16)}Проверьте номер телефона`); return false; }
    if (!s) { toast(`${ic('alert', 16)}Укажите сумму заказа`); return false; }
    let pre = mode === 'full' ? s : mode === 'cod' ? 0 : Math.min(s, Math.max(0, Math.round(+d.pre || 0)));
    if (mode === 'pre' && !pre) { toast(`${ic('alert', 16)}Укажите предоплату`); return false; }
    if (mode === 'pre' && pre >= s) { mode = 'full'; pre = s; }
    const post = s - pre, bank = tb ? d.pay : pm === 'Банк' ? d.bank : pm === 'Рассрочка' ? d.rbank : null, term = pm === 'Рассрочка' ? +d.term : null;
    const gp = d.gift && d.gift !== 'none' ? prod(d.gift) : null;
    const base = { n: d.n.trim(), ph, src: d.src, items: merged, gift: gp ? gp.n : NOG, gid: gp ? gp.id : null, gb: gp ? (o && o.gid === gp.id && o.gb != null ? o.gb : gp.b || 0) : 0, sum: s, city: d.city, adr: d.adr.trim(), dp: isLoc({ city: d.city }) ? null : d.dp === 'cl' ? 'cl' : 'we', dl: isLoc({ city: d.city }) ? 0 : d.dlc === '' || d.dlc == null ? DLV(d.city) : Math.max(0, Math.round(+d.dlc || 0)), pay: pm, bank, term, pmode: mode, pm: null, pre, post, paid: !post || !!o?.pp, note: d.note.trim() || null };
    const pl = pm === 'Банк' ? `${bank}, карта` : pm === 'Рассрочка' ? `рассрочка ${bank}, ${term} мес` : pm;
    const what = `${merged.map(x => prod(x.it).n + ' × ' + x.q).join(', ')}${gp ? ' + подарок: ' + gp.n : ''} · ${tg(s)} · ${pl} · ${mode === 'full' ? 'оплачено 100%' : mode === 'pre' ? `предоплата ${tg(pre)}, остаток ${tg(post)}` : `при получении ${tg(post)}`} · доставка: ${base.dp === 'cl' ? 'платит клиент' : base.dp === 'we' ? 'за наш счёт ' + tg(base.dl) : 'по ' + CITY0 + ', бесплатно'}`;
    if (o) {
      if (!await put('orders/' + o._k, { ...base, ...(mm ? { m: mm } : {}), log: [...(o.log || []), logE(`Карточка изменена${mm ? ' · ' + fn(who(mm)) : ''}`, what)] }, 'update')) return false;
      if (isSale(o)) await stockMove(o, base);
      toast(`${ic('check', 16)}Карточка «${esc(base.n)}» сохранена`); return;
    }
    const no = nextNo(), m = mm || myMgr(), t = TODAY(), h = hm();
    const doc = { no, ...base, m, st: 5, day: t, t: h, cd: t, ct: h, sd: t, shT: h, log: [logE(`Карточка клиента создана${mm ? ' · ' + fn(who(mm)) : ''}`, `${d.src} · ${what}`)] };
    if (!await put('orders/' + uid('o'), doc)) return false;
    await stockMove(null, doc);
    toast(`${ic('check', 16)}${esc(base.n)}: продажа на ${tg(s)} записана${mm ? ' на ' + esc(fn(who(mm))) : ''}${post ? ` · доплата ${tg(post)} при получении` : ''}`);
    if (navFor().some(n => n.id === 'clients') && S.s !== 'clients') go('clients');
  }, frm => {
    const g = k => $(`[name="${k}"]`, frm), box = $('#items', frm);
    let touched = !!(o && o.sum);
    const read = () => $$('.irow', frm).map(r => ({ p: prod($('select', r).value), q: Math.max(1, +$('input', r).value || 1) }));
    const pm = () => ($('[name="pay"]:checked', frm) || {}).value || 'Kaspi';
    const md = () => pm() === 'Рассрочка' ? 'full' : (($('[name="pmode"]:checked', frm) || {}).value || 'full');
    const calc = () => {
      const a = read(), s = +g('sum').value || 0, m = md(), pre = m === 'full' ? s : m === 'cod' ? 0 : Math.min(s, +g('pre').value || 0);
      $('.prepay', frm).style.display = m === 'pre' ? '' : 'none';
      $('.pbank', frm).style.display = pm() === 'Банк' ? '' : 'none';
      $('.pinst', frm).style.display = pm() === 'Рассрочка' ? '' : 'none';
      $('.pmode', frm).style.display = pm() === 'Рассрочка' ? 'none' : '';
      $$('[data-pay]', frm).forEach(l => l.classList.toggle('on', l.dataset.pay === pm()));
      $$('[data-pmode]', frm).forEach(l => l.classList.toggle('on', l.dataset.pmode === m));
      const loc = isLoc({ city: g('city').value }), dp = ($('[name="dp"]:checked', frm) || {}).value || 'we', dw = g('dlc').closest('.fl');
      $('.dpw', frm).style.display = loc ? 'none' : ''; $('.dloc', frm).style.display = loc ? '' : 'none'; dw.style.display = loc ? 'none' : '';
      $$('[data-dp]', frm).forEach(l => l.classList.toggle('on', l.dataset.dp === dp));
      dw.firstChild.textContent = dp === 'cl' ? 'Примерная стоимость доставки, ₸' : 'Стоимость доставки, ₸';
      $('small', dw).textContent = dp === 'cl' ? 'Клиент платит службе сам при получении — в наши расходы не идёт' : 'Платим мы — пойдёт в расходы. Подставляется по городу';
      $('#calc').innerHTML = `<div>Товаров<b>${sum(a.map(x => x.q))}\u00a0шт</b></div><div>Сумма<b>${tg(s)}</b></div>
        <div class="pos">Оплачено сейчас<b>${tg(pre)}</b></div><div class="${s - pre ? 'warn' : 'pos'}">Остаток при получении<b>${tg(s - pre)}</b></div>`;
    };
    const price = () => { if (!touched) g('sum').value = sum(read().map(x => x.p.p * x.q)); calc(); };
    const wire = () => { $$('.irow', frm).forEach(r => { $('select', r).onchange = price; $('input', r).oninput = price; }); $$('[data-rm]', frm).forEach(b => b.onclick = () => { if ($$('.irow', frm).length > 1) { b.closest('.irow').outerHTML = ''; $$('[data-rm]', frm).forEach(x => x.disabled = $$('.irow', frm).length < 2); price(); } }); };
    $('#addit', frm).onclick = () => { const i = Date.now() % 1e6, used = read().map(x => x.p.id), nx = SPR().find(p => !used.includes(p.id)) || SPR()[0]; box.insertAdjacentHTML('beforeend', row({ it: nx?.id, q: 1 }, i, 2)); $$('[data-rm]', frm).forEach(x => x.disabled = false); wire(); price(); };
    g('sum').addEventListener('input', () => { touched = true; calc(); });
    g('pre').addEventListener('input', calc);
    frm.addEventListener('change', e => { if (e.target.name === 'city') { g('dlc').value = DLV(e.target.value); calc(); } if (e.target.name === 'dp') calc(); if (['pay', 'pmode', 'bank', 'rbank', 'term'].includes(e.target.name)) { calc(); if (e.target.name === 'pmode' && md() === 'pre') setTimeout(() => g('pre').focus(), 30); } });
    wire(); if (!o || !o.sum) price(); else calc();
    if (!o) $('#sbm span').textContent = 'Готово';
  });
}
/* Склад: закуп товара — что, сколько, на какую сумму */
/* Склад: закуп товара — что, сколько, на какую сумму */
function incForm(k) {
  const P = PR(); if (!P.length) return toast('Сначала владелец добавляет товары в настройках');
  const p0 = prod(k || P[0].id), sups = SET().sups.length ? SET().sups : ['—'];
  form('Закуп товара', 'Что купили у поставщика, сколько штук и на какую сумму, и фото накладной. Цена за штуку посчитается сама. Запись сразу увидит владелец.', [
    { k: 'it', l: 'Товар', t: 'select', o: P.map(p => [p.id, p.n]), v: p0.id, w: 1 },
    { k: 'nt', l: 'Состав набора, комментарий', t: 'area', ph: 'Что входит в набор в этот раз: например, 3 кастрюли 2/3/4 л, сковорода 26 см, 2 крышки', w: 1, h2: 'Состав наборов меняется — распишите подробно, что именно привезли' },
    { k: 'q', l: 'Количество, шт', t: 'number', v: 10, req: 1, min: 1 },
    { k: 'v', l: 'Сумма закупа, ₸', t: 'number', v: 10 * (p0.b || 0), req: 1, min: 1, h2: 'Сколько заплатили за всё' },
    { k: 'sup', l: 'Поставщик', t: 'select', o: sups, w: 1 },
    { t: 'html', h: whoSeg('Кто закупил') },
    { t: 'html', h: `<div class="fl full"><span>Фото накладной</span><label class="invup" tabindex="0"><input type="file" accept="image/*" capture="environment" id="invf" aria-label="Фото накладной"><span class="iu-e">${ic('camera', 22)}<b>Сфотографировать накладную</b><small>или выбрать фото из галереи</small></span><img class="iu-p" alt="Фото накладной" hidden><span class="iu-x" hidden>Переснять</span></label><small>Обязательно: фото хранится в системе, владелец видит его рядом с закупом</small></div>` },
    { t: 'calc' }
  ], async (d, frm) => {
    const p = prod(d.it), q = Math.max(1, Math.round(+d.q || 1)), v = Math.round(+d.v || 0);
    if (!v) { toast(`${ic('alert', 16)}Укажите сумму закупа`); return false; }
    const nt = String(d.nt || '').trim();
    if (!p.gift && !nt) { toast(`${ic('alert', 16)}Распишите состав набора в комментарии`); $('[name="nt"]', frm).focus(); return false; }
    if (!frm._inv) { toast(`${ic('camera', 16)}Сфотографируйте накладную`); $('.invup', frm).classList.add('need'); return false; }
    const inv = await saveInv(frm._inv); if (!inv) return false;
    const b = Math.round(v / q), by = d.who || lastWho() || R().id || null; if (by) keepWho(by);
    if (!await put('purchases/' + uid('pu'), { d: TODAY(), t: hm(), it: p.id, q, b, v, who: by, sup: d.sup, inv, ...(nt ? { nt } : {}) })) return false;
    await put('products/' + p.id, { st: (D.products[p.id]?.st || 0) + q, b }, 'update');
    toast(`${ic('check', 16)}Закуп записан: «${esc(p.n)}» × ${q} на ${tg(v)}`);
  }, frm => {
    const g = n => $(`[name="${n}"]`, frm); let touched = false;
    const calc = () => { const q = +g('q').value || 0, v = +g('v').value || 0; $('#calc').innerHTML = `<div>Товара<b>${num(q)} шт</b></div><div>Сумма<b>${tg(v)}</b></div><div class="pos">Цена за штуку<b>${q ? tg(v / q) : '—'}</b></div>`; };
    const auto = () => { if (!touched) g('v').value = (+g('q').value || 0) * (prod(g('it').value).b || 0); calc(); };
    g('it').addEventListener('change', auto); g('q').addEventListener('input', auto);
    g('v').addEventListener('input', () => { touched = true; calc(); });
    const fi = $('#invf', frm), box = $('.invup', frm);
    fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; if (!f) return; frm._inv = f; const im = $('.iu-p', frm); im.src = URL.createObjectURL(f); im.hidden = false; $('.iu-x', frm).hidden = false; $('.iu-e', frm).hidden = true; box.classList.remove('need'); box.classList.add('has'); });
    box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } });
    calc();
  });
}
/* Куда отгрузили: по городам за период */
function cityCard(done, sent, P) {
  const m = {}; [...done, ...sent].forEach(o => { const c = o.city || '—', x = m[c] || (m[c] = { n: 0, q: 0, v: 0, c: 0 }); x.n++; x.q += qty(o); x.v += o.sum || 0; x.c += dlCost(o); });
  const r = Object.entries(m).sort((a, b) => b[1].n - a[1].n), tq = sum(r.map(([, x]) => x.q));
  return `<div class="card"><div class="ch"><div><h3>Куда отгрузили</h3><div class="sub">${P.ll} · ${r.length} ${plw(r.length, 'город', 'города', 'городов')} · ${num(tq)} шт товара</div></div></div>
    ${r.map(([c, x]) => `<div class="li"><div class="ico ${isLoc({ city: c }) ? 'good' : 'info'}">${ic(isLoc({ city: c }) ? 'pin' : 'truck', 18)}</div><div class="tx"><b>${esc(c)}</b><span>${x.n} ${plw(x.n, 'заказ', 'заказа', 'заказов')} · ${num(x.q)} шт · ${isLoc({ city: c }) ? 'доставка бесплатно' : x.c ? 'доставка ' + tg(x.c) : 'доставку платят клиенты'}</span></div><div class="am">${tg(x.v)}</div></div>`).join('') || empty('За период ничего не отгрузили', 'Отметки «Доставлено» и «Отправлено» появятся здесь', 'truck')}</div>`;
}
/* Остатки на складе: сколько есть, сколько отгрузили и закупили за период */
function restCard(T, P) {
  const row = p => { const st = p.st || 0, out = T.it[p.id] || 0, inq = T.inq[p.id] || 0, low = st <= 3;
    return `<div class="li cl rst" data-act="prod" data-arg="${p.id}">${p.gift ? `<div class="ico info">${ic('gift', 18)}</div>` : pi(p)}<div class="tx"><b>${esc(p.n)}</b><span>отгружено ${num(out)} · закуплено ${num(inq)}${p.b ? ` · закуп ${tg(p.b)}` : ''}</span></div><div class="am ${st <= 0 ? 'bad-t' : low ? 'warn-t' : ''}">${num(st)}<small>шт</small></div></div>`; };
  const sp = SPR(), gf = GIFTS(), sq = sum(sp.map(p => Math.max(0, p.st || 0))), gq = sum(gf.map(p => Math.max(0, p.st || 0))), low = [...sp, ...gf].filter(p => (p.st || 0) <= 3).length;
  return `<div class="card" style="margin-top:14px"><div class="ch"><div><h3>Остатки на складе</h3><div class="sub">сейчас: наборов ${num(sq)} шт · подарков ${num(gq)} шт${low ? ` · заканчивается: ${low}` : ''} · отгружено и закуплено — ${P.ll}</div></div></div>
    <div class="grid g11 rgrid"><div><div class="grp-t">Наборы</div>${sp.map(row).join('') || empty('Наборов пока нет', 'Владелец добавляет их в настройках', 'box')}</div>
    <div><div class="grp-t">Подарки</div>${gf.map(row).join('') || empty('Подарков пока нет', 'Владелец добавляет их в настройках', 'gift')}</div></div></div>`;
}
/* Фото: сжимаем до разумного размера и сохраняем. В демо и в инструкции — только в браузере */
async function shrink(file, max) {
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); });
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
async function saveInv(file, nm = 'nakladnaya', lab = 'накладной') {
  let c; try { c = await shrink(file, G() || TV.on || !AS ? 1100 : 1800); } catch { toast(`${ic('alert', 16)}Не получилось открыть фото — сфотографируйте ещё раз`); return null; }
  if (G() || TV.on || !AS) return { url: c.toDataURL('image/jpeg', 0.72) };
  toast(`${ic('camera', 16)}Загружаем фото ${lab}…`, 20000);
  try {
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
    const a = await AS.upload(new File([blob], `${nm}-${TODAY()}.jpg`, { type: 'image/jpeg' }));
    return { id: a.id, url: a.url };
  } catch (e) { toast(`${ic('alert', 16)}${e && e.message ? esc(e.message) : 'Фото не загрузилось — проверьте интернет и попробуйте ещё раз'}`); return null; }
}
const invUrl = x => x && x.inv ? (x.inv.url || (x.inv.id ? '/_blob/' + x.inv.id : '')) : '';
/* Накладная целиком. Для демо-записей рисуем пример накладной */
function invModal(k) {
  const x = D.purchases[k]; if (!x) return;
  const p = prod(x.it), u = invUrl(x), v = pv(x);
  const demo = x.inv && x.inv.demo && !u;
  const pic = u ? `<a href="${esc(u)}" target="_blank" rel="noopener" class="invbig"><img src="${esc(u)}" alt="Фото накладной"></a>`
    : demo ? `<div class="invdemo"><div class="ih"><b>НАКЛАДНАЯ № ${esc(String(k).replace(/\D/g, '').slice(-4) || '0001')}</b><span>${dL(x.d)}</span></div><div class="ir"><span>Поставщик</span><b>${esc(x.sup || '—')}</b></div><div class="ir"><span>Получатель</span><b>Склад · ${esc(fn(who(x.who)))}</b></div><table><tr><th>Товар</th><th>Кол-во</th><th>Цена</th><th>Сумма</th></tr><tr><td>${esc(p.n)}</td><td>${x.q}</td><td>${num(v / (x.q || 1))}</td><td>${num(v)}</td></tr></table><div class="it2">Итого: <b>${tg(v)}</b></div><div class="sg"><span>Отпустил ______</span><span>Принял ______</span></div><small>Пример накладной в демо-данных</small></div>`
    : `<div class="hint">${ic('alert', 16)}<span>К этому закупу фото накладной не прикрепили.</span></div>`;
  sheet('Накладная', `${esc(p.n)} × ${x.q} · ${tg(v)}`, `${pic}${x.nt ? `<div class="hint">${ic('note', 16)}<span><b>Состав набора:</b> ${esc(x.nt)}</span></div>` : ''}<div class="facts" style="margin-top:14px"><div>Дата<b>${dS(x.d)}, ${x.t || ''}</b></div><div>Поставщик<b>${esc(x.sup || '—')}</b></div><div>Цена за штуку<b>${tg(v / (x.q || 1))}</b></div><div>Записал<b>${esc(fn(who(x.who)))}</b></div></div>${u ? `<a class="btn ghost" style="margin-top:14px;justify-content:center" href="${esc(u)}" target="_blank" rel="noopener">${ic('eye', 16)}Открыть фото целиком</a>` : ''}`);
}
/* Склад: мелкие расходы — скотч, коробки, инструменты */
const WPICK = ['Скотч', 'Коробки', 'Стрейч-плёнка', 'Пакеты', 'Инструменты', 'Маркеры'];
function wexpForm() {
  form('Мелкий расход', 'Скотч, коробки, плёнка, инструменты — всё, что купили для склада. Расход попадёт в финансы владельца.', [
    { t: 'html', h: `<div class="fl full"><span>Быстрый выбор</span><div class="chips wpick">${WPICK.map(x => `<button type="button" class="chip" data-pick="${x}">${x}</button>`).join('')}</div></div>` },
    { k: 'n', l: 'Что купили', req: 1, ph: 'Например: скотч 10 рулонов', w: 1 },
    { k: 'v', l: 'Сумма, ₸', t: 'number', v: '', req: 1, min: 1, w: 1 },
    { t: 'html', h: whoSeg('Кто купил') }
  ], async d => {
    const v = Math.round(+d.v || 0); if (!v) { toast(`${ic('alert', 16)}Укажите сумму`); return false; }
    const by = d.who || lastWho() || R().id || null; if (by) keepWho(by);
    if (!await put('expenses/' + uid('e'), { d: TODAY(), t: hm(), c: WEXP, n: d.n.trim(), v, by })) return false;
    toast(`${ic('check', 16)}Расход записан: ${esc(d.n.trim())} — ${tg(v)}`);
  }, frm => {
    $$('[data-pick]', frm).forEach(b => b.onclick = () => { $$('[data-pick]', frm).forEach(x => x.classList.toggle('on', x === b)); const n = $('[name="n"]', frm); n.value = b.dataset.pick; n.dispatchEvent(new Event('input', { bubbles: true })); $('[name="v"]', frm).focus(); });
  });
}
/* Администратор: новый расход по статье */
function aexpForm(c0) {
  const c = ADMN.includes(c0) ? c0 : ADMN[0], pay = x => x === 'Зарплата' || x === 'Аванс';
  form('Новый расход', 'Выберите статью, сумму и дату. Расход сразу увидит владелец. Зарплата, аванс и аренда сохраняются как выплаты — оклады уже распределены по дням в прибыли, а бонус идёт в прибыль дня.', [
    { t: 'html', h: `<div class="fl full"><span>Статья</span><div class="seg acs" role="radiogroup" aria-label="Статья">${ADMN.map(x => `<label class="chip${x === c ? ' on' : ''}" data-ac="${esc(x)}"><input type="radio" name="c" value="${esc(x)}"${x === c ? ' checked' : ''}>${esc(ACL(x))}</label>`).join('')}</div></div>` },
    { k: 'v', l: 'Сумма, ₸', t: 'number', v: '', req: 1, min: 1 },
    { k: 'bn', l: 'Из них бонус, ₸', t: 'number', v: '', min: 0, ph: '0' },
    { k: 'd', l: 'Дата', t: 'date', v: TODAY() },
    { k: 'to', l: 'Кому', t: 'select', o: [['', '— выберите сотрудника —'], ['all', 'Всей команде'], ...STAFF().map(s => [s.id, `${s.n} · ${(ROLES[s.role] || '').toLowerCase()}`])], w: 1 },
    { k: 'n', l: 'Комментарий', ph: 'Например: таргет на вечерний эфир', w: 1 }
  ], async d => {
    const v = Math.round(+d.v || 0); if (!v) { toast(`${ic('alert', 16)}Укажите сумму`); return false; }
    const cc = ADMN.includes(d.c) ? d.c : c, to = pay(cc) ? d.to : '';
    if (pay(cc) && !to) { toast(`${ic('alert', 16)}Выберите, кому выплатили`); return false; }
    const bn = cc === 'Зарплата' ? Math.round(+d.bn || 0) : 0; if (bn > v) { toast(`${ic('alert', 16)}Бонус больше всей суммы`); return false; }
    const e = { d: d.d || TODAY(), t: hm(), c: cc, n: String(d.n || '').trim() || (to && to !== 'all' ? `${cc}: ${who(to).n}` : cc), v, by: R().id || null };
    if (to) e.to = to; if (bn) e.bn = bn;
    if (!await put('expenses/' + uid('e'), e)) return false;
    toast(`${ic('check', 16)}${esc(ACL(cc))}: ${tg(v)}${bn ? ` (бонус ${tg(bn)})` : ''} записано`);
  }, frm => {
    const sync = () => { const cc = ($('[name="c"]:checked', frm) || {}).value || c; $$('[data-ac]', frm).forEach(l => l.classList.toggle('on', l.dataset.ac === cc)); $('[name="to"]', frm).closest('.fl').style.display = pay(cc) ? '' : 'none'; $('[name="bn"]', frm).closest('.fl').style.display = cc === 'Зарплата' ? '' : 'none'; };
    frm.addEventListener('change', e => { if (e.target.name === 'c') { sync(); $('[name="v"]', frm).focus(); } }); sync();
  });
}
/* Отвезли заказ: кто доставил и взяли ли доплату */
function dlvForm(k) {
  const o = ORD().find(x => x._k === k); if (!o) return;
  const ow = owe(o);
  form('Доставлено', `№${o.no} · ${esc(o.n)} · ${esc(o.adr || o.city || '')}`, [
    { t: 'html', h: whoSeg('Кто доставил') },
    ...(ow ? [{ k: 'got', l: 'Оплата при получении', t: 'check', cl: `Взял(а) с клиента ${tg(ow)}`, v: 1, w: 1 }] : []),
    { k: 'nt', l: 'Комментарий', ph: 'Например: передал(а) мужу, клиент попросил позвонить', w: 1 }
  ], async d => {
    const w = d.who || lastWho(); if (!w) { toast(`${ic('alert', 16)}Выберите, кто доставил`); return false; } keepWho(w);
    const got = !!(ow && d.got), nm = fn(who(w)), nt = String(d.nt || '').trim();
    const log = [...(o.log || []), logE('Доставлен', `${nm} · ${o.adr || o.city || ''}`)];
    if (got) log.push(logE('Доплата получена', `${tg(ow)} · взял(а) ${nm}`));
    const up = { st: 6, dv: { w, d: TODAY(), t: hm(), v: got ? ow : 0, ...(nt ? { n: nt } : {}) }, log };
    if (got) Object.assign(up, { pp: true, paid: true, ppd: TODAY() });
    if (!await put('orders/' + k, up, 'update')) return false;
    toast(`${ic('check', 16)}№${o.no} доставлен · ${esc(nm)}${got ? ` · доплата ${tg(ow)}` : ''}`);
  });
}
/* Отправили в другой город: кто, какой службой, трек-номер */
function shipForm(k) {
  const o = ORD().find(x => x._k === k); if (!o) return;
  let svc0 = 'Казпочта'; try { svc0 = localStorage.getItem('svc') || svc0; } catch { /* */ }
  const we = dpay(o) === 'we', ow = owe(o);
  form('Отправлено', `№${o.no} · ${esc(o.n)} · ${esc(o.city || '')}`, [
    { t: 'html', h: `<div class="fl full"><div class="hint ${we ? '' : 'warn'}">${ic(we ? 'wallet' : 'alert', 16)}<span>${we ? `Доставку оплачиваем <b>мы</b>. Запишите, сколько заплатили службе.` : `Доставку оплачивает <b>клиент</b> при получении — отправляйте с оплатой получателем.`}${ow ? ` Наложенный платёж: <b>${tg(ow)}</b>.` : ''}</span></div></div>` },
    { t: 'html', h: whoSeg('Кто отправил') },
    { k: 'svc', l: 'Чем отправили', t: 'select', o: SHV, v: SHV.includes(svc0) ? svc0 : SHV[0] },
    { k: 'trk', l: 'Трек-номер', ph: 'Если есть — клиенту будет проще найти посылку' },
    ...(we ? [{ k: 'c', l: 'Сколько заплатили за отправку, ₸', t: 'number', v: o.dl || DLV(o.city) || '', req: 1, min: 0, w: 1, h2: 'Пойдёт в расходы на доставку' }] : []),
    { t: 'html', h: `<div class="fl full"><span>Фото-отчёт</span>${photoBox('shf', 'Сфотографировать отправку', 'квитанцию службы или коробки, которые погрузили')}<small>Обязательно: владелец видит фото в карточке заказа.</small></div>` },
    { k: 'nt', l: 'Комментарий', ph: 'Например: отправили двумя коробками', w: 1 }
  ], async (d, frm) => {
    const w = d.who || lastWho(); if (!w) { toast(`${ic('alert', 16)}Выберите, кто отправил`); return false; }
    if (!frm._inv) { toast(`${ic('camera', 16)}Сфотографируйте отправку: квитанцию или коробки`); $('.invup', frm).classList.add('need'); return false; }
    const ph = await saveInv(frm._inv, 'otpravka', 'отправки'); if (!ph) return false;
    keepWho(w); try { localStorage.setItem('svc', d.svc); } catch { /* */ }
    const nm = fn(who(w)), trk = String(d.trk || '').trim(), nt = String(d.nt || '').trim(), c = we ? Math.max(0, Math.round(+d.c || 0)) : 0;
    const sh = { w, d: TODAY(), t: hm(), svc: d.svc, ph, ...(we ? { c } : {}), ...(trk ? { trk } : {}), ...(nt ? { n: nt } : {}) };
    const log = [...(o.log || []), logE('Отправлен', `${nm} · ${d.svc}${trk ? ' · трек ' + trk : ''} · ${we ? 'доставка за наш счёт ' + tg(c) : 'доставку оплатит клиент'} · фото-отчёт`)];
    if (!await put('orders/' + k, { st: 5, sh, log, ...(we ? { dl: c } : {}) }, 'update')) return false;
    toast(`${ic('check', 16)}№${o.no} отправлен в ${esc(o.city || 'город')} · ${esc(nm)}`);
  }, frm => wirePhoto(frm, 'shf'));
}
/* Фото-отчёт об отправке. Для демо-записей рисуем пример квитанции */
function shPhoto(k) {
  const o = ORD().find(x => x._k === k); if (!o || !o.sh) return;
  const x = o.sh, u = shUrl(o), cl = dpay(o) === 'cl';
  const pic = u ? `<a href="${esc(u)}" target="_blank" rel="noopener" class="invbig"><img src="${esc(u)}" alt="Фото отправки"></a>`
    : x.ph ? `<div class="invdemo"><div class="ih"><b>${esc(x.svc || 'Служба доставки')} · КВИТАНЦИЯ</b><span>${dL(x.d)}, ${x.t || ''}</span></div><div class="ir"><span>Отправитель</span><b>Склад · ${esc(fn(who(x.w)))}</b></div><div class="ir"><span>Получатель</span><b>${esc(o.n)}, ${esc(o.city || '')}</b></div><div class="ir"><span>Мест</span><b>${Math.max(1, Math.ceil(qty(o) / 2))}</b></div>${x.trk ? `<div class="ir"><span>Трек-номер</span><b>${esc(x.trk)}</b></div>` : ''}<div class="ir"><span>Оплата доставки</span><b>${cl ? 'получателем' : 'отправителем · ' + tg(x.c ?? o.dl ?? 0)}</b></div>${owe(o) ? `<div class="ir"><span>Наложенный платёж</span><b>${tg(owe(o))}</b></div>` : ''}<small>Пример квитанции в демо-данных — здесь будет фото, которое сделал склад</small></div>`
    : `<div class="hint">${ic('alert', 16)}<span>К этой отправке фото не прикрепили.</span></div>`;
  sheet('Фото отправки', `№${o.no} · ${esc(o.n)} · ${esc(o.city || '')}`, `${pic}<div class="facts" style="margin-top:14px"><div>Отправил(а)<b>${esc(fn(who(x.w)))}</b></div><div>Когда<b>${dS(x.d)}, ${x.t || ''}</b></div><div>Служба<b>${esc(x.svc || '—')}</b></div><div>Трек-номер<b>${esc(x.trk || '—')}</b></div><div>Доставку оплачивает<b>${esc(dpLine(o))}</b></div>${x.n ? `<div>Комментарий<b>${esc(x.n)}</b></div>` : ''}</div>${u ? `<a class="btn ghost" style="margin-top:14px;justify-content:center;width:100%" href="${esc(u)}" target="_blank" rel="noopener">${ic('eye', 16)}Открыть фото целиком</a>` : ''}<button class="btn ghost" style="margin-top:10px;justify-content:center;width:100%" data-act="ord" data-arg="${o._k}">${ic('note', 16)}Карточка заказа</button>`);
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

/* Карточка клиента целиком */
function orderModal(k, re) {
  const o = ORD().find(x => x._k === k); if (!o) return closeM();
  const r = R().r, own = isO(), P = pinfo(o), ow = owe(o), sale = isSale(o);
  const net = own && sale ? o.sum - sum(its(o).map(x => (x.b ?? prod(x.it).b) * x.q)) - giftC(o) - dlCost(o) - o.sum * (cmr(o.m) + SET().ck / 100) - SET().pack : null;
  const tel = `<a href="tel:${esc(String(o.ph || '').replace(/[^\d+]/g, ''))}">${esc(o.ph)}</a>`;
  const items = its(o).length ? `<div class="pkl big">${its(o).map(x => { const p = prod(x.it); return `<div class="it">${pi(p, 's')}<div class="nm"><b>${esc(p.n)}</b><span>${tg(p.p)} × ${x.q}</span></div><b class="qn">${tg(p.p * x.q)}</b></div>`; }).join('')}<div class="it tot"><div class="nm"><b>Итого к оплате</b><span>${qty(o)} шт</span></div><b class="qn">${tg(o.sum || 0)}</b></div></div>` : '';
  const payF = `<div>Способ оплаты<b>${esc(payL(o))}</b></div><div>Оплата<b class="${ow ? 'warn-t' : 'good-t'}">${P.m === 'Рассрочка' ? 'Банк перечислил 100%' : P.mode === 'full' ? 'Оплачено 100%' : P.mode === 'pre' ? 'Предоплата' : 'При получении'}</b></div>`
    + (P.mode !== 'full' ? `<div>Оплачено сейчас<b>${tg(P.pre)}</b></div><div>При получении<b class="${ow ? 'warn-t' : 'good-t'}">${tg(P.rest)}${ow ? ' · ждём' : ' · получено'}</b></div>` : '');
  const facts = `<div>Телефон<b>${tel}</b></div><div>Город<b>${esc(o.city || '—')}</b></div><div>Адрес<b>${esc(o.adr || '—')}</b></div><div>Подарок<b>${esc(o.gift || '—')}</b></div><div>Доставку оплачивает<b>${esc(dpLine(o))}</b></div>${sale ? `<div>${isLoc(o) ? 'Доставка' : 'Отправка'}<b class="${wayDone(o) ? 'good-t' : 'warn-t'}">${esc(wayLine(o))}</b></div>` : ''}${payF}<div>Откуда пришёл<b>${esc(srcN(o.src) || '—')}</b></div><div>Менеджер<b>${esc(fn(who(o.m)))}${own ? ' · ' + tg((o.sum || 0) * cmr(o.m)) : ''}</b></div><div>Дата<b>${dS(sday(o))}, ${o.shT || o.t || ''}</b></div>${net !== null ? `<div>Прибыль с заказа<b class="${net >= 0 ? 'good-t' : 'bad-t'}">${tg(net)}</b></div>` : ''}`;
  const btns = [];
  if (r === 'mgr' && sale) btns.push(`<button class="btn ghost" data-act="edit" data-arg="${o._k}">${ic('edit', 16)}Изменить</button>`);
  if (r === 'mgr' && ow) btns.push(`<button class="btn" data-act="pp" data-arg="${o._k}">${ic('check', 16)}Доплата получена</button>`);
  if ((r === 'wh' || r === 'adm') && needDlv(o)) btns.push(`<button class="btn" data-act="dlvd" data-arg="${o._k}">${ic('check', 16)}Доставлено</button>`);
  if (o.sh && o.sh.ph) btns.push(`<button class="btn ghost" data-act="shph" data-arg="${o._k}">${ic('camera', 16)}Фото отправки</button>`);
  if ((r === 'wh' || r === 'adm') && needShip(o)) btns.push(`<button class="btn" data-act="shipd" data-arg="${o._k}">${ic('truck', 16)}Отправлено</button>`);
  SH = () => orderModal(k, true);
  sheet(o.n, `<span class="msub">Заказ №${o.no}${payB(o)}</span>`,
    `${items}<div class="facts">${facts}</div>${o.note ? `<div class="hint">${ic('note', 16)}<span>${esc(o.note)}</span></div>` : ''}
    ${(o.log || []).length ? `<ol class="tl">${o.log.map(l => `<li><time>${l.d === TODAY() ? l.t : dS(l.d)}</time><i></i><div>${esc(l.s)}<br><span>${esc(l.w)}</span></div></li>`).join('')}</ol>` : ''}
    ${btns.length ? `<div class="fa">${btns.join('')}</div>` : ''}`, re);
}
function prodModal(k, re) {
  const p = prod(k), t = TODAY(), T7 = tot(addD(t, -6), t), T30 = tot(addD(t, -29), t);
  const pus = ent('purchases').filter(x => x.it === p.id).sort((a, b) => (b.d + (b.t || '')) > (a.d + (a.t || '')) ? 1 : -1).slice(0, 6);
  SH = () => prodModal(k, true);
  sheet(p.n, `${esc(p.art || '')}${p.pcs ? ` · ${p.pcs} ${plw(p.pcs, 'предмет', 'предмета', 'предметов')} в наборе` : ''}`,
    `<div class="facts"><div>Цена продажи<b>${tg(p.p)}</b></div>${isO() ? `<div>Закуп<b>${tg(p.b)}</b></div><div>Маржа с набора<b>${tg(p.p - p.b)}</b></div>` : ''}<div>Продано за 7 дней<b>${num(T7.it[p.id] || 0)} шт</b></div><div>Продано за 30 дней<b>${num(T30.it[p.id] || 0)} шт</b></div><div>Закуплено за 30 дней<b>${num(T30.inq[p.id] || 0)} шт</b></div></div>
    <h4 style="margin:18px 0 4px">Последние закупы и состав</h4>${pus.map(x => `<div class="li${x.inv ? ' cl' : ''}"${x.inv ? ` data-act="inv" data-arg="${x._k}"` : ''}><div class="ico info">${ic(x.inv ? 'note' : 'cart', 18)}</div><div class="tx"><b>${x.q}\u00a0шт на ${tg(pv(x))}</b><span>${dS(x.d)} ${x.t || ''}${x.sup && x.sup !== '—' ? ' · ' + esc(x.sup) : ''}${x.who ? ' · ' + esc(fn(who(x.who))) : ''}</span>${x.nt ? `<span class="pnt">${esc(x.nt)}</span>` : ''}</div><div class="am">${tg(Math.round(pv(x) / (x.q || 1)))}<small>за шт</small></div></div>`).join('') || '<p class="sub">Закупов пока не было</p>'}`, re);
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
function giftForm(id) {
  const g = id ? prod(id) : null;
  form(g ? g.n : 'Новый подарок', 'Подарок клиент выбирает к заказу. Склад закупает его как обычный товар — в «Закупе товара».', [
    { k: 'n', l: 'Название подарка', v: g?.n, req: 1, w: 1, ph: 'Например: разделочная доска' },
    { k: 'b', l: 'Последняя цена закупа, ₸', t: 'number', v: g?.b ?? '', h2: 'Меняется сама при каждом закупе — склад указывает цену поставщика' },
    ...(g ? [] : [{ k: 'st', l: 'Сколько сейчас на складе, шт', t: 'number', v: 0 }])
  ], async d => {
    const x = { n: d.n.trim(), b: Math.round(+d.b || 0), p: 0, gift: true, i: 'gift', art: 'ПД' };
    if (g) return put('products/' + g.id, x, 'update');
    return put('products/' + uid('p'), { ...x, st: Math.round(+d.st || 0), ord: 900 + GIFTS().length });
  }, null, g ? `<button type="button" class="btn danger" data-act="prodoff" data-arg="${g.id}">${ic('trash', 16)}Убрать подарок</button>` : '');
}
function prodForm(id) {
  const p = id ? prod(id) : null;
  form(p ? p.n : 'Новый набор', 'Цены можно менять в любой момент: уже отправленные заказы сохраняют свою себестоимость.', [
    { k: 'n', l: 'Название', v: p?.n, req: 1, w: 1 },
    { k: 'art', l: 'Артикул', v: p?.art || 'НБ-' + (101 + PR().length) },
    { k: 'pcs', l: 'Предметов в наборе', t: 'number', v: p?.pcs ?? '' },
    { k: 'p', l: 'Цена продажи, ₸', t: 'number', v: p?.p ?? '', req: 1 },
    { k: 'b', l: 'Последняя цена закупа, ₸', t: 'number', v: p?.b ?? '', h2: 'Меняется сама при каждом закупе — склад указывает цену поставщика' },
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
    ? `<div class="mh">Смотреть систему глазами сотрудника</div><button data-act="as" data-arg="" class="${!r.as ? 'on' : ''}">${ic('user', 16)}Владелец — все разделы</button>${STAFF().filter(s => ['team', 'am', 'mgr', 'wh', 'adm'].includes(s.role)).map(s => `<button data-act="as" data-arg="${s.id}" class="${S.as === s.id ? 'on' : ''}"><span class="avs">${ini(s)}</span>${esc(s.n)} · ${ROLES[s.role].toLowerCase()}</button>`).join('')}<div class="mh">Так вы проверите, что увидит каждый, не выходя из своего аккаунта.</div>`
    : `<div class="mh">${esc(ME.name || '')}</div><div class="mh">Вы работаете как ${esc(who(r.id).n)}. Сменить профиль может владелец в настройках.</div>`;
  m.style.top = b.bottom + 8 + 'px'; m.style.right = Math.max(8, innerWidth - b.right) + 'px';
  m.hidden = false;
}

/* ===== Действия ===== */
let toastT;
function toast(h, ms = 3600) { const t = $('#toast'); t.innerHTML = h; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
/* Владелец только наблюдает: карточки клиентов ведут менеджеры, закуп — склад */
const OPS = new Set(['new', 'edit', 'pp', 'inc', 'wexp', 'delpu']);
const ACT = {
  new: () => { closeM(); orderForm(); }, exp: a => { closeM(); expForm(a); }, close: closeM,
  inc: k => { closeM(); incForm(k); }, wexp: () => { closeM(); wexpForm(); }, dlvd: k => { closeM(); dlvForm(k); }, aexp: c => { closeM(); aexpForm(c); }, shipd: k => { closeM(); shipForm(k); }, shph: k => shPhoto(k),
  alx: k => alDrop(k), allmv: () => { S.allMv = !S.allMv; render(false); },
  go: s => go(s), ord: k => orderModal(k), prod: k => prodModal(k),
  edit: k => { const o = ORD().find(x => x._k === k); if (o) { closeM(); orderForm(o); } },
  inv: k => invModal(k),
  pp: async k => { const o = ORD().find(x => x._k === k); if (!o) return; const v = owe(o); if (await put('orders/' + k, { pp: true, paid: true, ppd: TODAY(), log: [...(o.log || []), logE('Доплата получена', tg(v))] }, 'update')) toast(`${ic('check', 16)}${esc(o.n)}: доплата ${tg(v)} получена`); },
  delpu: k => confirmBox('Удалить закуп?', 'Запись пропадёт из отчётов владельца. Используйте, если ошиблись при вводе.', 'Удалить', async () => { const p = D.purchases[k]; if (await del('purchases/' + k) && p && D.products[p.it]) await put('products/' + p.it, { st: Math.max(0, (D.products[p.it].st || 0) - (p.q || 0)) }, 'update'); }),
  cf: f => { S.cf = f; render(); }, tmf: id => { S.tm = id || ''; render(); }, pf: f => { S.pf = f; render(); }, oday: d => { if (d) { S.oday = d; render(); } }, alls: () => { S.allS = !S.allS; render(); },
  per: p => setPer(p), chart: m => { S.chart = m; render(false); },
  allpay: () => { S.allPay = !S.allPay; render(); },
  menu: (a, el) => menu(el),
  tour: a => a === 'menu' ? tourMenu() : a === 'here' ? tourHere() : tourStart(a),
  guest: a => { if (a === 'staff') { S.guest = 'staff'; render(false); return; } if (!a) { S.guest = ''; S.as = ''; for (const k in SB) delete SB[k]; location.reload(); return; } S.guest = '1'; S.as = a === 'owner' ? '' : a; S.s = ''; shellKey = ''; scrollTo(0, 0); render(false); toast(`${ic('check', 16)}Вы в демо. Переключать роль можно в жёлтой полосе сверху`, 5000); },
  as: id => { if (G()) { S.as = id; $('#menu').hidden = true; S.s = ''; scrollTo(0, 0); render(false); sbAlerts(); return; } S.as = id; try { localStorage.setItem('as', id); } catch { /* без памяти между визитами */ } $('#menu').hidden = true; S.s = ''; render(false); },
  req: async id => { if (ME.id) await put('requests/' + ME.id, { staff: id, at: TODAY() + ' ' + hm() }); },
  unreq: () => ME.id && del('requests/' + ME.id),
  rejreq: id => del('requests/' + id),
  revoke: id => confirmBox('Отключить сотрудника?', 'Он больше не увидит разделы системы, пока вы снова не подтвердите доступ.', 'Отключить', () => del('access/' + id)),
  staff: id => staffForm(id), pedit: id => prodForm(id), gedit: id => giftForm(id), city: i => cityForm(i), fixed: fixedForm,
  staffoff: id => confirmBox('Уволить сотрудника?', 'Он пропадёт из списков и расчёта окладов. История его заказов сохранится.', 'Уволить', () => saveSet({ staff: SET().staff.map(s => s.id === id ? { ...s, off: true } : s) })),
  prodoff: id => confirmBox('Убрать набор из продажи?', 'Он пропадёт из списков заказа и склада. Отправленные заказы и отчёты сохранятся.', 'Убрать', () => put('products/' + id, { off: true }, 'update')),
  citydel: i => confirmBox('Удалить город?', 'Заказы в этот город сохранятся, но в новых заказах его не будет.', 'Удалить', () => saveSet({ cities: SET().cities.filter((_, j) => j !== +i) })),
  delexp: k => confirmBox('Удалить расход?', 'Запись пропадёт из отчётов. Восстановить её не получится.', 'Удалить', () => del('expenses/' + k)),
  demo: () => confirmBox('Удалить демо-данные?', 'Будут удалены все демонстрационные заказы, закупы, расходы, возвраты и итоги прошлых месяцев. Наборы, сотрудники, города и настройки останутся. После этого пересчитайте остатки на складе через «Возврат, списание, пересчёт». Отменить удаление нельзя.', 'Удалить демо', clearDemo),
  csv: async () => {
    const P = per(), T = tot(P.a, P.b);
    const r = [['День', 'Заказов', 'Выручка', 'Товар и подарки', 'Доставка', 'Зарплаты', 'Аренда', 'Эфиры', 'Комиссии', 'Упаковка и прочее', 'Чистая прибыль'], ...T.days.map(x => [x.k.split('-').reverse().join('.'), x.ord, x.rev, x.cogs + x.gf, x.dl, x.sal, x.rent, x.ad, x.cm + x.ck, x.pk + x.ex, x.net])];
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
/* Выбор «кто»: подсветка выбранного имени */
document.addEventListener('change', e => { const g = e.target.closest && e.target.closest('.seg.who'); if (g) $$('.chip', g).forEach(l => l.classList.toggle('on', $('input', l).checked)); });
document.addEventListener('change', async e => {
  const el = e.target.closest('[data-chg]'); if (!el) return;
  if (el.dataset.chg === 'per' && el.value) { const P = per(); setPer(el.value === 'custom' ? `r:${P.a}:${P.b}` : el.value); }
  if (el.dataset.chg === 'oday' && el.value) { S.oday = el.value; render(); }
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
const NT = s => (s || '').replace(/\u00a0/g, ' ').trim();
const H3 = t => { const h = $$('#view h3').find(x => NT(x.textContent).startsWith(t)); return h && h.closest('.card'); };
const KP = i => $$('#view .k5 > *')[i];
const LC = t => $$('#view .lc').find(x => NT(x.textContent).includes(t));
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
  const id = r === 'mgr' ? MG1()?.id : r === 'am' ? AM1()?.id : r === 'wh' ? WH1()?.id : r === 'adm' ? ADM1()?.id : '';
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
    tbRestore(); closeM();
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
    ['owner', 'Как владелец видит бизнес', 'чистая прибыль по дням, продажи и клиенты, заказы, закуп, финансы', 'grid'],
    ['mgr', 'Как работает менеджер', 'карточка клиента: товары, адрес, оплата, предоплата и доплата', 'inbox'],
    ['adm', 'Как работает администратор', 'закуп, остатки, отгрузки по городам, расходы по статьям', 'wallet'],
    ['wh', 'Как работает склад', 'закуп, мелкие расходы, доставка и отправка — кто что сделал', 'box']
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
  if (r === 'wh') return tourStart('wh');
  if (r === 'adm') return tourStart('adm');
  tourStart('owner', S.s);
}

/* --- сценарии --- */
/* Для инструкции: рисуем снимок накладной и подкладываем его как фото с камеры */
const fakeInv = (fi, name) => {
  const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const x = c.getContext('2d');
  x.fillStyle = '#E9E4DA'; x.fillRect(0, 0, 900, 1200); x.fillStyle = '#FFFFFF'; x.fillRect(60, 60, 780, 1080);
  x.fillStyle = '#1F2937'; x.font = 'bold 44px sans-serif'; x.fillText('НАКЛАДНАЯ № 0418', 110, 170); x.font = '28px sans-serif';
  x.fillText('Поставщик: Опт «Казан-Маркет»', 110, 240); x.fillText('Получатель: Склад', 110, 285); x.fillText('Дата: ' + dL(TODAY()), 110, 330);
  x.strokeStyle = '#9CA3AF'; x.lineWidth = 2; [400, 460, 520].forEach(y => { x.beginPath(); x.moveTo(110, y); x.lineTo(790, y); x.stroke(); });
  x.fillText('Товар', 110, 445); x.fillText('Кол-во', 520, 445); x.fillText('Сумма', 660, 445); x.fillText(String(name).slice(0, 24), 110, 505); x.fillText('20', 540, 505); x.fillText('960 000', 640, 505);
  x.font = 'bold 32px sans-serif'; x.fillText('Итого: 960 000 ₸', 110, 620); x.font = '26px sans-serif'; x.fillText('Отпустил ________      Принял ________', 110, 1040);
  c.toBlob(b => { try { const dt = new DataTransfer(); dt.items.add(new File([b], 'nakladnaya.jpg', { type: 'image/jpeg' })); fi.files = dt.files; fi.dispatchEvent(new Event('change', { bubbles: true })); } catch {} }, 'image/jpeg', 0.85);
};
const fakeShip = fi => {
  const c = document.createElement('canvas'); c.width = 900; c.height = 1200; const x = c.getContext('2d');
  x.fillStyle = '#C9B79C'; x.fillRect(0, 0, 900, 1200); x.fillStyle = '#A88B62'; x.fillRect(120, 520, 660, 560); x.fillStyle = '#8F7550'; x.fillRect(120, 520, 660, 40);
  x.fillStyle = '#FFFFFF'; x.fillRect(180, 120, 540, 340); x.fillStyle = '#1F2937'; x.font = 'bold 38px sans-serif'; x.fillText('КВИТАНЦИЯ', 220, 190); x.font = '26px sans-serif';
  x.fillText('Трек: KZ104582731', 220, 250); x.fillText('Дата: ' + dL(TODAY()), 220, 295); x.fillText('Мест: 1', 220, 340); x.fillText('Оплата: отправитель', 220, 385);
  x.fillStyle = '#FFFFFF'; x.fillRect(330, 720, 240, 130); x.fillStyle = '#1F2937'; x.font = 'bold 30px sans-serif'; x.fillText('ПОСУДА', 380, 800);
  c.toBlob(b => { try { const dt = new DataTransfer(); dt.items.add(new File([b], 'otpravka.jpg', { type: 'image/jpeg' })); fi.files = dt.files; fi.dispatchEvent(new Event('change', { bubbles: true })); } catch {} }, 'image/jpeg', 0.85);
};
const setNum = async (el, v) => { if (!el) return; await point(el); el.value = ''; for (const ch of String(v)) { el.value += ch; el.dispatchEvent(new Event('input', { bubbles: true })); await tw(70); } await tw(250); };
const TOURS = {
  owner: () => {
    const ch = 'Владелец';
    return [
      { sec: 'dash', ch: ch + ' · Обзор', role: 'owner', go: 'dash', per: 'yest', el: () => $('#view .lead .ph'), t: 'Сколько заработали чистыми', x: 'Самая важная цифра — сверху: сколько бизнес заработал <b>чистыми</b> за выбранный период. Это деньги, которые остались после закупа товара, доставки, комиссий, рекламы эфиров, зарплат и аренды.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => $('#view .pbar'), t: 'Выбор периода', x: 'Период выбирается в одном месте: сегодня, вчера, 7, 14 или 30 дней, этот или прошлый месяц, любой месяц — или свои даты. Все цифры на странице сразу пересчитываются.',
        do: async () => { const sel = $('#view .psel select'); if (sel && sel.offsetParent) { for (const v of ['7', 'today', 'yest']) { const s2 = $('#view .psel select'); await point(s2); s2.value = v; s2.dispatchEvent(new Event('change', { bubbles: true })); await tw(900); } return; }
          const c = l => () => $$('#view .pbar .chip').find(b => NT(b.textContent) === l); await tap(c('7 дней')); await tw(900); await tap(c('Сегодня')); await tw(900); await tap(c('Вчера')); } },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => KP(0), t: 'Как считается чистая прибыль', x: 'Выручка с продаж <b>минус</b> закуп проданного товара, доставка, комиссии менеджеров и Kaspi, упаковка, реклама эфиров и прочие расходы. Зарплаты и аренда делятся по дням месяца. Справа — сравнение с прошлым таким же периодом.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => [KP(1), KP(2)], t: 'Выручка и расходы', x: 'Выручка — сумма всех карточек клиентов, которые заполнили менеджеры. Расходы — всё, что ушло: отдельно закуп проданного товара и отдельно прочие расходы.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => [KP(3), KP(4)], t: 'Продажи и закуп', x: 'Сколько продаж за период и на сколько штук товара. Рядом — сколько склад закупил товара и сколько потратил на мелочи.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => $('#view [data-chart]')?.closest('.card'), t: 'График по дням', x: 'Светлый столбец — выручка дня, синий — чистая прибыль. Наведите на столбец, чтобы увидеть расходы этого дня.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('Окупаемость'), t: 'Окупаемость', x: 'Сколько прибыли приносит каждый тенге расходов, сколько выручки даёт 1 ₸ на продвижение эфиров, средний чек, валовая маржа и сколько заплачено поставщикам.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('Куда ушли деньги'), t: 'Куда ушли деньги', x: 'Все расходы по статьям: в тенге и в доле от всех трат. Сразу видно, что больше всего съедает прибыль.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('Как платят клиенты'), t: 'Как платят клиенты', x: 'Через какой банк платят — Kaspi, Halyk, другие карты, рассрочка или наличные — и на какую сумму.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('Предоплаты и остатки'), t: 'Предоплаты и остатки', x: 'Сколько клиентов оплатили сразу 100%, сколько внесли предоплату и на какую сумму, сколько ещё не оплатили — и главное: какой остаток мы ещё получим при доставке.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('По дням'), t: 'Заработок по дням', x: 'Таблица по дням: вчера заработали столько, позавчера — столько. Продажи, штуки товара, выручка, закуп, расходы и чистая прибыль каждого дня.' },
      { sec: 'dash', ch: ch + ' · Обзор', el: () => H3('Что продали'), t: 'Что продали', x: 'Какие наборы продали за период: сколько штук, на какую сумму и сколько прибыли принёс каждый.' },
      { sec: 'sales', ch: ch + ' · Продажи', go: 'sales', el: () => $('#view .k5'), t: 'Все продажи за период', x: 'Сколько продаж, на какую сумму, сколько денег уже получено и сколько клиенты доплатят при получении.' },
      { sec: 'sales', ch: ch + ' · Продажи', el: () => $('#view .grid.gtop'), t: 'Оплаты и источники', x: 'Предоплаты и остатки по клиентам, через какой банк платят и откуда клиенты пришли — с какого TikTok эфира, из Instagram, WhatsApp или повторные.' },
      { sec: 'sales', ch: ch + ' · Продажи', el: () => DLG() || $('#view .cgrid .lc'), t: 'Карточка клиента', x: 'Каждая продажа — карточка клиента. Нажимаем — и видим телефон, адрес, что купил, на какую сумму, как оплатил и сколько прибыли принёс заказ.', do: async () => { await tap(() => $('#view .cgrid .lc')); } },
      { sec: 'orders', ch: ch + ' · Заказы', go: 'orders', el: () => $('#view .lead'), t: 'Заказы за день', x: 'Сколько заказов сегодня, сколько штук товара и на какую сумму. Ниже — карточки всех заказов этого дня.' },
      { sec: 'orders', ch: ch + ' · Заказы', el: () => H3('Доставка и отправка'), t: 'Доставка и отправка', x: 'По ' + CITY0 + ' заказы развозят ребята со склада бесплатно и отмечают «Доставлено». В другие города отправляют службой: каждая отправка — с фото-отчётом, трек-номером и отметкой, кто платит за доставку — мы или клиент. Здесь видно, кто сколько сделал и сколько мы заплатили за доставку.' },
      { sec: 'orders', ch: ch + ' · Заказы', el: () => H3('Заказы по дням'), t: 'Любой день', x: 'Столбики — заказы за последние 14 дней. Нажмите на день или выберите дату — откроются заказы именно этого дня.', do: async () => { await tap(() => $$('#view .dbars .db').slice(-2)[0]); } },
      { sec: 'stock', ch: ch + ' · Склад', go: 'stock', per: '7', el: () => $('#view .k5'), t: 'Сколько ушло на склад', x: 'Сколько склад закупил товара и на какую сумму, сколько потратил на мелочи — скотч, коробки, инструменты. Склад вносит это сам, владелец только смотрит.' },
      { sec: 'stock', ch: ch + ' · Склад', el: () => H3('По дням'), t: 'Закуп по дням', x: 'Каждый день: сколько штук товара закуплено, на какую сумму и сколько ушло на мелочи.' },
      { sec: 'stock', ch: ch + ' · Склад', el: () => H3('Ребята склада'), t: 'Кто что сделал', x: 'Аккаунт у склада общий, но каждый раз человек выбирает себя. Поэтому видно, кто сколько закупил, развёз по ' + CITY0 + ' и отправил в другие города.' },
      { sec: 'stock', ch: ch + ' · Склад', el: () => H3('Журнал закупа'), t: 'Каждая запись склада', x: 'Что именно купили, сколько штук, по какой цене, у какого поставщика и кто записал. Нажмите на значок слева — откроется фото накладной.', do: async () => { await tap(() => $('#view .jr .thumb')); } },
      { sec: 'money', ch: ch + ' · Финансы', go: 'money', per: 'yest', el: () => $('#view .k5'), t: 'Финансы', x: 'Выручка, закуп проданного, прочие расходы и чистая прибыль за выбранный период — со сравнением с прошлым периодом.' },
      { sec: 'money', ch: ch + ' · Финансы', el: () => H3('Прибыль и убытки'), t: 'Прибыль и убытки', x: 'Отчёт по строкам: от выручки отнимаются закуп, доставка, комиссии, упаковка, эфиры, зарплаты и аренда — внизу остаётся чистая прибыль.' },
      { sec: 'money', ch: ch + ' · Финансы', el: () => H3('Закуп и платежи'), t: 'Все платежи', x: 'Закупы склада и расходы за период. Кнопка «Скопировать отчёт» сверху даёт таблицу для Excel или Google Таблиц.' },
      { sec: 'settings', ch: ch + ' · Настройки', go: 'settings', el: () => H3('Наборы посуды'), t: 'Настройки', x: 'Здесь ассортимент и цены, из которых менеджер выбирает товары, сотрудники и их доступ, доставка по городам, аренда и план продаж.' },
      { sec: 'end', ch: ch, go: 'dash', el: null, t: 'Всё считается само', x: 'Владельцу ничего не нужно вносить: цифры собираются из карточек клиентов и записей склада в реальном времени. Дальше можно посмотреть, как работают менеджер и склад.' }
    ];
  },
  mgr: () => {
    const ch = 'Менеджер', nm = 'Асель Бекова', card = () => LC(nm);
    return [
      { ch, live: 1, role: 'mgr', go: 'clients', per: 'today', el: () => $('#view .lead'), t: 'Раздел «Клиенты»', x: TEAM() ? 'Аккаунт у менеджеров один на всех. Здесь продажи всех менеджеров за день и за месяц, кто ещё должен доплатить и комиссия — у каждого своя.' : 'У менеджера одна задача — карточки клиентов. Здесь его продажи за день и за месяц, кто ещё должен доплатить и своя комиссия.' },
      { ch, live: 1, el: () => $('#view .k5 .hero'), t: 'Комиссия считается сама', x: 'Комиссия — процент от суммы продаж. Каждая новая карточка клиента сразу её увеличивает.' },
      { ch, live: 1, el: () => DLG() || $('#view .lead [data-act="new"]'), t: 'Новый клиент', x: 'Клиент из эфира готов купить — «Новый клиент». Вписываем имя, телефон и с какого эфира он пришёл — эфир подставляется по времени.',
        do: async () => { await tap(() => $('#view .lead [data-act="new"]')); await typeIn('n', nm); await typeIn('ph', '+7 707 555 12 34'); await pickIn('src', 0); } },
      ...(TEAM() ? [{ ch, live: 1, el: () => $('#modal .mmw') || DLG(), t: 'Кто закрыл сделку', x: 'Аккаунт общий, поэтому в каждой карточке менеджер выбирает своё имя. Продажа и комиссия запишутся на него. Не выбрали — карточка не сохранится.', do: async () => { await tap(() => $$('#modal [data-mm]')[1]); } }] : []),
      { ch, live: 1, el: () => $('#modal #items')?.closest('.fl') || DLG(), t: 'Товары из ассортимента', x: 'Выбираем товар из списка и количество. «Ещё товар» — второй, третий. Сумма считается по ценам сама, при скидке её можно поправить.',
        do: async () => { await pickIn('it0', 2); await tap(() => $('#modal #addit')); const s = await need(() => $$('#modal .irow select')[1]); if (s) await pickIn(s.name, 5); await point($('#modal [name="sum"]')); await tw(600); } },
      { ch, live: 1, el: () => $('#modal [name="gift"]')?.closest('.fl') || DLG(), t: 'Подарок клиенту', x: 'Клиент выбирает себе подарок к заказу — отмечаем, какой. Склад увидит его в карточке и положит в посылку, владелец — сколько каких подарков ушло.', do: async () => { await pickIn('gift', 2); } },
      { ch, live: 1, el: () => $('#modal [name="city"]')?.closest('.fl') || DLG(), t: 'Город, адрес и доставка', x: 'Куда доставить: город и точный адрес. По ' + CITY0 + ' доставка бесплатная — везут ребята со склада. В другой город выбираете, кто оплачивает доставку: мы за свой счёт или клиент при получении.', do: async () => { await pickIn('city', 2); await typeIn('adr', 'пр. Мангилик Ел, 55, кв. 12'); await tap(() => $('#modal [data-dp="cl"]')); await tw(500); await tap(() => $('#modal [data-dp="we"]')); } },
      { ch, live: 1, el: () => { const a = ['.seg:has([data-pay])', '.pbank', '.pmode', '.prepay'].map(q => $('#modal ' + q)).filter(e => e && e.offsetParent).map(e => e.closest('.fl') || e); return a.length ? a : DLG(); }, t: 'Как оплатил клиент', x: 'Сначала способ: наличные, Kaspi, Halyk, Freedom, Forte, другой банк или рассрочка с банком и сроком. Потом сколько оплатил: 100%, предоплата или всё при получении. Остаток считается сам.',
        do: async () => { await tap(() => $('#modal [data-pay="Halyk Bank"]')); await tap(() => $('#modal [data-pmode="pre"]')); await setNum(await need(() => $('#modal [name="pre"]')), 50000); await point($('#modal #calc')); await tw(900); } },
      { ch, live: 1, el: () => DLG() || card(), t: 'Готово', x: '«Готово» — карточка клиента появилась в списке, а владелец сразу видит новую продажу у себя.', do: async () => { await tap(() => $('#sbm')); } },
      { ch, live: 1, el: card, t: 'Карточка в списке', x: 'В карточке видно, что купил клиент, какой подарок выбрал, на какую сумму, через какой банк оплатил, была ли предоплата и сколько осталось доплатить при получении.' },
      { ch, live: 1, el: card, t: 'Клиент получил и доплатил', x: 'Когда клиент заплатил остаток — «Доплата получена». Долг пропадёт и у менеджера, и у владельца.', do: async () => { await tap(() => card()?.querySelector('[data-act="pp"]')); } },
      { ch, live: 1, el: () => DLG() || card(), t: 'Вся информация о клиенте', x: 'Нажмите на карточку — откроется всё: телефон, адрес, товары, оплата и история. Ошиблись — «Изменить».', do: async () => { await tap(card); } }
    ];
  },
  adm: () => {
    const ch = 'Администратор';
    return [
      { ch, live: 1, role: 'adm', go: 'stock', per: 'today', el: () => $('#view .lead'), t: 'Три вкладки: «Склад», «Доставка», «Расходы»', x: 'Администратор отвечает за склад и закуп: видит остатки, что отгрузили и куда, и записывает расходы по статьям. Владелец видит всё сразу.' },
      { ch, live: 1, el: () => DLG() || $('#view .wact [data-act="inc"]'), t: 'Закуп по цене поставщика', x: 'Купили товар — «Закуп товара»: какой набор, его состав в комментарии, сколько штук, за какую сумму и фото накладной. Цена у поставщика меняется — указываете ту, по которой купили, система сама посчитает цену за штуку.',
        do: async () => { await tap(() => $('#view .wact [data-act="inc"]')); await pickIn('it', 1); await typeIn('nt', '4 кастрюли, казан 6 л, набор ножей, 4 крышки'); await setNum(await need(() => $('#modal [name="q"]')), 12); await setNum($('#modal [name="v"]'), 540000); const fi = await need(() => $('#modal #invf')); if (fi) { await point($('#modal .invup')); await tw(500); fakeInv(fi, prod($('#modal [name="it"]').value).n); } await tw(1200); await tap(() => $('#sbm')); } },
      { ch, live: 1, el: () => H3('Остатки на складе'), t: 'Остатки на складе', x: 'Сколько каждого набора и подарка сейчас на складе, сколько отгрузили и закупили за период и последняя цена закупа. Мало осталось — цифра жёлтая, закончилось — красная.' },
      { ch, live: 1, go: 'dlv', per: 'yest', el: () => H3('Куда отгрузили'), t: 'Отгрузки по городам', x: 'Во вкладке «Доставка» — что развезли по ' + CITY0 + ' и отправили в другие города: сколько заказов и штук в каждый город и сколько заплатили за доставку. Выше — заказы, которые ещё ждут.' },
      { ch, live: 1, go: 'adm', per: 'today', el: () => $('#view .acat'), t: 'Расходы по статьям', x: 'Вкладка «Расходы»: зарплата и бонусы, аванс, аренда, коммунальные услуги, продвижение эфиров, таргет, вакансии, продукты, расходники, рабочие телефоны. Нажимаете на статью — открывается запись. Те же статьи ведёт и Нұрман.' },
      { ch, live: 1, el: () => DLG() || H3('Журнал расходов'), t: 'Записать расход', x: 'Например, таргет: сумма, дата и комментарий. Для зарплаты и аванса ещё выбираете, кому выплатили.',
        do: async () => { await tap(() => $('#view .acat [data-arg="Таргет"]')); await setNum(await need(() => $('#modal [name="v"]')), 25000); await typeIn('n', 'Таргет на вечерний эфир'); await tw(500); await tap(() => $('#sbm')); } },
      { ch, live: 1, el: () => H3('Журнал расходов'), t: 'Владелец видит каждую запись', x: 'Расход появился в журнале с датой, статьёй и вашим именем. Владелец видит его в «Финансах», реклама и расходы сразу попадают в чистую прибыль.' }
    ];
  },
  wh: () => {
    const ch = 'Склад';
    return [
      { ch, live: 1, role: 'wh', go: 'stock', per: 'today', el: () => $('#view .lead'), t: 'Две вкладки: «Склад» и «Доставка»', x: 'Аккаунт у склада один на всех ребят. «Склад» — записывать закуп и мелкие расходы, «Доставка» — отмечать, что отвезли по ' + CITY0 + ' и отправили в другие города. Каждый раз выбираете себя — владелец видит, кто что сделал.' },
      { ch, live: 1, el: () => DLG() || $('#view .wact [data-act="inc"]'), t: 'Закуп товара', x: 'Привезли товар — «Закуп товара»: выбираем набор, под ним расписываем его состав — он меняется, — потом сколько штук и на какую сумму. Цена за штуку посчитается сама.',
        do: async () => { await tap(() => $('#view .wact [data-act="inc"]')); await pickIn('it', 2); await typeIn('nt', '3 кастрюли 2/3/4 л, сковорода 26 см, 3 крышки'); await setNum(await need(() => $('#modal [name="q"]')), 20); await setNum($('#modal [name="v"]'), 960000); await point($('#modal #calc')); await tw(500); } },
      { ch, live: 1, el: () => $('#modal .invup')?.closest('.fl') || DLG(), t: 'Фото накладной', x: 'Нажимаем «Сфотографировать накладную» — открывается камера телефона. Фото сохраняется в системе вместе с закупом, владелец его видит.',
        do: async () => { const fi = await need(() => $('#modal #invf')); if (fi) { await point($('#modal .invup')); await tw(500); fakeInv(fi, prod($('#modal [name="it"]').value).n); } await tw(1200); await tap(() => $('#sbm')); } },
      { ch, live: 1, el: () => H3('Журнал закупа'), t: 'Запись в журнале', x: 'Закуп появился в журнале вместе с фото накладной: что купили, сколько, по какой цене и кто записал. Владелец видит это сразу.' },
      { ch, live: 1, el: () => DLG() || $('#view .wact [data-act="wexp"]'), t: 'Мелкие расходы', x: 'Купили скотч, коробки или инструменты — «Мелкий расход». Выбираем, что купили, и вводим сумму.',
        do: async () => { await tap(() => $('#view .wact [data-act="wexp"]')); await tap(() => $('#modal [data-pick="Скотч"]')); await typeIn('n', 'Скотч, 10 рулонов'); await setNum($('#modal [name="v"]'), 4500); await tap(() => $('#sbm')); } },
      { ch, live: 1, el: () => $('#view .k5'), t: 'Итоги дня', x: 'Ниже — расходы склада за день со знаком минус: закуп товара и мелочи. Те же цифры владелец видит у себя в разделе «Склад» и в финансах.' },
      { ch, live: 1, go: 'dlv', el: () => H3('Отвезти по ' + CITY0), t: 'Доставка по ' + CITY0, x: 'Во вкладке «Доставка» сверху — заказы по ' + CITY0 + ', которые ещё не отвезли: адрес, телефон клиента, что везти и сколько взять при получении. Ниже — посылки в другие города.' },
      { ch, live: 1, el: () => DLG() || $('#view .dvc'), t: 'Отвезли — «Доставлено»', x: 'Отдали заказ — «Доставлено». Выбираем себя: аккаунт у склада общий, так видно, кто именно отвёз. Если клиент платил при получении — отмечаем, что взяли доплату.',
        do: async () => { await tap(() => $('#view .dvc [data-act="dlvd"]')); const c = await need(() => $$('#modal .seg.who .chip')[1]); if (c) await tap(() => c); await tw(700); await tap(() => $('#sbm')); } },
      { ch, live: 1, el: () => DLG() || H3('Отправить в другие города'), t: 'Отправка в другие города', x: 'На карточке видно, кто оплачивает доставку: мы или клиент. Отправили — «Отправлено»: выбираете себя, службу, трек-номер, сколько заплатили и обязательно фото — квитанцию или погруженные коробки.',
        do: async () => { const b = await need(() => $('#view .shc [data-act="shipd"]')); if (b) { await tap(() => b); const c = await need(() => $$('#modal .seg.who .chip')[2]); if (c) await tap(() => c); await typeIn('trk', 'KZ104582731'); const fi = await need(() => $('#modal #shf')); if (fi) { await point($('#modal .invup')); await tw(500); fakeShip(fi); } await tw(1200); await tap(() => $('#sbm')); } } },
      { ch, live: 1, el: () => H3('Доставили и отправили'), t: 'Кто что сделал', x: 'Всё, что доставили и отправили, — с адресом или городом, временем и именем. Владелец видит то же самое и считает, кто сколько увёз.' }
    ];
  }
};

document.addEventListener('keydown', e => {
  if (!TV.on) return;
  const k = { Escape: tourEnd, ArrowRight: tNext, ArrowLeft: tBack, ' ': tPlay }[e.key];
  if (k) { e.preventDefault(); e.stopImmediatePropagation(); k(); }
}, true);
addEventListener('hashchange', route);
/* Типографика на телефоне: короткие хвосты не остаются одни на строке.
   «30 см», «50 шт», «× 12», «№ 5», « · » и короткие предлоги склеиваются неразрывным пробелом */
const TIDY = [[/(\d) (см|мм|л|мл|кг|г|шт|мес|дн|ч|мин|%)(?=$|[\s,.;:)»])/g, '$1\u00a0$2'], [/ × (\d)/g, '\u00a0×\u00a0$1'], [/№ (\d)/g, '№\u00a0$1'], [/ · /g, '\u00a0· '], [/«([^»\s-]{1,20})-([^»\s-]{1,20})»/g, '«$1\u2011$2»'], [/(^|[\s(«])(в|и|с|к|о|у|а|на|по|за|из|от|до|не|за|при|без|для) /gi, '$1$2\u00a0']];
function tidy(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest('script, style, textarea, input, option')) continue;
    let t = n.textContent; if (t.length < 3) continue; for (const [re, rp] of TIDY) t = t.replace(re, rp); if (t !== n.textContent) n.textContent = t; }
}
new MutationObserver(ms => { for (const m of ms) for (const x of m.addedNodes) if (x.nodeType === 1) tidy(x); else if (x.nodeType === 3 && x.parentElement) tidy(x.parentElement); }).observe(document.body, { childList: true, subtree: true });
render();
boot();
}
