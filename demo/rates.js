// Menu and rates: dishes priced per guest, service charges, extras and the business settings.
import { get, saveRate, deleteRate, saveSettings } from './store.js';
import { CATEGORIES, CHARGE_UNITS, EXTRA_UNITS } from './data.js';
import { esc, money, num, toast, backdropClose, $, $$ } from './ui.js';
import { icon } from './icons.js';

let root = null;
const ui = { dq: '' };
const KIND_NAME = { dish: 'dish', charge: 'service charge', extra: 'extra' };

function chargeRule(c) {
  if (c.unit === 'head') return 'per guest';
  if (c.unit === 'group') return `each, 1 for every ${num(c.per)} guests`;
  return 'per event';
}

const rowActions = (kind, x) => `<div class="row-actions">
  <button type="button" class="icon-btn" data-edit="${kind}:${esc(x.id)}" aria-label="Edit ${esc(x.name)}">${icon('edit')}</button>
  <button type="button" class="icon-btn danger" data-del="${kind}:${esc(x.id)}" aria-label="Remove ${esc(x.name)}">${icon('trash')}</button>
</div>`;

function dishesHtml() {
  const s = ui.dq.trim().toLowerCase();
  const dishes = get().dishes.filter((d) => !s || d.name.toLowerCase().includes(s) || d.category.toLowerCase().includes(s));
  const cats = [...CATEGORIES, ...new Set(dishes.map((d) => d.category).filter((c) => !CATEGORIES.includes(c)))];
  const groups = cats.map((c) => [c, dishes.filter((d) => d.category === c)]).filter(([, l]) => l.length);
  if (!groups.length) return `<div class="empty small-empty">${icon('search')}<p class="muted">No dish matches. Add it with New dish.</p></div>`;
  return groups.map(([c, list]) => `<div class="rate-group"><h3>${esc(c)} <span class="count">${list.length}</span></h3>
    <ul class="rate-list">${list.map((d) => `<li data-row="dish:${esc(d.id)}"><div class="rl-body"><strong>${esc(d.name)}</strong>${d.veg ? `<span class="veg-tag">${icon('leaf')}veg</span>` : ''}</div><span class="rl-price">${money(d.price)} <span class="muted small">/ guest</span></span>${rowActions('dish', d)}</li>`).join('')}</ul></div>`).join('');
}

function chargesHtml() {
  const list = get().charges;
  if (!list.length) return '<p class="hint">No service charges yet.</p>';
  return `<ul class="rate-list">${list.map((c) => `<li data-row="charge:${esc(c.id)}"><div class="rl-body"><strong>${esc(c.name)}</strong><span class="muted small">${chargeRule(c)}</span></div><span class="rl-price">${money(c.rate)}</span>${rowActions('charge', c)}</li>`).join('')}</ul>`;
}

function extrasHtml() {
  const list = get().extras;
  if (!list.length) return '<p class="hint">No extras yet.</p>';
  return `<ul class="rate-list">${list.map((x) => `<li data-row="extra:${esc(x.id)}"><div class="rl-body"><strong>${esc(x.name)}</strong><span class="muted small">${EXTRA_UNITS[x.unit]}</span></div><span class="rl-price">${money(x.price)}</span>${rowActions('extra', x)}</li>`).join('')}</ul>`;
}

function settingsHtml() {
  const s = get().settings;
  return `<form id="settings-form" class="form-grid two">
    <label class="field span-2"><span>Business name</span><input name="business" value="${esc(s.business)}" required></label>
    <label class="field"><span>Phone on quotes</span><input name="phone" value="${esc(s.phone)}"></label>
    <label class="field"><span>Currency</span><input name="currency" value="${esc(s.currency)}" required maxlength="6"></label>
    <label class="field"><span>Tax name</span><input name="taxLabel" value="${esc(s.taxLabel)}"></label>
    <label class="field"><span>Tax % for new quotes</span><input name="taxRate" type="number" min="0" step="0.5" value="${s.taxRate}"></label>
    <label class="field"><span>Advance % for new quotes</span><input name="advancePct" type="number" min="0" max="100" step="5" value="${s.advancePct}"></label>
    <label class="field"><span>Quotes valid for (days)</span><input name="validDays" type="number" min="0" step="1" value="${s.validDays}"></label>
    <label class="field span-2"><span>Terms printed on every quote</span><textarea name="terms" rows="4">${esc(s.terms)}</textarea></label>
    <p class="hint span-2">${icon('info')} The demo starts with 0% tax because tax rules differ by city and business. Check the rate that applies to you.</p>
    <div class="span-2"><button type="submit" class="btn btn-primary" id="save-settings">${icon('check')}<span>Save settings</span></button></div>
  </form>`;
}

