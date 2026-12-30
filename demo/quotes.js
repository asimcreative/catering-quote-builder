// Quotes screen: every quote with its status, totals at a glance, search, filters and the events coming up.
import { get, quoteNo } from './store.js';
import { quoteTotals, shownStatus } from './data.js';
import { esc, money, num, fmtDay, fmtTs, whenText, daysFromToday, statusChip, STATUS_NAMES, soundButton, wireSound, $, $$ } from './ui.js';
import { icon } from './icons.js';

let root = null;
const ui = { q: '', status: 'all', sort: 'updated' };
let flashId = null;

const FILTERS = ['all', 'draft', 'sent', 'changes', 'accepted', 'declined', 'expired'];

function rows() {
  const now = Date.now();
  return get().quotes.map((q) => ({ q, t: quoteTotals(q), st: shownStatus(q, now) }));
}

function statsHtml(all) {
  const waiting = all.filter((r) => r.st === 'sent');
  const changes = all.filter((r) => r.st === 'changes' || r.st === 'expired');
  const booked = all.filter((r) => r.st === 'accepted' && daysFromToday(r.q.date) >= 0);
  const dueAdv = booked.filter((r) => !r.q.advance);
  const sumOf = (list, f) => list.reduce((n, r) => n + f(r), 0);
  const card = (label, value, sub, ic, tone) => `<div class="stat stat-${tone}"><span class="stat-ico">${icon(ic)}</span><div><span class="stat-label">${label}</span><strong>${value}</strong><span class="stat-sub">${sub}</span></div></div>`;
  return [
    card('Waiting for the client', num(waiting.length), `${money(sumOf(waiting, (r) => r.t.total))} in quotes sent`, 'send', 'blue'),
    card('Need your reply', num(changes.length), `${num(all.filter((r) => r.st === 'changes').length)} asked for changes, ${num(all.filter((r) => r.st === 'expired').length)} expired`, 'message', 'amber'),
    card('Booked events ahead', num(booked.length), `${money(sumOf(booked, (r) => r.t.total))} confirmed`, 'calendar', 'green'),
    card('Advance still due', money(sumOf(dueAdv, (r) => r.t.advanceDue)), `${num(dueAdv.length)} booked ${dueAdv.length === 1 ? 'event' : 'events'} without an advance`, 'cash', 'plain'),
  ].join('');
}

function matches(r) {
  if (ui.status !== 'all' && r.st !== ui.status) return false;
  const s = ui.q.trim().toLowerCase();
  if (!s) return true;
  return [r.q.client, r.q.phone, quoteNo(r.q), String(r.q.no), r.q.venue, r.q.eventType].some((v) => String(v || '').toLowerCase().includes(s));
}

const SORTS = {
  updated: (a, b) => b.q.updatedAt - a.q.updatedAt,
  event: (a, b) => a.q.date.localeCompare(b.q.date),
  total: (a, b) => b.t.total - a.t.total,
};

function statusLine(r) {
  const q = r.q;
  if (r.st === 'accepted') return q.advance ? `<span class="ok-text">${icon('check')} Advance ${money(q.advance.amount)} received</span>` : `<span class="warn-text">Advance ${money(r.t.advanceDue)} due</span>`;
  if (r.st === 'sent') return `Sent ${fmtTs(q.sentAt)}`;
  if (r.st === 'expired') return 'Past the valid date';
  if (r.st === 'changes') return 'Client wants changes';
  if (r.st === 'declined') return `Declined ${fmtTs(q.decidedAt)}`;
  return `Started ${fmtTs(q.createdAt)}`;
}

function tableHtml(all) {
  const list = all.filter(matches).sort(SORTS[ui.sort]);
  if (!list.length) {
    return `<div class="empty">${icon('search')}<h3>No quotes match</h3><p class="muted">Try another name or status, or start a new quote.</p><button type="button" class="btn btn-soft" id="clear-filters">Clear search and filters</button></div>`;
  }
  return `<table class="qtable">
  <thead><tr><th scope="col">Quote</th><th scope="col">Client</th><th scope="col">Event</th><th scope="col" class="num">Guests</th><th scope="col" class="num">Total</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Open</span></th></tr></thead>
  <tbody>${list.map((r) => {
    const q = r.q;
    const d = daysFromToday(q.date);
    return `<tr data-open="${q.id}" class="${q.id === flashId ? 'flash' : ''}">
      <td class="c-no"><strong>${esc(quoteNo(q))}</strong></td>
      <td class="c-client"><a href="#/builder?id=${q.id}" class="row-link">${esc(q.client || 'No name yet')}</a><span class="muted small">${esc(q.phone)}</span></td>
      <td class="c-event"><span>${esc(q.eventType)}</span><span class="muted small">${fmtDay(q.date, { weekday: undefined })} · <span class="${d >= 0 && d <= 7 && r.st === 'accepted' ? 'soon' : ''}">${whenText(q.date)}</span></span></td>
      <td class="num c-guests">${num(r.t.guests)}<span class="label-inline"> guests</span></td>
      <td class="num c-total"><strong>${money(r.t.total)}</strong><span class="muted small">${money(Math.round(r.t.perGuest))} / guest</span></td>
      <td class="c-status">${statusChip(r.st)}<span class="small muted">${statusLine(r)}</span></td>
      <td class="c-go">${icon('chevron')}</td>
    </tr>`;
  }).join('')}</tbody></table>`;
}

