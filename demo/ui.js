// Shared helpers: escaping, money and date formats, status chips, toasts, sound and printing.
import { get } from './store.js';
import { icon } from './icons.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const num = (n) => Math.round(n).toLocaleString('en-US');
export const money = (n) => `${esc(get().settings.currency)} ${num(n)}`;
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Dates are stored as YYYY-MM-DD and read as local dates.
const parseDay = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); };
export const fmtDay = (iso, opts = {}) => parseDay(iso).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', ...opts });
export const fmtTs = (ts) => new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtTime = (ts) => new Date(ts).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
export function daysFromToday(iso) {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((parseDay(iso) - t) / 86400000);
}
export function whenText(iso) {
  const d = daysFromToday(iso);
  if (d === 0) return 'today';
  if (d === 1) return 'tomorrow';
  if (d === -1) return 'yesterday';
  return d > 0 ? `in ${d} days` : `${-d} days ago`;
}

const STATUS = {
  draft: ['Draft', 'chip-draft'],
  sent: ['Sent', 'chip-sent'],
  changes: ['Changes asked', 'chip-changes'],
  accepted: ['Accepted', 'chip-accepted'],
  declined: ['Declined', 'chip-declined'],
  expired: ['Expired', 'chip-expired'],
};
export const STATUS_NAMES = Object.fromEntries(Object.entries(STATUS).map(([k, v]) => [k, v[0]]));
export const statusChip = (s) => `<span class="chip ${STATUS[s][1]}">${STATUS[s][0]}</span>`;

// ---------- toasts ----------
export function toast(msg, kind = 'ok') {
  const box = $('#toasts');
  const t = document.createElement('div');
  t.className = `toast toast-${kind}`;
  t.innerHTML = `${icon(kind === 'info' ? 'message' : 'check')}<span>${esc(msg)}</span>`;
  box.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3400);
  setTimeout(() => t.remove(), 3800);
}

// ---------- sound ----------
// Sound starts only after someone turns it on, because browsers block audio before a tap.
let audio = null;
let soundOn = false;
export function toggleSound() {
  if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume();
  soundOn = !soundOn;
  if (soundOn) chime('on');
  return soundOn;
}
export function chime(kind = 'good') {
  if (!soundOn || !audio) return;
  const notes = { good: [659, 880, 1175], ask: [880, 660], on: [660, 990] }[kind] || [880];
  const t0 = audio.currentTime + 0.02;
  notes.forEach((f, i) => {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    const s = t0 + i * 0.15;
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.22, s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, s + 0.5);
    o.connect(g).connect(audio.destination);
    o.start(s);
    o.stop(s + 0.55);
  });
}
const soundInner = () => `${icon(soundOn ? 'soundOn' : 'soundOff')}<span>${soundOn ? 'Sound on' : 'Sound off'}</span>`;
export const soundButton = () => `<button type="button" class="btn btn-soft" data-sound aria-pressed="${soundOn}" title="Play a chime when a client answers">${soundInner()}</button>`;
export function wireSound(root) {
  $$('[data-sound]', root).forEach((b) => b.addEventListener('click', () => {
    const on = toggleSound();
    b.setAttribute('aria-pressed', on);
    b.innerHTML = soundInner();
    toast(on ? 'Sound is on for client replies' : 'Sound is off');
  }));
}

// Print only the given HTML, then put the page back.
export function printHtml(html, title) {
  const area = $('#print-area');
  area.innerHTML = html;
  document.body.classList.add('printing');
  const old = document.title;
  if (title) document.title = title;
  const done = () => { document.body.classList.remove('printing'); area.innerHTML = ''; document.title = old; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
  setTimeout(done, 1000);
}

export function backdropClose(d) {
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
}
