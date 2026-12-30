// Client view: the quote as the client sees it on their phone, with Accept and Ask for changes.
// In a real setup this page would be a private link sent to the client. Here it reads the same browser data.
import { get, quote, quoteNo, clientAccept, clientAskChanges } from './store.js';
import { quoteTotals, shownStatus, validUntil } from './data.js';
import { esc, money, num, fmtTs, fmtDay, statusChip, printHtml, toast, $ } from './ui.js';
import { quoteDoc } from './doc.js';
import { icon } from './icons.js';

let root = null;
let id = null;
const ui = { mode: 'idle', msg: '' };

function bannerHtml(q, st, t) {
  const s = get().settings;
  if (st === 'draft') return `<div class="banner banner-draft">${icon('info')}<div><strong>Preview only</strong><span>This quote is still a draft. The client can answer once it is sent.</span></div></div>`;
  if (st === 'sent') return `<div class="banner banner-sent">${icon('send')}<div><strong>${esc(s.business)} sent you this quote</strong><span>Please check the menu and price. It is valid until ${fmtTs(validUntil(q))}.</span></div></div>`;
  if (st === 'expired') return `<div class="banner banner-warn">${icon('clock')}<div><strong>This quote passed its valid date</strong><span>Prices may have changed. Ask for an updated quote.</span></div></div>`;
  if (st === 'changes') return `<div class="banner banner-warn">${icon('message')}<div><strong>You asked for changes</strong><span>"${esc(q.clientMsg)}" ${esc(s.business)} will send an updated quote.</span></div></div>`;
  if (st === 'accepted') return `<div class="banner banner-ok" id="accepted-banner">${icon('check')}<div><strong>Quote accepted ${fmtTs(q.decidedAt)}</strong><span>${q.advance ? `Advance ${money(q.advance.amount)} received. Balance ${money(t.balance)} on the event day.` : `Pay the advance of ${money(t.advanceDue)} in cash or by bank transfer to confirm the date.`}</span></div></div>`;
  return `<div class="banner banner-draft">${icon('x')}<div><strong>This quote was declined</strong><span>Call ${esc(s.phone)} if you want a new one.</span></div></div>`;
}

function answerHtml(q, st, t) {
  if (st === 'sent' || st === 'expired') {
    if (ui.mode === 'confirm') {
      return `<div class="answer-box"><p><strong>Accept ${money(t.total)}</strong> for ${num(t.guests)} guests on ${fmtDay(q.date)}?</p><p class="muted small">The advance of ${money(t.advanceDue)} confirms the date.</p>
      <div class="btn-row"><button type="button" class="btn btn-ok btn-lg" id="confirm-accept">${icon('check')}<span>Yes, accept</span></button><button type="button" class="btn btn-soft btn-lg" id="cancel-answer">Cancel</button></div></div>`;
    }
    if (ui.mode === 'changes') {
      return `<div class="answer-box"><label class="field"><span>What would you like to change?</span><textarea id="change-msg" rows="3" placeholder="For example: 250 guests instead of 300, and add a tea stall">${esc(ui.msg)}</textarea></label>
      <div class="btn-row"><button type="button" class="btn btn-primary btn-lg" id="send-changes">${icon('send')}<span>Send</span></button><button type="button" class="btn btn-soft btn-lg" id="cancel-answer">Cancel</button></div></div>`;
    }
    return `<div class="answer-box">
      ${st === 'sent' ? `<button type="button" class="btn btn-ok btn-lg btn-block" id="accept">${icon('check')}<span>Accept quote</span></button>` : ''}
      <button type="button" class="btn btn-soft btn-lg btn-block" id="ask-changes">${icon('message')}<span>Ask for changes</span></button>
    </div>`;
  }
  return '';
}

function sideHtml(q, st, t) {
  return `<div class="card client-sum">
    <div class="sum-head"><span>${esc(quoteNo(q))}</span>${statusChip(st)}</div>
    <p class="sum-label">Total for ${num(t.guests)} guests</p>
    <p class="sum-total" id="client-total">${money(t.total)}</p>
    <p class="sum-per">${money(Math.round(t.perGuest))} per guest</p>
    <dl class="sum-lines">
      <div class="sl"><dt>Event</dt><dd>${esc(q.eventType)}</dd></div>
      <div class="sl"><dt>Date</dt><dd>${fmtDay(q.date)}</dd></div>
      <div class="sl sl-adv"><dt>Advance <span>${num(q.advancePct)}%</span></dt><dd>${money(q.advance ? q.advance.amount : t.advanceDue)}</dd></div>
    </dl>
    ${answerHtml(q, st, t)}
    <button type="button" class="btn-text print-btn" id="print-client">${icon('print')}<span>Print or save as PDF</span></button>
  </div>`;
}

function pickerHtml() {
  const list = get().quotes.filter((q) => q.status !== 'draft').sort((a, b) => b.updatedAt - a.updatedAt);
  return `<div class="page"><div class="page-head"><div><h1>Client view</h1><p class="muted">Pick a quote to see it the way the client sees it.</p></div></div>
  <div class="card"><ul class="pick-list">${list.map((q) => `<li><a href="#/view?id=${q.id}"><strong>${esc(quoteNo(q))} · ${esc(q.client)}</strong><span class="muted small">${esc(q.eventType)} · ${fmtDay(q.date)}</span>${statusChip(shownStatus(q))}</a></li>`).join('') || '<li class="muted">No sent quotes yet.</li>'}</ul></div></div>`;
}

function render() {
  const q = id && quote(id);
  if (!q) { root.innerHTML = pickerHtml(); return; }
  const st = shownStatus(q);
  const t = quoteTotals(q);
  const focusMsg = document.activeElement?.id === 'change-msg';
  root.innerHTML = `<div class="page client-page">
    <p class="staff-strip">${icon('eye')}<span>What the client sees for ${esc(quoteNo(q))}.</span><a href="#/builder?id=${q.id}">Open in the builder</a></p>
    ${bannerHtml(q, st, t)}
    <div class="client-layout">
      <div class="doc-wrap">${quoteDoc(q)}</div>
      <aside class="client-side">${sideHtml(q, st, t)}</aside>
    </div>
  </div>`;
  if (focusMsg) { const m = $('#change-msg', root); m.focus(); m.setSelectionRange(m.value.length, m.value.length); }
}

export default {
  mount(el, params) {
    root = el;
    id = params.get('id');
    ui.mode = 'idle';
    ui.msg = '';
    render();
    el.addEventListener('input', (e) => { if (e.target.id === 'change-msg') ui.msg = e.target.value; });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const q = quote(id);
      switch (b.id) {
        case 'accept': ui.mode = 'confirm'; render(); $('#confirm-accept', root)?.focus(); break;
        case 'ask-changes': ui.mode = 'changes'; render(); $('#change-msg', root)?.focus(); break;
        case 'cancel-answer': ui.mode = 'idle'; render(); break;
        case 'confirm-accept': ui.mode = 'idle'; clientAccept(id); render(); toast('Thank you. The caterer can see your answer now.'); $('#accepted-banner', root)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); break;
        case 'send-changes':
          if (!ui.msg.trim()) { toast('Write what you would like to change', 'info'); $('#change-msg', root)?.focus(); break; }
          clientAskChanges(id, ui.msg); ui.mode = 'idle'; ui.msg = ''; render(); toast('Sent. The caterer will reply with an updated quote.');
          break;
        case 'print-client': if (q) printHtml(quoteDoc(q), `${quoteNo(q)} ${q.client}`); break;
        default:
      }
    });
  },
  update() { if (root) render(); },
  unmount() { root = null; },
};