function upcomingHtml(all) {
  const list = all.filter((r) => r.st === 'accepted' && daysFromToday(r.q.date) >= 0).sort(SORTS.event).slice(0, 6);
  if (!list.length) return `<div class="empty small-empty">${icon('calendar')}<p class="muted">No booked events ahead. Accepted quotes show here.</p></div>`;
  return `<ul class="upcoming-list">${list.map((r) => {
    const q = r.q;
    const [y, m, d] = q.date.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return `<li><a href="#/builder?id=${q.id}" class="up-item">
      <span class="up-date"><b>${dt.getDate()}</b><span>${dt.toLocaleDateString('en-GB', { month: 'short' })}</span></span>
      <span class="up-body"><strong>${esc(q.client)}</strong><span class="muted small">${esc(q.eventType)} · ${num(r.t.guests)} guests · ${whenText(q.date)}</span>
      <span class="small">${q.advance ? `Balance ${money(r.t.balance)} on the day` : `<span class="warn-text">Advance ${money(r.t.advanceDue)} due</span>`}</span></span>
    </a></li>`;
  }).join('')}</ul>`;
}

function filtersHtml(all) {
  const count = (f) => (f === 'all' ? all.length : all.filter((r) => r.st === f).length);
  return FILTERS.map((f) => `<button type="button" class="fchip" data-filter="${f}" aria-pressed="${ui.status === f}">${f === 'all' ? 'All' : STATUS_NAMES[f]}<span>${count(f)}</span></button>`).join('');
}

function fill() {
  const all = rows();
  const waiting = all.filter((r) => r.st === 'sent').length;
  $('#q-sub', root).textContent = `${num(all.length)} quotes · ${num(waiting)} waiting for the client`;
  $('#stats', root).innerHTML = statsHtml(all);
  $('#filters', root).innerHTML = filtersHtml(all);
  $('#qlist', root).innerHTML = tableHtml(all);
  $('#upcoming', root).innerHTML = upcomingHtml(all);
}

export default {
  mount(el) {
    root = el;
    el.innerHTML = `<div class="page">
  <div class="page-head">
    <div><h1>Quotes</h1><p class="muted" id="q-sub"></p></div>
    <div class="head-actions">${soundButton()}<a class="btn btn-primary" href="#/builder">${icon('plus')}<span>New quote</span></a></div>
  </div>
  <section class="stats" id="stats" aria-label="Summary"></section>
  <div class="quotes-layout">
    <section class="card list-card" aria-labelledby="list-h">
      <h2 id="list-h" class="sr-only">All quotes</h2>
      <div class="list-tools">
        <label class="search">${icon('search')}<span class="sr-only">Search quotes</span><input id="q-search" type="search" placeholder="Search client, phone, quote no or venue" value="${esc(ui.q)}" autocomplete="off"></label>
        <label class="sort"><span>Sort</span><select id="q-sort"><option value="updated">Latest activity</option><option value="event">Event date</option><option value="total">Largest total</option></select></label>
      </div>
      <div class="filters" id="filters" role="group" aria-label="Filter by status"></div>
      <div id="qlist" class="qlist"></div>
    </section>
    <aside class="card upcoming" aria-labelledby="up-h">
      <div class="card-head"><h2 id="up-h">Coming up</h2><span class="muted small">Booked events</span></div>
      <div id="upcoming"></div>
    </aside>
  </div>
</div>`;
    $('#q-sort', el).value = ui.sort;
    wireSound(el);
    $('#q-search', el).addEventListener('input', (e) => { ui.q = e.target.value; $('#qlist', el).innerHTML = tableHtml(rows()); });
    $('#q-sort', el).addEventListener('change', (e) => { ui.sort = e.target.value; $('#qlist', el).innerHTML = tableHtml(rows()); });
    el.addEventListener('click', (e) => {
      const f = e.target.closest('[data-filter]');
      if (f) { ui.status = f.dataset.filter; fill(); return; }
      if (e.target.closest('#clear-filters')) { ui.q = ''; ui.status = 'all'; $('#q-search', el).value = ''; fill(); return; }
      const tr = e.target.closest('tr[data-open]');
      if (tr && !e.target.closest('a')) location.hash = `#/builder?id=${tr.dataset.open}`;
    });
    fill();
  },
  update(why, data) {
    if (!root) return;
    flashId = data.id && !data.local ? data.id : null;
    fill();
    if (flashId) setTimeout(() => { flashId = null; }, 100);
  },
  unmount() { root = null; },
};
