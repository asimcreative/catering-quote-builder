// State, saving and live sync. Every screen reads from here and changes data through the actions below.
// Data is saved to localStorage. Other screens open in the same browser hear about each change
// through BroadcastChannel and the storage event, then read the saved data again.
import { sampleState, quoteTotals } from './data.js';

const KEY = 'catering-quote-builder:v1';
const channel = 'BroadcastChannel' in window ? new BroadcastChannel('catering-quote-builder') : null;
const listeners = new Set();
let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.version === 1 && Array.isArray(s.quotes)) return s;
  } catch { /* fall through to fresh sample data */ }
  const fresh = sampleState();
  localStorage.setItem(KEY, JSON.stringify(fresh));
  return fresh;
}

export const get = () => state;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const notify = (why, data) => listeners.forEach((fn) => fn(why, data));

function commit(why, data = {}) {
  localStorage.setItem(KEY, JSON.stringify(state));
  channel?.postMessage({ why, data, at: Date.now() });
  notify(why, { ...data, local: true });
}
function reloadFromStorage(why, data) {
  state = load();
  notify(why || 'sync', { ...(data || {}), local: false });
}
channel?.addEventListener('message', (e) => reloadFromStorage(e.data?.why, e.data?.data));
window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) reloadFromStorage('sync'); });

export function resetDemo() {
  state = sampleState();
  commit('reset');
}

// Read the latest saved data before each change, so two screens never overwrite each other.
const pull = () => { state = load(); };
const log = (q, text) => { q.log.push({ at: Date.now(), text }); q.updatedAt = Date.now(); };

// ---------- lookups ----------
export const quote = (id) => state.quotes.find((q) => q.id === id);
export const quoteNo = (q) => `Q-${q.no}`;

// ---------- quotes ----------
// Saves a quote made in the builder for the first time and gives it the next number.
export function createQuote(draft) {
  pull();
  const q = JSON.parse(JSON.stringify(draft));
  q.no = state.nextNo++;
  q.id = `q${q.no}`;
  q.createdAt = Date.now();
  q.log = [{ at: q.createdAt, text: 'Quote created' }];
  q.updatedAt = q.createdAt;
  state.quotes.push(q);
  commit('quote', { id: q.id });
  return q;
}

// Change a quote with a function, for example (q) => { q.guests = 250; }.
export function editQuote(id, change, why = 'quote') {
  pull();
  const q = quote(id);
  if (!q) return null;
  change(q);
  q.updatedAt = Date.now();
  commit(why, { id });
  return q;
}

export function sendQuote(id) {
  return editQuote(id, (q) => {
    const again = q.sentAt && q.status !== 'draft';
    q.status = 'sent';
    q.sentAt = Date.now();
    q.decidedAt = null;
    log(q, again ? 'Updated quote sent to client' : 'Sent to client');
  }, 'status');
}

export function setStatus(id, status, text) {
  return editQuote(id, (q) => {
    q.status = status;
    q.decidedAt = status === 'draft' ? null : Date.now();
    if (status === 'draft') q.sentAt = null;
    log(q, text);
  }, 'status');
}

// Client actions come from the client's own screen.
export function clientAccept(id) {
  const q = editQuote(id, (x) => { x.status = 'accepted'; x.decidedAt = Date.now(); x.clientMsg = ''; log(x, 'Client accepted'); }, 'client-accept');
  return q;
}
export function clientAskChanges(id, msg) {
  return editQuote(id, (x) => { x.status = 'changes'; x.decidedAt = Date.now(); x.clientMsg = msg.trim(); log(x, 'Client asked for changes'); }, 'client-changes');
}

// "Paid" here only records an advance received in cash or by bank transfer.
export function recordAdvance(id, method, amount) {
  return editQuote(id, (q) => {
    const due = quoteTotals(q).advanceDue;
    const value = Math.max(0, Math.round(Number(amount) || due));
    q.advance = { amount: value, method, at: Date.now() };
    log(q, `Advance received (${method === 'cash' ? 'cash' : 'bank transfer'})`);
  }, 'advance');
}
export function undoAdvance(id) {
  return editQuote(id, (q) => { q.advance = null; log(q, 'Advance entry removed'); }, 'advance');
}

export function duplicateQuote(id) {
  pull();
  const src = quote(id);
  if (!src) return null;
  const copy = JSON.parse(JSON.stringify(src));
  Object.assign(copy, { status: 'draft', sentAt: null, decidedAt: null, clientMsg: '', advance: null, taxRate: state.settings.taxRate, advancePct: state.settings.advancePct, validDays: state.settings.validDays });
  copy.log = [];
  const q = createQuote(copy);
  editQuote(q.id, (x) => { x.log = [{ at: Date.now(), text: `Copied from ${quoteNo(src)}` }]; });
  return q;
}

export function deleteQuote(id) {
  pull();
  state.quotes = state.quotes.filter((q) => q.id !== id);
  commit('quote-delete', { id });
}

// ---------- menu, rates and settings ----------
const LISTS = { dish: 'dishes', charge: 'charges', extra: 'extras' };
export function saveRate(kind, data) {
  pull();
  const list = state[LISTS[kind]];
  const existing = data.id && list.find((x) => x.id === data.id);
  if (existing) Object.assign(existing, data);
  else list.push({ ...data, id: kind[0] + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) });
  commit('rates');
}
export function deleteRate(kind, id) {
  pull();
  state[LISTS[kind]] = state[LISTS[kind]].filter((x) => x.id !== id);
  commit('rates');
}
export function saveSettings(data) {
  pull();
  Object.assign(state.settings, data);
  commit('settings');
}
