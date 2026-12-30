// Quote builder: client and event, dishes priced per guest, service charges, extras, discount and advance.
// The total updates on every change. A new quote is saved as soon as something is entered.
import { get, quote, quoteNo, createQuote, editQuote, sendQuote, setStatus, recordAdvance, undoAdvance, duplicateQuote, deleteQuote } from './store.js';
import { quoteTotals, shownStatus, validUntil, blankQuote, chargeQty, CATEGORIES, EVENT_TYPES, SLOTS } from './data.js';
import { esc, money, num, fmtTs, fmtTime, fmtDay, whenText, statusChip, toast, printHtml, $, $$ } from './ui.js';
import { quoteDoc } from './doc.js';
import { icon } from './icons.js';

let root = null;
let q = null;
const ui = { cat: 'all', dq: '', advOpen: false };

const clone = (x) => JSON.parse(JSON.stringify(x));
const FIELDS = {
  client: 'text', phone: 'text', eventType: 'text', date: 'text', slot: 'text', venue: 'text', note: 'text',
  guests: 'int', discount: 'int', taxRate: 'num', advancePct: 'pct', validDays: 'int',
};
const parse = (kind, v) => {
  if (kind === 'text') return v;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  if (kind === 'int') return Math.floor(n);
  if (kind === 'pct') return Math.min(100, n);
  return n;
};

// Apply a change to the open quote and save it. A new quote gets its number on the first change.
function change(fn) {
  if (!q.id) {
    fn(q);
    q = clone(createQuote(q));
    history.replaceState(null, '', `#/builder?id=${q.id}`);
  } else {
    const saved = editQuote(q.id, fn);
    if (!saved) return;
    q = clone(saved);
  }
  refresh();
}

// Keep keyboard focus on the same control when a part of the screen is drawn again.
function keepFocus(draw) {
  const key = document.activeElement?.dataset?.key;
  draw();
  if (key) root.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus();
}

