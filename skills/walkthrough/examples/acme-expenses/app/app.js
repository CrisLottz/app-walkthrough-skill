// Acme Expenses: a fictitious expense-report app, small enough to read in one sitting, used to show the
// walkthrough recorder. No build step and no server code: the signed-in user comes from the `acme_user`
// cookie (the recorder sets one per role), and the data lives in localStorage, seeded on the first visit.
(function () {
  const I = window.I18N;
  const lang = (localStorage.getItem('acme.lang') || 'en').slice(0, 2) === 'es' ? 'es' : 'en';
  document.documentElement.lang = lang;
  const t = (k, vars) => {
    let s = I[lang][k] ?? I.en[k] ?? k;
    for (const [a, b] of Object.entries(vars || {})) s = s.replace('{' + a + '}', b);
    return s;
  };
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const money = (n) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD' }).format(n);
  const day = (iso) => new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
  const stamp = (iso) =>
    new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const USERS = {
    maya: { name: 'Maya Chen', role: 'employee', team: 'Sales' },
    omar: { name: 'Omar Haddad', role: 'manager', team: 'Sales' },
    lena: { name: 'Lena Park', role: 'finance', team: 'Finance' },
  };
  const CATS = ['travel', 'meals', 'software', 'office'];
  const LIMITS = { travel: 500, meals: 75, software: 300, office: 200 };
  const STEPS = ['submitted', 'approved', 'paid'];
  const METHODS = ['bank', 'payroll', 'card'];

  // ── data ────────────────────────────────────────────────────────────────
  const ago = (days, hour = 10) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hour, 15, 0, 0);
    return d.toISOString();
  };
  function seed() {
    const r = (id, title, employee, category, amount, merchant, status, days) => {
      const history = [{ action: 'submitted', who: employee, at: ago(days, 9) }];
      if (status !== 'submitted') history.push({ action: 'approved', who: 'Omar Haddad', at: ago(days - 1, 11) });
      if (status === 'paid') history.push({ action: 'paid', who: 'Lena Park', at: ago(days - 2, 15), method: 'bank' });
      return { id, title, employee, team: 'Sales', category, amount, merchant, date: ago(days + 1), receipt: true, status, history,
        method: status === 'paid' ? 'bank' : null };
    };
    return {
      seq: 1042,
      reports: [
        r('R-1041', 'Client dinner — Austin', 'Sofia Rossi', 'meals', 74.0, 'Lamberts', 'approved', 3),
        r('R-1040', 'Taxi to the airport', 'Maya Chen', 'travel', 62.5, 'Yellow Cab', 'paid', 9),
        r('R-1039', 'Office chair', 'Jonas Weber', 'office', 185.0, 'Ergo Depot', 'submitted', 2),
        r('R-1038', 'Conference pass — DevSummit', 'Ravi Patel', 'travel', 420.0, 'DevSummit', 'submitted', 4),
        r('R-1037', 'Team lunch with new hires', 'Sofia Rossi', 'meals', 68.4, 'Green Fork', 'approved', 6),
        r('R-1036', 'Design tool license', 'Ravi Patel', 'software', 240.0, 'Figtree Apps', 'paid', 12),
      ],
    };
  }
  let db = JSON.parse(localStorage.getItem('acme.data') || 'null') || seed();
  const save = () => localStorage.setItem('acme.data', JSON.stringify(db));
  save();

  const cookie = (name) => (document.cookie.split('; ').find((c) => c.startsWith(name + '=')) || '').split('=')[1];
  const me = USERS[cookie('acme_user')] ? { key: cookie('acme_user'), ...USERS[cookie('acme_user')] } : null;

  // ── shell ───────────────────────────────────────────────────────────────
  const app = document.getElementById('app');
  const ui = { tab: 'all', q: '', cat: '', status: '' };

  function shell(inner) {
    return `
      <header class="top">
        <div class="brand"><span class="mark">A</span>${t('app.name')}</div>
        <nav><a href="#/reports" class="on">${t('nav.reports')}</a></nav>
        <div class="who">
          <span class="avatar">${esc(me.name[0])}</span>
          <span><b>${esc(me.name)}</b><small>${t('role.' + me.role)} · ${t('team.' + me.team)}</small></span>
          <button class="link" id="signout">${t('nav.signout')}</button>
        </div>
      </header>
      <main>${inner}</main>`;
  }

  function signin() {
    app.innerHTML = `
      <div class="signin card">
        <div class="brand big"><span class="mark">A</span>${t('app.name')}</div>
        <h1>${t('signin.title')}</h1>
        <p class="muted">${t('signin.sub')}</p>
        ${Object.entries(USERS)
          .map(([k, u]) => `<button class="userpick" data-user="${k}"><b>${u.name}</b><span>${t('role.' + u.role)}</span></button>`)
          .join('')}
      </div>`;
    app.querySelectorAll('[data-user]').forEach((b) =>
      b.addEventListener('click', () => {
        document.cookie = `acme_user=${b.dataset.user}; path=/`;
        location.hash = '#/reports';
        location.reload();
      }),
    );
  }

  // ── reports list ────────────────────────────────────────────────────────
  function waitingForMe(r) {
    if (me.role === 'manager') return r.status === 'submitted';
    if (me.role === 'finance') return r.status === 'approved';
    return r.employee === me.name;
  }

  function list() {
    const q = ui.q.trim().toLowerCase();
    const rows = db.reports.filter(
      (r) =>
        (ui.tab === 'all' || waitingForMe(r)) &&
        (!ui.cat || r.category === ui.cat) &&
        (!ui.status || r.status === ui.status) &&
        (!q || [r.id, r.title, r.employee].some((v) => v.toLowerCase().includes(q))),
    );
    const count = (s) => db.reports.filter((r) => r.status === s).length;
    const mineLabel = me.role === 'employee' ? t('tab.mine') : t('tab.waiting');
    return shell(`
      <div class="head">
        <h1>${t('reports.title')}</h1>
        ${me.role === 'employee' ? `<button class="primary" id="new">＋ ${t('reports.new')}</button>` : ''}
      </div>
      <div class="steps">
        ${STEPS.map(
          (s, i) => `
          <button class="step ${ui.status === s ? 'on' : ''}" data-step="${s}">
            <span class="n">${i + 1}</span>
            <span class="txt"><b>${t('step.' + s)}</b><small>${t('step.' + s + '.hint')}</small></span>
            <span class="count">${count(s)}</span>
          </button>`,
        ).join('<span class="arrow">→</span>')}
      </div>
      <section class="card">
        <div class="filters">
          <div role="tablist" class="tabs">
            <button role="tab" aria-selected="${ui.tab === 'all'}" data-tab="all">${t('tab.all')}</button>
            <button role="tab" aria-selected="${ui.tab === 'mine'}" data-tab="mine">${mineLabel}
              <span class="pill">${db.reports.filter(waitingForMe).length}</span></button>
          </div>
          <input id="q" type="search" placeholder="${t('reports.search')}" aria-label="${t('reports.search')}" value="${esc(ui.q)}">
          <div class="fld"><label for="cat">${t('reports.category')}</label>
            <select id="cat"><option value="">${t('reports.any')}</option>
              ${CATS.map((c) => `<option value="${c}" ${ui.cat === c ? 'selected' : ''}>${t('cat.' + c)}</option>`).join('')}
            </select></div>
          <div class="fld"><label for="status">${t('reports.status')}</label>
            <select id="status"><option value="">${t('reports.any')}</option>
              ${[...STEPS, 'rejected'].map((s) => `<option value="${s}" ${ui.status === s ? 'selected' : ''}>${t('step.' + s)}</option>`).join('')}
            </select></div>
        </div>
        <table>
          <thead><tr><th>${t('col.id')}</th><th>${t('col.title')}</th><th>${t('col.employee')}</th><th>${t('col.category')}</th>
            <th class="num">${t('col.amount')}</th><th>${t('col.status')}</th></tr></thead>
          <tbody>
            ${rows
              .map(
                (r) => `<tr data-id="${r.id}">
                  <td class="mono">${r.id}</td><td><a href="#/reports/${r.id}">${esc(r.title)}</a></td><td>${esc(r.employee)}</td>
                  <td>${t('cat.' + r.category)}</td><td class="num">${money(r.amount)}</td>
                  <td><span class="badge ${r.status}">${t('step.' + r.status)}</span></td></tr>`,
              )
              .join('') || `<tr><td colspan="6" class="empty">${t('reports.empty')}</td></tr>`}
          </tbody>
        </table>
      </section>`);
  }

  function bindList() {
    app.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => ((ui.tab = b.dataset.tab), render())));
    app.querySelectorAll('[data-step]').forEach((b) =>
      b.addEventListener('click', () => ((ui.status = ui.status === b.dataset.step ? '' : b.dataset.step), render())),
    );
    app.querySelectorAll('tr[data-id]').forEach((tr) => tr.addEventListener('click', () => (location.hash = '#/reports/' + tr.dataset.id)));
    const q = app.querySelector('#q');
    q.addEventListener('input', () => {
      ui.q = q.value;
      render();
      const again = app.querySelector('#q');
      again.focus();
      again.setSelectionRange(again.value.length, again.value.length);
    });
    app.querySelector('#cat').addEventListener('change', (e) => ((ui.cat = e.target.value), render()));
    app.querySelector('#status').addEventListener('change', (e) => ((ui.status = e.target.value), render()));
    const nb = app.querySelector('#new');
    if (nb) nb.addEventListener('click', openNew);
  }

  // ── new report dialog ───────────────────────────────────────────────────
  function openNew() {
    const today = new Date().toISOString().slice(0, 10);
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML = `
      <div role="dialog" aria-modal="true" aria-labelledby="dlg-title" class="dialog">
        <h2 id="dlg-title">${t('reports.new')}</h2>
        <div class="grid">
          <div class="fld wide"><label for="f-title">${t('form.title')}</label><input id="f-title" autocomplete="off"></div>
          <div class="fld"><label for="f-cat">${t('form.category')}</label><select id="f-cat">${CATS.map((c) => `<option value="${c}">${t('cat.' + c)}</option>`).join('')}</select></div>
          <div class="fld"><label for="f-merchant">${t('form.merchant')}</label><input id="f-merchant" autocomplete="off"></div>
          <div class="fld"><label for="f-amount">${t('form.amount')}</label><input id="f-amount" inputmode="decimal" autocomplete="off"></div>
          <div class="fld"><label for="f-date">${t('form.date')}</label><input id="f-date" type="date" value="${today}"></div>
          <div class="wide receipt"><span class="lbl">${t('form.receipt')}</span><span id="f-receipt"></span></div>
        </div>
        <div class="policy" aria-live="polite"><b>${t('policy.title')}</b><div id="policy"></div></div>
        <p class="error" id="f-error" hidden>${t('form.required')}</p>
        <div class="actions">
          <button class="ghost" id="f-cancel">${t('form.cancel')}</button>
          <button class="primary" id="f-submit">${t('form.submit')}</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    let receipt = false;
    const $ = (s) => wrap.querySelector(s);
    const amount = () => parseFloat(($('#f-amount').value || '').replace(',', '.'));
    function paint() {
      $('#f-receipt').innerHTML = receipt
        ? `<span class="file">📎 receipt.pdf</span> <button class="link" id="f-remove">${t('form.remove')}</button>`
        : `<button class="ghost small" id="f-attach">${t('form.attach')}</button>`;
      const btn = $('#f-attach') || $('#f-remove');
      btn.addEventListener('click', () => ((receipt = !receipt), paint()));
      const cat = $('#f-cat').value;
      const a = amount();
      const lim = { cat: t('cat.' + cat).toLowerCase(), limit: money(LIMITS[cat]) };
      const line1 = isNaN(a)
        ? `<p class="muted">${t('policy.empty')}</p>`
        : a <= LIMITS[cat]
          ? `<p class="ok">✓ ${t('policy.ok', lim)}</p>`
          : `<p class="warn">⚠ ${t('policy.over', lim)}</p>`;
      const line2 = receipt ? `<p class="ok">✓ ${t('policy.receipt.ok')}</p>` : `<p class="muted">• ${t('policy.receipt.missing')}</p>`;
      $('#policy').innerHTML = line1 + line2;
    }
    paint();
    $('#f-amount').addEventListener('input', paint);
    $('#f-cat').addEventListener('change', paint);
    $('#f-cancel').addEventListener('click', () => wrap.remove());
    $('#f-submit').addEventListener('click', () => {
      const title = $('#f-title').value.trim();
      if (!title || isNaN(amount()) || !receipt) {
        $('#f-error').hidden = false;
        return;
      }
      const id = 'R-' + db.seq++;
      db.reports.unshift({
        id, title, employee: me.name, team: me.team, category: $('#f-cat').value, amount: amount(),
        merchant: $('#f-merchant').value.trim(), date: new Date($('#f-date').value + 'T12:00:00').toISOString(), receipt: true,
        status: 'submitted', method: null, history: [{ action: 'submitted', who: me.name, at: new Date().toISOString() }],
      });
      save();
      wrap.remove();
      location.hash = '#/reports/' + id;
      toast(t('toast.submitted', { id }));
    });
    setTimeout(() => $('#f-title').focus(), 50);
  }

  // ── report detail ───────────────────────────────────────────────────────
  function detail(id) {
    const r = db.reports.find((x) => x.id === id);
    if (!r) return shell(`<p class="empty">${esc(id)}?</p>`);
    const when = (s) => r.history.find((h) => h.action === s);
    const progress = STEPS.map((s) => {
      const h = when(s);
      return `<li class="${h ? 'done' : r.status === 'rejected' ? 'off' : ''}"><span class="dot">${h ? '✓' : ''}</span>
        <b>${t('step.' + s)}</b><small>${h ? esc(h.who) + ' · ' + stamp(h.at) : ''}</small></li>`;
    }).join('');
    const next = {
      submitted: t('next.submitted', { name: USERS.omar.name }),
      approved: t('next.approved'),
      paid: t('next.paid', { method: t('method.' + (r.method || 'bank')) }),
      rejected: t('next.rejected'),
    }[r.status];
    let action = `<p class="muted">${t('action.none')}</p>`;
    if (me.role === 'manager' && r.status === 'submitted')
      action = `
        <div class="fld"><label for="a-note">${t('action.comment')}</label><textarea id="a-note" rows="3"></textarea></div>
        <div class="actions"><button class="ghost" id="a-reject">${t('action.reject')}</button>
          <button class="primary" id="a-approve">${t('action.approve')}</button></div>`;
    if (me.role === 'finance' && r.status === 'approved')
      action = `
        <div class="fld"><label for="a-method">${t('action.method')}</label><select id="a-method">
          ${METHODS.map((m) => `<option value="${m}">${t('method.' + m)}</option>`).join('')}</select></div>
        <div class="actions"><button class="primary" id="a-paid">${t('action.markpaid')}</button></div>`;
    const lim = LIMITS[r.category];
    return shell(`
      <a class="back" href="#/reports">${t('detail.back')}</a>
      <div class="head detail">
        <div><span class="mono muted">${r.id}</span><h1>${esc(r.title)}</h1>
          <p class="muted">${esc(r.employee)} · ${t('team.' + r.team)}</p></div>
        <div class="right"><span class="badge ${r.status}">${t('step.' + r.status)}</span><div class="amount">${money(r.amount)}</div></div>
      </div>
      <div class="cols">
        <div>
          <section class="card"><h2>${t('detail.progress')}</h2><ol class="progress">${progress}</ol>
            <div class="next"><b>${t('detail.next')}</b><p>${next}</p></div></section>
          <section class="card"><h2>${t('detail.details')}</h2>
            <dl>
              <dt>${t('form.merchant')}</dt><dd>${esc(r.merchant || '—')}</dd>
              <dt>${t('form.category')}</dt><dd>${t('cat.' + r.category)}</dd>
              <dt>${t('form.date')}</dt><dd>${day(r.date)}</dd>
              <dt>${t('form.receipt')}</dt><dd>${r.receipt ? '📎 receipt.pdf' : '—'}</dd>
              <dt>${t('policy.title')}</dt><dd class="${r.amount <= lim ? 'ok' : 'warn'}">${r.amount <= lim ? '✓ ' + t('policy.ok', { cat: t('cat.' + r.category).toLowerCase(), limit: money(lim) }) : '⚠ ' + t('policy.over', { cat: t('cat.' + r.category).toLowerCase(), limit: money(lim) })}</dd>
            </dl></section>
        </div>
        <div>
          <section class="card"><h2>${t('detail.action')}</h2>${action}</section>
          <section class="card"><h2>${t('detail.history')}</h2>
            <ul class="history">${r.history
              .map(
                (h) => `<li><span class="dot ${h.action}"></span><div><b>${t('history.' + h.action, { name: esc(h.who) })}</b>
                  <small>${stamp(h.at)}${h.method ? ' · ' + t('method.' + h.method) : ''}</small>${h.note ? `<q>${esc(h.note)}</q>` : ''}</div></li>`,
              )
              .join('')}</ul></section>
        </div>
      </div>`);
  }

  function bindDetail(id) {
    const r = db.reports.find((x) => x.id === id);
    const act = (status, extra, msg) => {
      r.status = status;
      r.history.push({ action: status, who: me.name, at: new Date().toISOString(), ...extra });
      if (extra.method) r.method = extra.method;
      save();
      render();
      toast(t(msg, { id: r.id }));
    };
    const note = () => (app.querySelector('#a-note') || {}).value?.trim() || undefined;
    app.querySelector('#a-approve')?.addEventListener('click', () => act('approved', { note: note() }, 'toast.approved'));
    app.querySelector('#a-reject')?.addEventListener('click', () => act('rejected', { note: note() }, 'toast.rejected'));
    app.querySelector('#a-paid')?.addEventListener('click', () =>
      act('paid', { method: app.querySelector('#a-method').value }, 'toast.paid'),
    );
  }

  // ── toast and router ────────────────────────────────────────────────────
  let toastTimer;
  function toast(msg) {
    document.querySelectorAll('.toast').forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = '✓ ' + msg;
    document.body.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), 3500);
  }

  function render() {
    if (!me) return signin();
    const m = location.hash.match(/^#\/reports\/([\w-]+)/);
    app.innerHTML = m ? detail(m[1]) : list();
    app.querySelector('#signout').addEventListener('click', () => {
      document.cookie = 'acme_user=; path=/; max-age=0';
      location.reload();
    });
    if (m) bindDetail(m[1]);
    else bindList();
  }
  window.addEventListener('hashchange', () => (render(), window.scrollTo(0, 0)));
  render();
})();