function fill() {
  $('#dish-list', root).innerHTML = dishesHtml();
  $('#dish-count', root).textContent = `${get().dishes.length} dishes`;
  $('#charge-list', root).innerHTML = chargesHtml();
  $('#extra-list', root).innerHTML = extrasHtml();
}

// ---------- add and edit dialog ----------
function openEditor(kind, id) {
  const list = { dish: get().dishes, charge: get().charges, extra: get().extras }[kind];
  const x = id ? list.find((i) => i.id === id) : null;
  const d = $('#rate-dialog', root);
  const opts = (map, v) => Object.entries(map).map(([k, label]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(label)}</option>`).join('');
  let fields = `<label class="field"><span>Name</span><input name="name" required value="${esc(x?.name || '')}" autocomplete="off"></label>`;
  if (kind === 'dish') {
    fields += `<label class="field"><span>Category</span><select name="category">${CATEGORIES.map((c) => `<option${c === (x?.category || 'Main course') ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label class="field"><span>Price per guest (${esc(get().settings.currency)})</span><input name="price" id="edit-price" type="number" min="0" step="10" required value="${x?.price ?? ''}"></label>
      <label class="check"><input type="checkbox" name="veg" ${x?.veg ? 'checked' : ''}><span>Vegetarian</span></label>`;
  }
  if (kind === 'charge') {
    fields += `<label class="field"><span>How it is charged</span><select name="unit" id="edit-unit">${opts(CHARGE_UNITS, x?.unit || 'head')}</select></label>
      <label class="field"><span>Rate (${esc(get().settings.currency)})</span><input name="rate" id="edit-price" type="number" min="0" step="10" required value="${x?.rate ?? ''}"></label>
      <label class="field" id="per-field"><span>One for every how many guests</span><input name="per" type="number" min="1" step="1" value="${x?.per || 25}"></label>`;
  }
  if (kind === 'extra') {
    fields += `<label class="field"><span>How it is charged</span><select name="unit">${opts(EXTRA_UNITS, x?.unit || 'each')}</select></label>
      <label class="field"><span>Price (${esc(get().settings.currency)})</span><input name="price" id="edit-price" type="number" min="0" step="10" required value="${x?.price ?? ''}"></label>`;
  }
  d.innerHTML = `<form method="dialog" class="dialog-form" id="rate-form">
    <div class="dialog-head"><h2>${x ? 'Edit' : 'New'} ${KIND_NAME[kind]}</h2><button type="button" class="icon-btn" data-close aria-label="Close">${icon('x')}</button></div>
    ${fields}
    ${x ? '<p class="hint">Quotes already made keep the old price. New quotes use this one.</p>' : ''}
    <div class="btn-row end"><button type="button" class="btn btn-soft" data-close>Cancel</button><button type="submit" class="btn btn-primary" id="save-rate">${icon('check')}<span>Save</span></button></div>
  </form>`;
  const showPer = () => { const pf = $('#per-field', d); if (pf) pf.hidden = $('#edit-unit', d).value !== 'group'; };
  if (kind === 'charge') { showPer(); $('#edit-unit', d).addEventListener('change', showPer); }
  $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => d.close()));
  $('#rate-form', d).addEventListener('submit', (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get('name') || '').trim();
    if (!name) return;
    const n = (k) => Math.max(0, Math.round(Number(f.get(k)) || 0));
    let data = { name };
    if (kind === 'dish') data = { ...data, category: f.get('category'), price: n('price'), veg: f.get('veg') === 'on' };
    if (kind === 'charge') data = { ...data, unit: f.get('unit'), rate: n('rate'), per: Math.max(1, n('per')) };
    if (kind === 'extra') data = { ...data, unit: f.get('unit'), price: n('price') };
    if (x) data.id = x.id;
    saveRate(kind, data);
    d.close();
    toast(`${name} saved`);
  });
  d.showModal();
  const focusEl = id ? $('#edit-price', d) : $('[name="name"]', d);
  focusEl?.focus();
  focusEl?.select?.();
}