// ---------- sections ----------
function eventHtml() {
  const opt = (list, v) => list.map((x) => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
  return `<div class="card-head"><h2>${icon('users')} Client and event</h2></div>
  <div class="form-grid">
    <label class="field span-2"><span>Client name</span><input data-field="client" data-key="f-client" id="f-client" type="text" placeholder="For example Nadia Rehman" autocomplete="off"></label>
    <label class="field"><span>Phone</span><input data-field="phone" data-key="f-phone" id="f-phone" type="tel" placeholder="0300-0000000" autocomplete="off"></label>
    <label class="field"><span>Event</span><select data-field="eventType" data-key="f-type" id="f-type">${opt(EVENT_TYPES, q.eventType)}</select></label>
    <label class="field"><span>Date</span><input data-field="date" data-key="f-date" id="f-date" type="date"></label>
    <label class="field"><span>Meal</span><select data-field="slot" data-key="f-slot" id="f-slot">${opt(SLOTS, q.slot)}</select></label>
    <label class="field span-2"><span>Venue</span><input data-field="venue" data-key="f-venue" id="f-venue" type="text" placeholder="Hall, home or office and area" autocomplete="off"></label>
    <div class="field guests-field span-2">
      <label for="f-guests">Guests</label>
      <div class="guests-row">
        <button type="button" class="btn btn-soft step" data-guests="-10" data-key="g-minus" aria-label="10 fewer guests">${icon('minus')}10</button>
        <input data-field="guests" data-key="f-guests" id="f-guests" type="number" min="0" step="1" inputmode="numeric">
        <button type="button" class="btn btn-soft step" data-guests="10" data-key="g-plus" aria-label="10 more guests">${icon('plus')}10</button>
      </div>
    </div>
  </div>`;
}

function dishMatches(d) {
  if (ui.cat !== 'all' && d.category !== ui.cat) return false;
  const s = ui.dq.trim().toLowerCase();
  return !s || d.name.toLowerCase().includes(s);
}

function menuHeadHtml() {
  const t = quoteTotals(q);
  return `<h2>${icon('menu')} Menu, priced per guest</h2><span class="head-figure"><strong>${money(t.perHead)}</strong> per guest · ${num(q.menu.length)} ${q.menu.length === 1 ? 'dish' : 'dishes'}</span>`;
}

function pickedHtml() {
  if (!q.menu.length) return '<p class="hint">No dishes yet. Tap a dish below to add it to the quote.</p>';
  return `<ul class="picked">${q.menu.map((m) => `<li><span>${esc(m.name)}</span><span class="muted">${money(m.price)}</span><button type="button" class="x-btn" data-remove-dish="${esc(m.id)}" data-key="rm-${esc(m.id)}" aria-label="Remove ${esc(m.name)}">${icon('x')}</button></li>`).join('')}</ul>`;
}

function dishGridHtml() {
  const list = get().dishes.filter(dishMatches);
  if (!list.length) return `<div class="empty small-empty">${icon('search')}<p class="muted">No dish matches "${esc(ui.dq)}". Add it in Menu and rates.</p></div>`;
  return list.map((d) => {
    const on = q.menu.some((m) => m.id === d.id);
    return `<button type="button" class="dish" data-dish="${esc(d.id)}" data-key="dish-${esc(d.id)}" aria-pressed="${on}">
      <span class="dish-top"><span class="dish-name">${esc(d.name)}</span><span class="dish-tick">${icon(on ? 'check' : 'plus')}</span></span>
      <span class="dish-meta"><span>${esc(d.category)}${d.veg ? ` · <span class="veg-tag">${icon('leaf')}veg</span>` : ''}</span><strong>${money(d.price)}</strong></span>
    </button>`;
  }).join('');
}

function menuHtml() {
  const cats = ['all', ...CATEGORIES.filter((c) => get().dishes.some((d) => d.category === c))];
  return `<div class="card-head" id="menu-head">${menuHeadHtml()}</div>
  <div id="picked">${pickedHtml()}</div>
  <div class="dish-tools">
    <label class="search">${icon('search')}<span class="sr-only">Search dishes</span><input id="dish-search" type="search" placeholder="Search dishes" autocomplete="off" value="${esc(ui.dq)}"></label>
    <div class="cat-chips" role="group" aria-label="Dish category">${cats.map((c) => `<button type="button" class="fchip" data-cat="${esc(c)}" aria-pressed="${ui.cat === c}">${c === 'all' ? 'All dishes' : esc(c)}</button>`).join('')}</div>
  </div>
  <div class="dish-grid" id="dish-grid">${dishGridHtml()}</div>
  <p class="hint">${icon('info')} A dish keeps the price it had when you added it, so changing the rate card later does not change quotes already made.</p>`;
}

function chargeRows() {
  const card = get().charges;
  const extra = q.charges.filter((c) => !card.some((x) => x.id === c.id));
  return [...card, ...extra].map((c) => {
    const inQ = q.charges.find((x) => x.id === c.id);
    return { ...(inQ || c), on: !!inQ };
  });
}
function chargeRule(c) {
  if (c.unit === 'head') return `${money(c.rate)} per guest`;
  if (c.unit === 'group') return `${money(c.rate)} each, 1 for every ${num(c.per)} guests`;
  return `${money(c.rate)} per event`;
}
function chargesHtml() {
  const t = quoteTotals(q);
  const rows = chargeRows();
  return `<div class="card-head"><h2>${icon('staff')} Service charges</h2><span class="head-figure"><strong>${money(t.service)}</strong></span></div>
  ${rows.length ? `<ul class="rate-rows">${rows.map((c) => {
    const qty = chargeQty(c, t.guests);
    return `<li class="${c.on ? 'on' : ''}">
      <label class="switch"><input type="checkbox" data-charge="${esc(c.id)}" data-key="ch-${esc(c.id)}" ${c.on ? 'checked' : ''}><span class="track" aria-hidden="true"></span><span class="sr-only">Include ${esc(c.name)}</span></label>
      <div class="rr-body"><strong>${esc(c.name)}</strong><span class="muted small">${chargeRule(c)}${c.unit === 'group' ? ` · ${num(qty)} needed for ${num(t.guests)} guests` : ''}</span></div>
      <span class="rr-amount">${c.on ? money(c.rate * qty) : '<span class="muted">Not included</span>'}</span>
    </li>`;
  }).join('')}</ul>` : '<p class="hint">No service charges in the rate card. Add them in Menu and rates.</p>'}`;
}

function extrasHtml() {
  const t = quoteTotals(q);
  const card = get().extras;
  const rows = [...card, ...q.extras.filter((x) => !card.some((c) => c.id === x.id))].map((x) => {
    const inQ = q.extras.find((e) => e.id === x.id);
    return { ...(inQ || x), qty: inQ ? inQ.qty : 0 };
  });
  return `<div class="card-head"><h2>${icon('spark')} Extras</h2><span class="head-figure"><strong>${money(t.extrasTotal)}</strong></span></div>
  ${rows.length ? `<ul class="rate-rows">${rows.map((x) => {
    const amount = x.unit === 'head' ? x.price * (x.qty > 0 ? t.guests : 0) : x.price * x.qty;
    const control = x.unit === 'head'
      ? `<label class="switch"><input type="checkbox" data-extra-toggle="${esc(x.id)}" data-key="ex-${esc(x.id)}" ${x.qty > 0 ? 'checked' : ''}><span class="track" aria-hidden="true"></span><span class="sr-only">Include ${esc(x.name)}</span></label>`
      : `<div class="stepper" role="group" aria-label="${esc(x.name)} quantity"><button type="button" data-extra="${esc(x.id)}" data-step="-1" data-key="exm-${esc(x.id)}" aria-label="One less" ${x.qty ? '' : 'disabled'}>${icon('minus')}</button><output>${num(x.qty)}</output><button type="button" data-extra="${esc(x.id)}" data-step="1" data-key="exp-${esc(x.id)}" aria-label="One more ${esc(x.name)}">${icon('plus')}</button></div>`;
    return `<li class="${x.qty > 0 ? 'on' : ''}">${control}
      <div class="rr-body"><strong>${esc(x.name)}</strong><span class="muted small">${money(x.price)} ${x.unit === 'head' ? 'per guest' : 'each'}</span></div>
      <span class="rr-amount">${x.qty > 0 ? money(amount) : '<span class="muted">Not added</span>'}</span>
    </li>`;
  }).join('')}</ul>` : '<p class="hint">No extras in the rate card yet.</p>'}`;
}

function termsHtml() {
  return `<div class="card-head"><h2>${icon('settings')} Discount, tax and advance</h2></div>
  <div class="form-grid">
    <label class="field"><span>Discount (${esc(get().settings.currency)})</span><input data-field="discount" data-key="f-discount" id="f-discount" type="number" min="0" step="500" inputmode="numeric"></label>
    <label class="field"><span>${esc(get().settings.taxLabel)} %</span><input data-field="taxRate" data-key="f-tax" id="f-tax" type="number" min="0" step="0.5" inputmode="decimal"></label>
    <label class="field"><span>Advance %</span><input data-field="advancePct" data-key="f-adv" id="f-adv" type="number" min="0" max="100" step="5" inputmode="numeric"></label>
    <label class="field"><span>Valid for (days)</span><input data-field="validDays" data-key="f-valid" id="f-valid" type="number" min="0" step="1" inputmode="numeric"></label>
    <label class="field span-4"><span>Note for the client</span><textarea data-field="note" data-key="f-note" id="f-note" rows="2" placeholder="For example: menu tasting before the event"></textarea></label>
  </div>
  <p class="hint">${icon('info')} Tax starts at 0 because the rate depends on your city and business. Enter the rate that applies to you.</p>`;
}

function summaryHtml() {
  const t = quoteTotals(q);
  const st = shownStatus(q);
  const line = (label, value, cls = '') => `<div class="sl ${cls}"><dt>${label}</dt><dd>${value}</dd></div>`;
  return `<div class="sum-head"><span>${q.id ? esc(quoteNo(q)) : 'New quote'}</span>${statusChip(st)}</div>
  <p class="sum-label">Quote total</p>
  <p class="sum-total" id="sum-total">${money(t.total)}</p>
  <p class="sum-per">${t.guests ? `${money(Math.round(t.perGuest))} per guest · ${num(t.guests)} guests` : '<span class="warn-text">Enter the guest count</span>'}</p>
  <dl class="sum-lines">
    ${line(`Food <span>${money(t.perHead)} × ${num(t.guests)}</span>`, money(t.food))}
    ${line(`Service charges <span>${num(t.charges.length)} ${t.charges.length === 1 ? 'item' : 'items'}</span>`, money(t.service))}
    ${line(`Extras <span>${num(t.extras.length)} ${t.extras.length === 1 ? 'item' : 'items'}</span>`, money(t.extrasTotal))}
    ${t.discount ? line('Discount', `- ${money(t.discount)}`) : ''}
    ${line(`${esc(get().settings.taxLabel)} <span>${Number(q.taxRate) || 0}%</span>`, money(t.tax))}
    ${line('Total', money(t.total), 'sl-total')}
    ${line(`Advance <span>${num(q.advancePct)}%</span>`, q.advance ? `${money(q.advance.amount)} <span class="ok-text">received</span>` : money(t.advanceDue), 'sl-adv')}
    ${line('Balance on the day', money(q.advance ? t.balance : t.total - t.advanceDue), 'sl-adv')}
  </dl>`;
}

function readyProblem() {
  if (!q.client.trim()) return 'Add the client name.';
  if (!q.guests) return 'Enter the guest count.';
  if (!q.menu.length) return 'Pick at least one dish.';
  return '';
}

function actionsHtml() {
  const st = shownStatus(q);
  const t = quoteTotals(q);
  const problem = readyProblem();
  const send = (label) => `<button type="button" class="btn btn-primary btn-block" id="send-quote" ${problem ? 'disabled' : ''}>${icon('send')}<span>${label}</span></button>${problem ? `<p class="hint">${problem}</p>` : ''}`;
  let main = '';
  if (st === 'draft') main = `<p class="act-note">Draft. The client sees it once you send it.</p>${send('Send to client')}`;
  if (st === 'sent') main = `<p class="act-note">Sent ${fmtTs(q.sentAt)}. Valid until ${fmtTs(validUntil(q))}.</p>
    <div class="btn-row"><button type="button" class="btn btn-ok" id="mark-accepted">${icon('check')}<span>Mark accepted</span></button><button type="button" class="btn btn-soft" id="mark-declined">${icon('x')}<span>Declined</span></button></div>`;
  if (st === 'expired') main = `<p class="act-note warn-box">The valid date passed on ${fmtTs(validUntil(q))}. Check the prices and send it again.</p>${send('Send again')}<button type="button" class="btn btn-soft btn-block" id="mark-declined">${icon('x')}<span>Mark declined</span></button>`;
  if (st === 'changes') main = `<div class="client-msg">${icon('message')}<div><strong>${esc(q.client || 'The client')} asked for changes</strong><p>${esc(q.clientMsg || 'No message.')}</p></div></div>${send('Send updated quote')}<button type="button" class="btn btn-soft btn-block" id="mark-declined">${icon('x')}<span>Mark declined</span></button>`;
  if (st === 'declined') main = `<p class="act-note">Declined ${fmtTs(q.decidedAt)}.</p><button type="button" class="btn btn-soft btn-block" id="reopen">${icon('undo')}<span>Reopen as draft</span></button>`;
  if (st === 'accepted') {
    if (q.advance) {
      main = `<div class="paid-box">${icon(q.advance.method === 'cash' ? 'cash' : 'bank')}<div><strong>Advance ${money(q.advance.amount)} received</strong><span>${q.advance.method === 'cash' ? 'Cash' : 'Bank transfer'}, ${fmtTs(q.advance.at)}. Balance ${money(t.balance)} on the event day.</span></div></div>
      <button type="button" class="btn-text" id="undo-advance">${icon('undo')}<span>Undo advance</span></button>`;
    } else if (ui.advOpen) {
      main = `<p class="act-note">Accepted ${fmtTs(q.decidedAt)}. How was the advance paid?</p>
      <label class="field"><span>Amount received (${esc(get().settings.currency)})</span><input id="adv-amount" type="number" min="0" step="500" value="${t.advanceDue}"></label>
      <div class="btn-row"><button type="button" class="btn btn-ok" id="adv-cash">${icon('cash')}<span>Cash</span></button><button type="button" class="btn btn-ok" id="adv-bank">${icon('bank')}<span>Bank transfer</span></button></div>
      <button type="button" class="btn-text" id="adv-cancel">Cancel</button>`;
    } else {
      main = `<p class="act-note">Accepted ${fmtTs(q.decidedAt)}. Event ${whenText(q.date)}.</p>
      <button type="button" class="btn btn-ok btn-block" id="advance-btn">${icon('cash')}<span>Advance received · ${money(t.advanceDue)}</span></button>`;
    }
  }
  const tools = q.id ? `<div class="tool-row">
    <a class="btn btn-soft" href="#/view?id=${q.id}" id="open-client">${icon('eye')}<span>Client view</span></a>
    <button type="button" class="btn btn-soft" id="print-quote">${icon('print')}<span>Print</span></button>
    <button type="button" class="btn btn-soft" id="dup-quote">${icon('copy')}<span>Copy</span></button>
    <button type="button" class="btn btn-soft btn-danger" id="del-quote" aria-label="Delete quote">${icon('trash')}</button>
  </div>` : '<p class="hint">It saves as soon as you type or pick something.</p>';
  return `<div class="card-head"><h2>Status</h2>${statusChip(st)}</div>${main}${tools}`;
}

function activityHtml() {
  if (!q.log.length) return '';
  return `<div class="card-head"><h2>Activity</h2></div><ol class="log">${q.log.slice().reverse().map((l) => `<li><span>${esc(l.text)}</span><time class="muted small">${fmtTime(l.at)}</time></li>`).join('')}</ol>`;
}

function mobileTotalHtml() {
  const t = quoteTotals(q);
  return `<div><strong>${money(t.total)}</strong><span>${t.guests ? `${money(Math.round(t.perGuest))} per guest · ${num(t.guests)} guests` : 'Enter the guest count'}</span></div><a class="btn btn-soft" href="#summary" id="jump-summary">Summary</a>`;
}

function headHtml() {
  const t = q.id ? `${esc(quoteNo(q))}${q.client ? ` · ${esc(q.client)}` : ''}` : 'New quote';
  const sub = q.id ? `${esc(q.eventType)} · ${fmtDay(q.date)} · saved ${fmtTime(q.updatedAt)}` : 'Fill in the event, pick dishes and charges. The total updates as you go.';
  return `<div><a class="back" href="#/quotes">${icon('back')}<span>All quotes</span></a><h1>${t}</h1><p class="muted" id="b-sub">${sub}</p></div>`;
}

// Put the quote values into the inputs, but never into the one being typed in.
function fillInputs() {
  $$('[data-field]', root).forEach((inp) => {
    if (inp === document.activeElement) return;
    const v = q[inp.dataset.field];
    inp.value = v ?? '';
  });
}

// Redraw everything that depends on the numbers or the status.
function refresh() {
  keepFocus(() => {
    $('#b-head', root).innerHTML = headHtml();
    $('#menu-head', root).innerHTML = menuHeadHtml();
    $('#picked', root).innerHTML = pickedHtml();
    $('#dish-grid', root).innerHTML = dishGridHtml();
    $('#sec-charges', root).innerHTML = chargesHtml();
    $('#sec-extras', root).innerHTML = extrasHtml();
    $('#summary', root).innerHTML = summaryHtml();
    $('#actions', root).innerHTML = actionsHtml();
    $('#activity', root).innerHTML = activityHtml();
    $('#activity', root).hidden = !q.log.length;
    $('#mobile-total', root).innerHTML = mobileTotalHtml();
  });
}

function toggleDish(id) {
  const d = get().dishes.find((x) => x.id === id);
  change((x) => {
    const i = x.menu.findIndex((m) => m.id === id);
    if (i >= 0) x.menu.splice(i, 1);
    else if (d) x.menu.push({ id: d.id, name: d.name, category: d.category, price: d.price, veg: d.veg });
  });
}

function wire() {
  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.field) {
      const field = t.dataset.field;
      const value = parse(FIELDS[field], t.value);
      change((x) => { x[field] = value; });
      return;
    }
    if (t.id === 'dish-search') { ui.dq = t.value; $('#dish-grid', root).innerHTML = dishGridHtml(); }
  });
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.charge) {
      const id = t.dataset.charge;
      const src = get().charges.find((c) => c.id === id) || q.charges.find((c) => c.id === id);
      change((x) => {
        x.charges = x.charges.filter((c) => c.id !== id);
        if (t.checked && src) x.charges.push({ ...src });
      });
    }
    if (t.dataset.extraToggle) setExtra(t.dataset.extraToggle, t.checked ? 1 : 0);
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button, a');
    if (!b) return;
    if (b.dataset.dish) return toggleDish(b.dataset.dish);
    if (b.dataset.removeDish) return toggleDish(b.dataset.removeDish);
    if (b.dataset.cat) {
      ui.cat = b.dataset.cat;
      $$('[data-cat]', root).forEach((c) => c.setAttribute('aria-pressed', c.dataset.cat === ui.cat));
      $('#dish-grid', root).innerHTML = dishGridHtml();
      return;
    }
    if (b.dataset.guests) {
      const g = Math.max(0, (Number(q.guests) || 0) + Number(b.dataset.guests));
      $('#f-guests', root).value = g;
      return change((x) => { x.guests = g; });
    }
    if (b.dataset.extra) {
      const cur = q.extras.find((x) => x.id === b.dataset.extra)?.qty || 0;
      return setExtra(b.dataset.extra, Math.max(0, cur + Number(b.dataset.step)));
    }
    switch (b.id) {
      case 'send-quote': { const again = q.status !== 'draft'; q = clone(sendQuote(q.id)); refresh(); toast(again ? 'Updated quote sent' : `${quoteNo(q)} sent to ${q.client}`); break; }
      case 'mark-accepted': q = clone(setStatus(q.id, 'accepted', 'Marked accepted')); refresh(); toast('Marked accepted'); break;
      case 'mark-declined': q = clone(setStatus(q.id, 'declined', 'Marked declined')); refresh(); toast('Marked declined'); break;
      case 'reopen': q = clone(setStatus(q.id, 'draft', 'Reopened as draft')); refresh(); break;
      case 'advance-btn': ui.advOpen = true; refresh(); $('#adv-amount', root)?.focus(); break;
      case 'adv-cancel': ui.advOpen = false; refresh(); break;
      case 'adv-cash':
      case 'adv-bank': {
        const amount = $('#adv-amount', root).value;
        ui.advOpen = false;
        q = clone(recordAdvance(q.id, b.id === 'adv-cash' ? 'cash' : 'bank', amount));
        refresh();
        toast(`Advance ${money(q.advance.amount)} recorded`);
        break;
      }
      case 'undo-advance': q = clone(undoAdvance(q.id)); refresh(); break;
      case 'print-quote': printHtml(quoteDoc(q), `${quoteNo(q)} ${q.client}`); break;
      case 'dup-quote': { const c = duplicateQuote(q.id); toast(`Copied to ${quoteNo(c)}`); location.hash = `#/builder?id=${c.id}`; break; }
      case 'del-quote':
        if (confirm(`Delete ${quoteNo(q)}? This cannot be undone.`)) { deleteQuote(q.id); toast('Quote deleted'); location.hash = '#/quotes'; }
        break;
      case 'jump-summary': e.preventDefault(); $('#summary', root).scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
      default:
    }
  });
}

