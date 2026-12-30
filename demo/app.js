// Router and top bar. Each screen is a view with mount(el, params) and update(why, data).
import { subscribe, resetDemo, quote, quoteNo } from './store.js';
import { icon } from './icons.js';
import { $, toast, chime } from './ui.js';
import quotes from './quotes.js';
import builder from './builder.js';
import client from './client.js';
import rates from './rates.js';

const ROUTES = {
  quotes: { view: quotes, label: 'Quotes', icon: 'quotes', href: '#/quotes', title: 'Quotes' },
  builder: { view: builder, label: 'Quote builder', short: 'Builder', icon: 'builder', href: '#/builder', title: 'Quote builder' },
  view: { view: client, label: 'Client view', short: 'Client', icon: 'eye', href: '#/view?id=q1046', title: 'Client quote' },
  rates: { view: rates, label: 'Menu and rates', short: 'Rates', icon: 'menu', href: '#/rates', title: 'Menu and rates' },
};

let current = null;

function parse() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  const name = ROUTES[path] ? path : 'quotes';
  return { name, params: new URLSearchParams(query || '') };
}

function topbar(active) {
  return `<header class="topbar">
  <a class="brand" href="#/quotes"><span class="brand-mark">${icon('logo')}</span><span class="brand-name">Catering Quote Builder</span></a>
  <nav class="nav" aria-label="Screens">${Object.entries(ROUTES).map(([k, r]) => `<a href="${r.href}"${k === active ? ' aria-current="page"' : ''}>${icon(r.icon)}<span class="long">${r.label}</span><span class="short">${r.short || r.label}</span></a>`).join('')}</nav>
  <div class="top-actions"><span class="sample-chip" title="All names, phone numbers and prices are made up">Sample data</span><button type="button" class="btn-text" id="reset-demo">${icon('reset')}<span>Reset demo</span></button></div>
</header>`;
}

function render() {
  const { name, params } = parse();
  const r = ROUTES[name];
  document.title = `${r.title} | Catering Quote Builder demo`;
  document.body.dataset.screen = name;
  $('#topbar').innerHTML = topbar(name);
  $('#reset-demo').addEventListener('click', () => {
    if (!confirm('Reset the demo? This puts back the sample quotes, menu and rates.')) return;
    resetDemo();
    toast('Sample data restored');
  });
  const el = $('#view');
  current?.unmount?.();
  el.innerHTML = '';
  el.className = `view view-${name}`;
  // A fresh element per screen, so event listeners from the last screen go away with it.
  const host = document.createElement('div');
  el.appendChild(host);
  current = r.view;
  current.mount(host, params);
}

window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
subscribe((why, data) => {
  // After a reset, the open quote may no longer exist, so start the screen again.
  if (why === 'reset') { render(); return; }
  // Staff screens hear when a client answers on their own phone.
  if (!data?.local && (why === 'client-accept' || why === 'client-changes') && document.body.dataset.screen !== 'view') {
    const q = quote(data.id);
    if (q) {
      toast(why === 'client-accept' ? `${q.client} accepted ${quoteNo(q)}` : `${q.client} asked for changes on ${quoteNo(q)}`, 'info');
      chime(why === 'client-accept' ? 'good' : 'ask');
    }
  }
  current?.update?.(why, data || {});
});
render();