export default {
  mount(el) {
    root = el;
    el.innerHTML = `<div class="page">
  <div class="page-head">
    <div><h1>Menu and rates</h1><p class="muted">Your rate card. New items added to a quote take these prices.</p></div>
  </div>
  <div class="rates-layout">
    <section class="card" aria-labelledby="dish-h">
      <div class="card-head"><h2 id="dish-h">${icon('menu')} Dishes <span class="count" id="dish-count"></span></h2><button type="button" class="btn btn-primary" data-new="dish">${icon('plus')}<span>New dish</span></button></div>
      <label class="search">${icon('search')}<span class="sr-only">Search dishes</span><input id="rate-search" type="search" placeholder="Search dishes or categories" autocomplete="off"></label>
      <div id="dish-list"></div>
    </section>
    <div class="rates-side">
      <section class="card" aria-labelledby="ch-h">
        <div class="card-head"><h2 id="ch-h">${icon('staff')} Service charges</h2><button type="button" class="btn btn-soft" data-new="charge">${icon('plus')}<span>Add</span></button></div>
        <div id="charge-list"></div>
      </section>
      <section class="card" aria-labelledby="ex-h">
        <div class="card-head"><h2 id="ex-h">${icon('spark')} Extras</h2><button type="button" class="btn btn-soft" data-new="extra">${icon('plus')}<span>Add</span></button></div>
        <div id="extra-list"></div>
      </section>
      <section class="card" aria-labelledby="set-h">
        <div class="card-head"><h2 id="set-h">${icon('settings')} Settings</h2></div>
        <div id="settings-box">${settingsHtml()}</div>
      </section>
    </div>
  </div>
  <dialog id="rate-dialog" class="dialog" aria-label="Edit rate"></dialog>
</div>`;
    backdropClose($('#rate-dialog', el));
    $('#rate-search', el).addEventListener('input', (e) => { ui.dq = e.target.value; $('#dish-list', el).innerHTML = dishesHtml(); });
    el.addEventListener('submit', (e) => {
      if (e.target.id !== 'settings-form') return;
      e.preventDefault();
      const f = new FormData(e.target);
      const n = (k, max = Infinity) => Math.min(max, Math.max(0, Number(f.get(k)) || 0));
      saveSettings({
        business: String(f.get('business')).trim() || 'My catering', phone: String(f.get('phone')).trim(), currency: String(f.get('currency')).trim() || 'Rs',
        taxLabel: String(f.get('taxLabel')).trim() || 'Tax', taxRate: n('taxRate'), advancePct: n('advancePct', 100), validDays: Math.floor(n('validDays')), terms: String(f.get('terms')).trim(),
      });
      toast('Settings saved. New quotes use them.');
      fill();
    });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.new) return openEditor(b.dataset.new);
      if (b.dataset.edit) { const [k, i] = b.dataset.edit.split(':'); return openEditor(k, i); }
      if (b.dataset.del) {
        const [k, i] = b.dataset.del.split(':');
        const list = { dish: get().dishes, charge: get().charges, extra: get().extras }[k];
        const x = list.find((r) => r.id === i);
        if (x && confirm(`Remove ${x.name} from the rate card? Quotes already made keep it.`)) { deleteRate(k, i); toast(`${x.name} removed`); }
      }
    });
    ui.dq = '';
    fill();
  },
  update(why) {
    if (!root) return;
    fill();
    if (why === 'settings' && !root.contains(document.activeElement)) $('#settings-box', root).innerHTML = settingsHtml();
  },
  unmount() { root = null; },
};