function setExtra(id, qty) {
  const src = get().extras.find((x) => x.id === id) || q.extras.find((x) => x.id === id);
  change((x) => {
    x.extras = x.extras.filter((e) => e.id !== id);
    if (qty > 0 && src) x.extras.push({ id: src.id, name: src.name, unit: src.unit, price: src.price, qty });
  });
}

export default {
  mount(el, params) {
    root = el;
    ui.advOpen = false;
    const id = params.get('id');
    if (id) {
      const found = quote(id);
      if (!found) {
        el.innerHTML = `<div class="page"><div class="empty">${icon('quotes')}<h3>This quote is not here</h3><p class="muted">It may have been deleted, or the demo was reset.</p><div class="btn-row center"><a class="btn btn-soft" href="#/quotes">All quotes</a><a class="btn btn-primary" href="#/builder">${icon('plus')}<span>New quote</span></a></div></div></div>`;
        q = null;
        return;
      }
      q = clone(found);
    } else {
      q = blankQuote(get());
    }
    el.innerHTML = `<div class="page builder">
  <div class="page-head" id="b-head"></div>
  <div class="b-layout">
    <div class="b-main">
      <section class="card" id="sec-event">${eventHtml()}</section>
      <section class="card" id="sec-menu">${menuHtml()}</section>
      <section class="card" id="sec-charges"></section>
      <section class="card" id="sec-extras"></section>
      <section class="card" id="sec-terms">${termsHtml()}</section>
      <section class="card" id="activity"></section>
    </div>
    <aside class="b-side" aria-label="Quote summary">
      <section class="card summary" id="summary" tabindex="-1"></section>
      <section class="card" id="actions"></section>
    </aside>
  </div>
  <div class="mobile-total" id="mobile-total"></div>
</div>`;
    fillInputs();
    refresh();
    wire();
  },
  update(why, data) {
    if (!root || !q || data.local) return;
    if (why === 'rates' || why === 'settings') { refresh(); return; }
    if (!q.id || (data.id && data.id !== q.id)) return;
    const fresh = quote(q.id);
    if (!fresh) {
      root.innerHTML = `<div class="page"><div class="empty">${icon('trash')}<h3>This quote was deleted on another screen</h3><a class="btn btn-soft" href="#/quotes">All quotes</a></div></div>`;
      q = null;
      return;
    }
    q = clone(fresh);
    fillInputs();
    refresh();
  },
  unmount() { root = null; q = null; },
};
