/* Park+ redesign web app: Home → Vehicle activity → Trip details, and Lock / Unlock at the gate. */
(() => {
  'use strict';

  const NOW = DEMO_NOW;
  const DAY = 86400000;
  const view = document.getElementById('view');
  const device = document.getElementById('device');
  const tabbar = document.getElementById('tabbar');
  const sheetRoot = document.getElementById('sheet-root');
  const toastEl = document.getElementById('toast');

  /* ---------- State (kept between visits) ---------- */
  const KEY = 'parkplus:v1';
  const state = Object.assign({ locked: false, alert: true }, JSON.parse(localStorage.getItem(KEY) || '{}'));
  const save = () => localStorage.setItem(KEY, JSON.stringify({ locked: state.locked, alert: state.alert }));
  let filter = { kind: '7', from: null, to: null };

  const trips = [...TRIPS].sort((a, b) => b.exit - a.exit);

  /* ---------- Formatting ---------- */
  const icon = (id, cls = '') => `<svg class="i ${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const daysAgo = (d) => Math.round((startOfDay(NOW) - startOfDay(d)) / DAY);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const time = (d) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'am' : 'pm'}`;
  const short = (d) => `${d.getDate()} ${MON[d.getMonth()]}`;
  const date = (d) => `${WD[d.getDay()]}, ${short(d)}`;
  const rel = (d) => ({ 0: 'Today', 1: 'Yesterday' })[daysAgo(d)];
  const when = (d) => `${rel(d) || short(d)}, ${time(d)}`;
  const dur = (ms) => {
    const m = Math.round(ms / 60000), h = Math.floor(m / 60), r = m % 60;
    return h ? (r ? `${h} h ${r} m` : `${h} h`) : `${r} m`;
  };
  const backTime = (t) => (startOfDay(t.entry) - startOfDay(t.exit) ? `${time(t.entry)}, ${short(t.entry)}` : time(t.entry));
  const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  /* ---------- Shared pieces ---------- */
  const latest = trips[0];
  const lastEntry = trips.find((t) => t.entry);

  function statusChip() {
    if (state.locked) return '<span class="chip locked">Locked · exit blocked at gate</span>';
    if (latest.entry) return `<span class="chip in">Inside society · since ${daysAgo(latest.entry) ? when(latest.entry) : time(latest.entry)}</span>`;
    return `<span class="chip out">Outside since ${when(latest.exit)}</span>`;
  }
  const carTile = () => `<div class="car-tile ${state.locked ? 'is-locked' : ''}">${icon(state.locked ? 'lock' : 'car')}</div>`;
  const soon = (label) => `data-action="soon" data-label="${label}"`;

  /* ---------- Screens ---------- */
  function home() {
    const needs = [['tag', 'FASTag'], ['shield', 'Insurance'], ['file', 'Challan'], ['drop', 'Car spa']];
    return `
      <header class="header">
        <div class="logo" aria-hidden="true">P+</div>
        <div class="society"><small>Your society</small><strong>${SOCIETY.name}</strong></div>
        <button class="icon-btn" ${soon('Notifications')} aria-label="Notifications">${icon('bell')}</button>
        <button class="icon-btn" ${soon('Profile')} aria-label="Profile">${icon('user')}</button>
      </header>

      <section class="card car-card" aria-labelledby="plate">
        <h1 class="sr-only" tabindex="-1">Home</h1>
        <div class="car-top">
          <div><div class="plate" id="plate">${VEHICLE.plate}</div><div class="model">${VEHICLE.model} · ${VEHICLE.fastag}</div></div>
          ${carTile()}
        </div>
        ${statusChip()}
        <div class="divider"></div>
        <div class="moves">
          <div class="move"><small>${icon('in', 'ico-in')}Last entry</small><strong>${lastEntry ? when(lastEntry.entry) : '—'}</strong></div>
          <div class="move"><small>${icon('out', 'ico-out')}Last exit</small><strong>${when(latest.exit)}</strong></div>
        </div>
        <div class="actions">
          <a class="btn btn-primary" href="#/activity">View vehicle activity</a>
          ${state.locked
            ? '<button class="btn btn-outline" data-action="unlock">Unlock</button>'
            : '<button class="btn btn-outline" data-action="lock">Lock car</button>'}
        </div>
      </section>

      <section aria-labelledby="needs">
        <h2 class="section-title" id="needs">Your car needs</h2>
        <div class="tiles">
          ${needs.map(([ic, l]) => `<button class="tile" ${soon(l)}><span class="tile-ico">${icon(ic)}</span>${l}</button>`).join('')}
        </div>
      </section>

      <section class="card offer">
        <div><div class="eyebrow">Offer · IndianOil</div><strong>Save up to 2% on petrol</strong></div>
        <button class="link" ${soon('Offers')}>View</button>
      </section>`;
  }

  function range() {
    if (filter.kind === 'custom') return [startOfDay(filter.from), new Date(startOfDay(filter.to).getTime() + DAY)];
    const days = filter.kind === '30' ? 30 : 7;
    return [new Date(startOfDay(NOW).getTime() - (days - 1) * DAY), new Date(startOfDay(NOW).getTime() + DAY)];
  }

  function activity() {
    const [from, to] = range();
    const list = trips.filter((t) => t.exit >= from && t.exit < to);
    const groups = [];
    for (const t of list) {
      const key = isoDay(t.exit);
      const g = groups[groups.length - 1];
      if (g && g.key === key) g.items.push(t); else groups.push({ key, day: t.exit, items: [t] });
    }
    const summary = state.locked
      ? 'Guards will stop this car at the gate until you unlock it.'
      : latest.entry
        ? `Entered ${rel(latest.entry) ? rel(latest.entry).toLowerCase() : 'on ' + short(latest.entry)} at ${time(latest.entry)} after ${dur(latest.entry - latest.exit)} outside.`
        : `Left at ${when(latest.exit)} and hasn't come back yet.`;
    const pickLabel = filter.kind === 'custom' ? `${short(filter.from)} – ${short(filter.to)}` : 'Pick dates';

    const row = (t) => `
      <a class="trip" href="#/trip/${t.id}" aria-label="Left ${time(t.exit)}, ${t.entry ? 'back ' + backTime(t) + ', ' + dur(t.entry - t.exit) + ' out' : 'not back yet'}">
        <span class="trip-times">
          <span>${icon('out', 'ico-out')}Left ${time(t.exit)}</span>
          <span>${icon('in', 'ico-in')}${t.entry ? 'Back ' + backTime(t) : 'Not back yet'}</span>
        </span>
        <span class="dur">${t.entry ? dur(t.entry - t.exit) + ' out' : 'Outside'}</span>
        ${icon('chevron')}
      </a>`;

    return `
      <div class="topbar">
        <button class="icon-btn" data-action="back" aria-label="Back to Home">${icon('back')}</button>
        <h1 tabindex="-1">Vehicle activity</h1>
      </div>

      <section class="card veh">
        <div class="veh-top">
          ${carTile()}
          <div class="veh-id"><div class="plate">${VEHICLE.plate}</div><div class="model">${VEHICLE.model}</div></div>
          <button class="pill-btn" data-action="change">${icon('swap')}Change</button>
        </div>
        ${state.locked ? '<span class="chip locked">Locked · exit blocked at gate</span>' : latest.entry ? '<span class="chip in">Inside society now</span>' : '<span class="chip out">Outside now</span>'}
        <p>${summary}</p>
      </section>

      <div class="filters" role="group" aria-label="Date range">
        <button class="filter" data-action="filter" data-kind="7" aria-pressed="${filter.kind === '7'}">Last 7 days</button>
        <button class="filter" data-action="filter" data-kind="30" aria-pressed="${filter.kind === '30'}">30 days</button>
        <button class="filter" data-action="pick" aria-pressed="${filter.kind === 'custom'}">${icon('calendar')}${pickLabel}</button>
      </div>

      ${groups.length ? groups.map((g) => `
        <section class="day" aria-label="${date(g.day)}">
          <h2>${rel(g.day) ? rel(g.day) + ' · ' : ''}${date(g.day)}</h2>
          <div class="card trips">${g.items.map(row).join('')}</div>
        </section>`).join('') : `
        <div class="card empty"><strong>No trips in these dates</strong>Your car didn't pass the gate. Try a wider range.</div>`}

      ${state.locked
        ? `<div class="banner is-locked">${icon('lock')}<span>Your car is locked at the gate.</span><button class="btn" data-action="unlock">Unlock</button></div>`
        : `<div class="banner">${icon('alert')}<span>Don't recognise a trip?</span><button class="btn" data-action="lock">Lock car</button></div>`}`;
  }

  function trip(id) {
    const t = trips.find((x) => x.id === id);
    if (!t) {
      return `<div class="topbar"><button class="icon-btn" data-action="back" aria-label="Back">${icon('back')}</button><h1 tabindex="-1">Trip details</h1></div>
        <div class="card empty"><strong>This trip isn't in your log</strong><a class="link" href="#/activity">Open vehicle activity</a></div>`;
    }
    const out = t.entry ? `Out for ${dur(t.entry - t.exit)}` : `Outside for ${dur(NOW - t.exit)}`;
    const sub = t.entry ? `Left at ${time(t.exit)}, back at ${backTime(t)}` : `Left at ${time(t.exit)}, not back yet`;
    return `
      <div class="topbar">
        <button class="icon-btn" data-action="back" aria-label="Back to Vehicle activity">${icon('back')}</button>
        <h1 tabindex="-1">Trip details</h1>
      </div>

      <section class="card trip-head">
        <small>${date(t.exit)} · ${VEHICLE.plate}</small>
        <div class="big">${out}</div>
        <p>${sub}</p>
      </section>

      <section class="card timeline" aria-label="Gate events">
        <div class="tl">
          <span class="tl-dot out">${icon('out')}</span>
          <div class="tl-body"><strong>Exit <span>${time(t.exit)}</span></strong><small>${t.exitGate} · boom barrier opened</small></div>
        </div>
        ${t.entry ? `
        <div class="tl">
          <span class="tl-dot in">${icon('in')}</span>
          <div class="tl-body"><strong>Entry <span>${backTime(t)}</span></strong><small>${t.entryGate} · boom barrier opened</small></div>
        </div>` : ''}
      </section>

      <section class="card facts">
        <div class="fact">${icon('tag')}<span>Detected by</span><b>FASTag reader at gate</b></div>
        <div class="fact">${icon('pin')}<span>Society</span><b>${SOCIETY.name}</b></div>
        <div class="fact">${icon('car')}<span>Vehicle</span><b>${VEHICLE.model} · ${VEHICLE.plate}</b></div>
      </section>

      <button class="btn btn-outline btn-block" data-action="report" data-id="${t.id}">Report a wrong entry</button>
      <div class="center"><button class="link" data-action="share" data-id="${t.id}">${icon('share')}Share trip log</button></div>`;
  }

  /* ---------- Router ---------- */
  const DEPTH = { home: 0, activity: 1, trip: 2 };
  let current = null;
  let inAppNav = false;

  function parse() {
    const parts = location.hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'activity') return { name: 'activity' };
    if (parts[0] === 'trip') return { name: 'trip', id: parts[1] };
    return { name: 'home' };
  }

  function render(opts = {}) {
    const route = parse();
    const dir = current && DEPTH[route.name] < DEPTH[current.name] ? 'back' : 'forward';
    const changed = !current || current.name !== route.name || current.id !== route.id;
    const html = route.name === 'activity' ? activity() : route.name === 'trip' ? trip(route.id) : home();
    view.innerHTML = `<div class="screen ${changed && current ? 'enter-' + dir : ''}">${html}</div>`;
    const onHome = route.name === 'home';
    tabbar.hidden = !onHome;
    device.classList.toggle('has-tabbar', onHome);
    tabbar.querySelectorAll('[data-tab]').forEach((a) => {
      if (a.dataset.tab === route.name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (changed) {
      view.scrollTop = 0;
      if (current && !opts.keepFocus) view.querySelector('h1')?.focus({ preventScroll: true });
      document.title = `${{ home: 'Home', activity: 'Vehicle activity', trip: 'Trip details' }[route.name]} · Park+ redesign`;
    }
    current = route;
  }

  window.addEventListener('hashchange', () => { inAppNav = true; render(); });

  function goBack() {
    const parent = current.name === 'trip' ? '#/activity' : '#/';
    if (inAppNav && history.length > 1) history.back(); else location.replace(parent);
  }

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    toastEl.innerHTML = `${icon('check')}<span>${msg}</span>`;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3500);
  }

  /* ---------- Bottom sheets ---------- */
  let lastFocus = null;
  function openSheet(html, onMount) {
    lastFocus = document.activeElement;
    sheetRoot.className = '';
    sheetRoot.innerHTML = `<div class="scrim" data-action="close-sheet"></div>
      <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="handle" aria-hidden="true"></div>${html}</div>`;
    view.inert = true; tabbar.inert = true;
    const first = sheetRoot.querySelector('.sheet button, .sheet input');
    first?.focus();
    onMount?.(sheetRoot.querySelector('.sheet'));
  }
  function closeSheet() {
    if (!sheetRoot.firstChild) return;
    sheetRoot.className = 'closing';
    view.inert = false; tabbar.inert = false;
    setTimeout(() => { sheetRoot.innerHTML = ''; sheetRoot.className = ''; }, 200);
    lastFocus?.focus?.({ preventScroll: true });
  }

  function lockSheet() {
    openSheet(`
      <div class="sheet-ico red">${icon('lock')}</div>
      <h2 id="sheet-title">Lock ${VEHICLE.plate}?</h2>
      <p>Guards will stop this car at the gate and it can't leave ${SOCIETY.name} until you unlock it.</p>
      <label class="option">
        ${icon('bell')}
        <span class="option-text"><strong>Alert me on exit attempts</strong><small>Get a call if someone tries to leave</small></span>
        <input type="checkbox" class="switch" role="switch" id="alert-switch" ${state.alert ? 'checked' : ''}>
      </label>
      <div class="stack">
        <button class="btn btn-danger btn-block" data-action="confirm-lock">Lock car</button>
        <button class="btn btn-outline btn-block" data-action="close-sheet">Cancel</button>
      </div>`);
  }

  function unlockSheet() {
    openSheet(`
      <div class="sheet-ico green">${icon('unlock')}</div>
      <h2 id="sheet-title">Unlock ${VEHICLE.plate}?</h2>
      <p>The car will be free to leave through any gate. You can lock it again from Home.</p>
      <div class="stack">
        <button class="btn btn-primary btn-block" data-action="confirm-unlock">Unlock car</button>
        <button class="btn btn-outline btn-block" data-action="close-sheet">Keep locked</button>
      </div>`);
  }

  function pickSheet() {
    const [from, to] = range();
    const toDay = new Date(to.getTime() - DAY);
    openSheet(`
      <h2 id="sheet-title">Pick dates</h2>
      <p>Show trips that left the gate between these dates.</p>
      <form class="fields" id="date-form" novalidate>
        <div class="field"><label for="from">From</label><input type="date" id="from" value="${isoDay(from)}" max="${isoDay(NOW)}"></div>
        <div class="field"><label for="to">To</label><input type="date" id="to" value="${isoDay(toDay)}" max="${isoDay(NOW)}"></div>
        <div class="field-error" id="date-error" aria-live="polite"></div>
      </form>
      <div class="stack" style="margin-top:8px">
        <button class="btn btn-primary btn-block" type="submit" form="date-form">Show trips</button>
        <button class="btn btn-outline btn-block" data-action="close-sheet">Cancel</button>
      </div>`, (sheet) => {
      sheet.querySelector('#date-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const f = sheet.querySelector('#from').value, t = sheet.querySelector('#to').value;
        const err = sheet.querySelector('#date-error');
        if (!f || !t) { err.textContent = 'Choose both dates.'; return; }
        const a = new Date(f + 'T00:00'), b = new Date(t + 'T00:00');
        if (a > b) { err.textContent = 'The From date must be before the To date.'; return; }
        filter = { kind: 'custom', from: a, to: b };
        closeSheet(); render({ keepFocus: true });
      });
    });
  }

  function reportSheet(id) {
    const t = trips.find((x) => x.id === id);
    openSheet(`
      <h2 id="sheet-title">What's wrong with this trip?</h2>
      <p>Left ${time(t.exit)} on ${date(t.exit)}. The gate office checks the camera and replies in the app.</p>
      <form class="reasons" id="report-form" novalidate>
        <label class="reason"><input type="radio" name="r" value="not-me">I didn't make this trip</label>
        <label class="reason"><input type="radio" name="r" value="times">The times are wrong</label>
        <label class="reason"><input type="radio" name="r" value="car">It wasn't my car</label>
        <div class="field-error" id="report-error" aria-live="polite"></div>
      </form>
      <div class="stack" style="margin-top:8px">
        <button class="btn btn-primary btn-block" type="submit" form="report-form">Send report</button>
        <button class="btn btn-outline btn-block" data-action="close-sheet">Cancel</button>
      </div>`, (sheet) => {
      sheet.querySelector('#report-form').addEventListener('submit', (e) => {
        e.preventDefault();
        if (!sheet.querySelector('input[name="r"]:checked')) { sheet.querySelector('#report-error').textContent = 'Choose what is wrong.'; return; }
        closeSheet(); toast(`Report sent to the ${SOCIETY.name} gate office.`);
      });
    });
  }

  async function share(id) {
    const t = trips.find((x) => x.id === id);
    const text = `${VEHICLE.plate} · ${date(t.exit)}: left ${time(t.exit)}${t.entry ? `, back ${backTime(t)} (${dur(t.entry - t.exit)} out)` : ', not back yet'} · ${SOCIETY.name}`;
    try {
      if (navigator.share) { await navigator.share({ title: 'Trip log', text }); return; }
      await navigator.clipboard.writeText(text);
      toast('Trip copied. Paste it anywhere to share.');
    } catch (e) {
      if (e && e.name !== 'AbortError') toast("Couldn't share this trip. Try again.");
    }
  }

  /* ---------- Actions ---------- */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action], [data-soon]');
    if (!el) return;
    if (el.dataset.soon) { toast(`${el.dataset.soon} isn't part of this prototype.`); return; }
    switch (el.dataset.action) {
      case 'back': goBack(); break;
      case 'lock': lockSheet(); break;
      case 'unlock': unlockSheet(); break;
      case 'close-sheet': closeSheet(); break;
      case 'confirm-lock':
        state.locked = true;
        state.alert = document.getElementById('alert-switch').checked;
        save(); closeSheet(); render({ keepFocus: true });
        toast('Car locked. Gate guards have been told.');
        break;
      case 'confirm-unlock':
        state.locked = false; save(); closeSheet(); render({ keepFocus: true });
        toast('Car unlocked. It can leave through any gate.');
        break;
      case 'filter': filter = { kind: el.dataset.kind }; render({ keepFocus: true }); break;
      case 'pick': pickSheet(); break;
      case 'report': reportSheet(el.dataset.id); break;
      case 'share': share(el.dataset.id); break;
      case 'change': toast('Only one car is linked to this account.'); break;
      case 'soon': toast(`${el.dataset.label} isn't part of this prototype.`); break;
      case 'model': setModel(el.dataset.model); break;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!sheetRoot.firstChild) return;
    if (e.key === 'Escape') { closeSheet(); return; }
    if (e.key === 'Tab') { // keep focus inside the sheet
      const f = [...sheetRoot.querySelectorAll('.sheet button, .sheet input')].filter((x) => !x.disabled);
      if (!f.length) return;
      const [first, last] = [f[0], f[f.length - 1]];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Device preview (desktop only): iPhone 16 Pro or iPhone 16e ---------- */
  function setModel(model) {
    device.dataset.model = model;
    document.querySelectorAll('[data-action="model"]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.model === model));
    localStorage.setItem('parkplus:model', model);
  }
  setModel(new URLSearchParams(location.search).get('device') || localStorage.getItem('parkplus:model') || '16pro');

  document.querySelector('.statusbar-time').textContent = time(NOW).replace(/ [ap]m$/, '');

  render();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
