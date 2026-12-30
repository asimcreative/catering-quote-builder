// The quote document. The client screen shows it and the Print buttons print it, so both always match.
import { get, quoteNo } from './store.js';
import { quoteTotals, validUntil, CATEGORIES } from './data.js';
import { esc, money, num, fmtDay, fmtTs } from './ui.js';
import { icon } from './icons.js';

const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

export function chargeDetail(c, t) {
  if (c.unit === 'head') return `${num(t.guests)} guests × ${money(c.rate)}`;
  if (c.unit === 'group') return `${num(c.qty)} × ${money(c.rate)}, 1 for every ${num(c.per)} guests`;
  return 'Flat charge';
}
export function extraDetail(x, t) {
  if (x.unit === 'head') return `${num(t.guests)} guests × ${money(x.price)}`;
  return `${num(x.count)} × ${money(x.price)}`;
}

export function quoteDoc(q) {
  const s = get().settings;
  const t = quoteTotals(q);
  const until = validUntil(q);
  const groups = CATEGORIES.map((c) => [c, q.menu.filter((m) => m.category === c)])
    .concat([['Other', q.menu.filter((m) => !CATEGORIES.includes(m.category))]])
    .filter(([, list]) => list.length);
  const row = (label, detail, amount, cls = '') => `<tr class="${cls}"><th scope="row">${label}${detail ? `<span>${detail}</span>` : ''}</th><td>${amount}</td></tr>`;

  return `<article class="doc" aria-label="Quote ${esc(quoteNo(q))}">
  <header class="doc-head">
    <div class="doc-biz"><span class="doc-mark">${icon('logo')}</span><div><strong>${esc(s.business)}</strong><span>${esc(s.phone)}</span></div></div>
    <div class="doc-meta"><span class="doc-kicker">Quote</span><strong>${esc(quoteNo(q))}</strong><span>${fmtTs(q.sentAt || q.updatedAt)}</span>${until ? `<span>Valid until ${fmtTs(until)}</span>` : ''}</div>
  </header>
  <section class="doc-event">
    <div><span class="doc-label">Prepared for</span><strong>${esc(q.client || 'Client name')}</strong><span>${esc(q.phone)}</span></div>
    <div><span class="doc-label">Event</span><strong>${esc(q.eventType)}</strong><span>${esc(q.slot)}</span></div>
    <div><span class="doc-label">Date</span><strong>${fmtDay(q.date)}</strong><span>${esc(q.venue || 'Venue to be confirmed')}</span></div>
    <div><span class="doc-label">Guests</span><strong>${num(t.guests)}</strong><span>${money(Math.round(t.perGuest))} per guest in total</span></div>
  </section>
  <section class="doc-menu">
    <div class="doc-h"><h2>Menu</h2><span>${money(t.perHead)} per guest</span></div>
    ${groups.length ? `<div class="doc-groups">${groups.map(([c, list]) => `<div class="doc-group"><h3>${esc(c)}</h3><ul>${list.map((m) => `<li><span>${esc(m.name)}${m.veg ? ' <em class="veg" title="Vegetarian">veg</em>' : ''}</span><span class="doc-dim">${money(m.price)}</span></li>`).join('')}</ul></div>`).join('')}</div>` : '<p class="doc-empty">No dishes picked yet.</p>'}
  </section>
  <section class="doc-price">
    <div class="doc-h"><h2>Price</h2><span>${plural(t.guests, 'guest')}</span></div>
    <table>
      <tbody>
        ${row('Food', `${num(t.guests)} guests × ${money(t.perHead)}`, money(t.food))}
        ${t.charges.map((c) => row(esc(c.name), chargeDetail(c, t), money(c.amount))).join('')}
        ${t.extras.map((x) => row(esc(x.name), extraDetail(x, t), money(x.amount))).join('')}
        ${row('Subtotal', '', money(t.subtotal), 'sub')}
        ${t.discount ? row('Discount', '', `- ${money(t.discount)}`) : ''}
        ${Number(q.taxRate) ? row(`${esc(s.taxLabel)} (${Number(q.taxRate)}%)`, '', money(t.tax)) : ''}
        ${row('Total', '', money(t.total), 'total')}
        ${row(`Advance to confirm the date (${num(q.advancePct)}%)`, q.advance ? `Received ${fmtTs(q.advance.at)} by ${q.advance.method === 'cash' ? 'cash' : 'bank transfer'}` : '', money(q.advance ? q.advance.amount : t.advanceDue), 'adv')}
        ${row('Balance on the event day', '', money(q.advance ? t.balance : t.total - t.advanceDue), 'adv')}
      </tbody>
    </table>
  </section>
  ${q.note ? `<section class="doc-notes"><h2>Notes</h2><p>${esc(q.note)}</p></section>` : ''}
  ${s.terms ? `<section class="doc-notes"><h2>Terms</h2><p>${esc(s.terms)}</p></section>` : ''}
  <footer class="doc-foot">Thank you for considering ${esc(s.business)}. Call ${esc(s.phone)} with any question about this quote.</footer>
</article>`;
}
