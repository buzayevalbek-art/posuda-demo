/* Демо-версия без сервера: данные живут в браузере посетителя и сбрасываются при перезагрузке.
   Даты демо-данных сдвигаются так, чтобы «сегодня» всегда было сегодня. */
(function () {
  const x = new XMLHttpRequest(); x.open('GET', 'seed.json', false); x.send();
  const seed = JSON.parse(x.responseText), store = {}, L = [];
  const BASE = '2026-12-18', pad = n => String(n).padStart(2, '0');
  const dk = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const now = new Date(), off = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - pd(BASE)) / 864e5);
  const sh = s => { const d = pd(s); d.setDate(d.getDate() + off); return dk(d); };
  const fix = v => typeof v === 'string' ? v.replace(/\b(\d{4}-\d{2}-\d{2})\b/g, m => sh(m)) : Array.isArray(v) ? v.map(fix) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, fix(w)])) : v;
  // архив месяцев: последний месяц архива — месяц перед первым днём подробной истории
  const first = sh(Object.keys(seed.history || {}).sort()[0] || BASE), fm = pd(first.slice(0, 7) + '-01');
  const mk = Object.keys(seed.months || {}).sort(), months = {};
  mk.forEach((k, i) => { const d = new Date(fm.getFullYear(), fm.getMonth() - (mk.length - i), 1); months[`${d.getFullYear()}-${pad(d.getMonth() + 1)}`] = seed.months[k]; });
  for (const [c, docs] of Object.entries(seed)) {
    if (c === 'months') { for (const [id, d] of Object.entries(months)) store['months/' + id] = d; continue; }
    for (const [id, d] of Object.entries(docs)) store[c + '/' + (c === 'history' ? sh(id) : id)] = fix(d);
  }
  const cl = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const meta = { fromCache: false, hasPendingWrites: false };
  const sd = (id, d) => ({ id, exists: d !== undefined, data: () => cl(d), metadata: meta });
  const fire = () => setTimeout(() => L.forEach(f => f()), 0);
  const db = {
    doc(p) {
      const id = p.split('/').pop();
      return { path: p, id,
        async get() { return sd(id, store[p]); },
        async set(d) { store[p] = cl(d); fire(); },
        async update(d) { if (!store[p]) throw { code: 'invalid_argument' }; store[p] = { ...store[p], ...cl(d) }; fire(); },
        async delete() { delete store[p]; fire(); },
        onSnapshot(fn) { const f = () => fn(sd(id, store[p])); L.push(f); setTimeout(f, 40); return () => {}; } };
    },
    collection(c) {
      return { path: c, onSnapshot(fn) {
        let prev = {};
        const f = () => {
          const docs = Object.keys(store).filter(p => p.split('/').length === 2 && p.startsWith(c + '/')).sort().map(p => sd(p.split('/')[1], store[p]));
          const cur = Object.fromEntries(docs.map(d => [d.id, JSON.stringify(d.data())])), ch = [];
          docs.forEach(d => { if (!(d.id in prev)) ch.push({ type: 'added', doc: d }); else if (prev[d.id] !== cur[d.id]) ch.push({ type: 'modified', doc: d }); });
          Object.keys(prev).forEach(id => { if (!(id in cur)) ch.push({ type: 'removed', doc: sd(id, JSON.parse(prev[id])) }); });
          prev = cur;
          fn({ docs, size: docs.length, empty: !docs.length, docChanges: () => ch, metadata: meta });
        };
        L.push(f); setTimeout(f, 60); return () => {};
      } };
    }
  };
  // посетитель — гость: сразу видит экран демо с выбором роли и видеоинструкцией
  const user = { async me() { return { id: '', name: '', isOwner: false, canEdit: false }; }, async profiles() { return {}; } };
  window.claude = { use: async n => n === 'db' ? db : n === 'user' ? user : null };
})();
