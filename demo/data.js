// Sample data and the price maths. Change the dishes, charges, extras and settings here.
// All names, phone numbers and prices are made up for the demo.

export const CATEGORIES = ['Starters', 'Main course', 'Rice', 'BBQ', 'Breads and sides', 'Desserts', 'Drinks'];
export const EVENT_TYPES = ['Wedding (Barat)', 'Walima', 'Mehndi', 'Engagement', 'Birthday', 'Aqiqah', 'Corporate lunch', 'Office dinner', 'Hi-tea', 'Family dinner', 'Other'];
export const SLOTS = ['Lunch', 'Hi-tea', 'Dinner'];

// How a service charge grows with the guest count.
// head: rate x guests. group: rate x one unit for every `per` guests (for example one waiter per 25 guests). event: one flat amount.
export const CHARGE_UNITS = { head: 'per guest', group: 'per group of guests', event: 'per event' };
// Extras are picked per quote. each: price x quantity. head: price x guests.
export const EXTRA_UNITS = { each: 'each', head: 'per guest' };

// [id, name, category, price per head, vegetarian]
const DISHES = [
  ['soup', 'Chicken corn soup', 'Starters', 150, false],
  ['chaat', 'Fruit chaat', 'Starters', 140, true],
  ['bhallay', 'Dahi bhallay', 'Starters', 120, true],
  ['cqorma', 'Chicken qorma', 'Main course', 420, false],
  ['mqorma', 'Mutton qorma', 'Main course', 780, false],
  ['ckarahi', 'Chicken karahi', 'Main course', 480, false],
  ['haleem', 'Beef haleem', 'Main course', 350, false],
  ['daal', 'Daal mash', 'Main course', 180, true],
  ['sabzi', 'Mix sabzi', 'Main course', 160, true],
  ['cbiryani', 'Chicken biryani', 'Rice', 380, false],
  ['mpulao', 'Mutton pulao', 'Rice', 620, false],
  ['vpulao', 'Matar pulao', 'Rice', 220, true],
  ['tikka', 'Chicken tikka', 'BBQ', 360, false],
  ['seekh', 'Beef seekh kabab', 'BBQ', 300, false],
  ['malai', 'Malai boti', 'BBQ', 420, false],
  ['naan', 'Naan', 'Breads and sides', 50, true],
  ['roghni', 'Roghni naan', 'Breads and sides', 80, true],
  ['salad', 'Salad and raita', 'Breads and sides', 90, true],
  ['kheer', 'Kheer', 'Desserts', 150, true],
  ['halwa', 'Gajar halwa', 'Desserts', 220, true],
  ['tukray', 'Shahi tukray', 'Desserts', 200, true],
  ['zarda', 'Zarda', 'Desserts', 160, true],
  ['drinks', 'Soft drinks', 'Drinks', 100, true],
  ['water', 'Mineral water', 'Drinks', 60, true],
  ['chai', 'Kashmiri chai', 'Drinks', 120, true],
  ['kahwa', 'Green tea (kahwa)', 'Drinks', 70, true],
];

// [id, name, unit, rate, per]
const CHARGES = [
  ['waiters', 'Waiters', 'group', 2500, 25],
  ['crockery', 'Crockery and cutlery', 'head', 60, 0],
  ['furniture', 'Tables, chairs and covers', 'head', 80, 0],
  ['transport', 'Transport and setup', 'event', 6000, 0],
  ['onsite', 'Cooking on site (gas and burners)', 'event', 4500, 0],
];

// [id, name, unit, price]
const EXTRAS = [
  ['bbq-live', 'Live BBQ counter', 'each', 18000],
  ['tea-stall', 'Tea and coffee stall', 'each', 9000],
  ['dessert-table', 'Dessert table setup', 'each', 12000],
  ['juice', 'Fresh juice counter', 'head', 90],
  ['extra-waiter', 'Extra waiter', 'each', 2500],
  ['boxes', 'Takeaway boxes', 'each', 45],
];

export const DEFAULT_SETTINGS = {
  business: 'Mehfil Catering',
  phone: '0300-0000001',
  currency: 'Rs',
  taxRate: 0,
  taxLabel: 'Sales tax',
  advancePct: 50,
  validDays: 10,
  terms: 'Send the final guest count 3 days before the event. The advance confirms the date. The balance is due on the event day. Extra guests on the day are charged at the per guest menu price.',
};

const DAY = 86400000;
export const isoDate = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// ---------- price maths ----------
const sum = (list) => list.reduce((n, x) => n + x, 0);
export function chargeQty(c, guests) {
  if (c.unit === 'head') return guests;
  if (c.unit === 'group') return c.per > 0 ? Math.ceil(guests / c.per) : 0;
  return 1;
}
export const extraCount = (x, guests) => (x.unit === 'head' ? (x.qty > 0 ? guests : 0) : x.qty);

// Every amount on a quote comes from here, so the builder, the list and the printed quote always agree.
export function quoteTotals(q) {
  const guests = Math.max(0, Math.floor(Number(q.guests) || 0));
  const perHead = sum(q.menu.map((m) => m.price));
  const food = perHead * guests;
  const charges = q.charges.map((c) => { const qty = chargeQty(c, guests); return { ...c, qty, amount: c.rate * qty }; });
  const service = sum(charges.map((c) => c.amount));
  const extras = q.extras.filter((x) => x.qty > 0).map((x) => { const count = extraCount(x, guests); return { ...x, count, amount: x.price * count }; });
  const extrasTotal = sum(extras.map((x) => x.amount));
  const subtotal = food + service + extrasTotal;
  const discount = Math.min(Math.max(0, Math.round(Number(q.discount) || 0)), subtotal);
  const taxable = subtotal - discount;
  const tax = Math.round((taxable * (Number(q.taxRate) || 0)) / 100);
  const total = taxable + tax;
  const advanceDue = Math.round((total * (Number(q.advancePct) || 0)) / 100);
  const received = q.advance ? q.advance.amount : 0;
  return { guests, perHead, food, charges, service, extras, extrasTotal, subtotal, discount, tax, total, advanceDue, received, balance: total - received, perGuest: guests ? total / guests : 0 };
}

// The status a person sees. A sent quote past its valid date shows as expired.
export function shownStatus(q, now = Date.now()) {
  if (q.status === 'sent' && q.sentAt && now > q.sentAt + (q.validDays || 0) * DAY) return 'expired';
  return q.status;
}
export const validUntil = (q) => (q.sentAt ? q.sentAt + (q.validDays || 0) * DAY : null);

// ---------- sample data ----------
export function sampleState(now = Date.now()) {
  const dishes = DISHES.map(([id, name, category, price, veg]) => ({ id, name, category, price, veg }));
  const charges = CHARGES.map(([id, name, unit, rate, per]) => ({ id, name, unit, rate, per }));
  const extras = EXTRAS.map(([id, name, unit, price]) => ({ id, name, unit, price }));
  const settings = { ...DEFAULT_SETTINGS };
  const dish = (id) => { const d = dishes.find((x) => x.id === id); return { id: d.id, name: d.name, category: d.category, price: d.price, veg: d.veg }; };
  const charge = (id) => ({ ...charges.find((x) => x.id === id) });
  const extra = (id, qty) => ({ ...extras.find((x) => x.id === id), qty });
  const hour = 3600000;

  const make = (o) => {
    const createdAt = now - o.created * DAY - 3 * hour;
    const q = {
      id: `q${o.no}`, no: o.no, client: o.client, phone: o.phone, eventType: o.type, date: isoDate(now + o.inDays * DAY), slot: o.slot, venue: o.venue,
      guests: o.guests, menu: o.menu.map(dish), charges: o.charges.map(charge), extras: Object.entries(o.extras || {}).map(([id, qty]) => extra(id, qty)),
      discount: o.discount || 0, taxRate: settings.taxRate, advancePct: settings.advancePct, validDays: settings.validDays, note: o.note || '',
      status: o.status, createdAt, updatedAt: createdAt, sentAt: null, decidedAt: null, clientMsg: o.msg || '', advance: null,
      log: [{ at: createdAt, text: 'Quote created' }],
    };
    if (o.sent !== undefined) { q.sentAt = now - o.sent * DAY - 2 * hour; q.log.push({ at: q.sentAt, text: 'Sent to client' }); q.updatedAt = q.sentAt; }
    if (o.status === 'changes') { q.decidedAt = q.sentAt + 20 * hour; q.log.push({ at: q.decidedAt, text: 'Client asked for changes' }); }
    if (o.status === 'accepted' || o.status === 'declined') {
      q.decidedAt = q.sentAt + (o.decided ?? 1) * DAY;
      q.log.push({ at: q.decidedAt, text: o.status === 'accepted' ? 'Client accepted' : 'Marked declined' });
    }
    if (o.advance) {
      const t = quoteTotals(q);
      q.advance = { amount: t.advanceDue, method: o.advance, at: q.decidedAt + 5 * hour };
      q.log.push({ at: q.advance.at, text: `Advance received (${o.advance === 'cash' ? 'cash' : 'bank transfer'})` });
    }
    if (q.decidedAt) q.updatedAt = Math.max(q.updatedAt, q.advance ? q.advance.at : q.decidedAt);
    return q;
  };

  const quotes = [
    make({ no: 1037, client: 'Ali Raza', phone: '0300-0000012', type: 'Family dinner', inDays: 8, slot: 'Dinner', venue: 'Home lawn, Model Town', guests: 40, menu: ['ckarahi', 'seekh', 'naan', 'salad', 'kheer', 'drinks'], charges: ['crockery', 'transport'], status: 'draft', created: 1 }),
    make({ no: 1038, client: 'Mariam Javed', phone: '0300-0000011', type: 'Engagement', inDays: -10, slot: 'Dinner', venue: 'Banquet hall, Johar Town', guests: 150, menu: ['soup', 'cqorma', 'cbiryani', 'tikka', 'roghni', 'salad', 'halwa', 'drinks'], charges: ['waiters', 'crockery', 'transport'], extras: { 'tea-stall': 1 }, discount: 5000, status: 'accepted', created: 30, sent: 29, decided: 2, advance: 'bank' }),
    make({ no: 1039, client: 'Imran Qureshi', phone: '0300-0000010', type: 'Office dinner', inDays: 18, slot: 'Dinner', venue: 'Office rooftop, Gulberg', guests: 150, menu: ['soup', 'ckarahi', 'cbiryani', 'malai', 'naan', 'salad', 'tukray', 'drinks', 'water'], charges: ['waiters', 'crockery', 'furniture', 'transport'], extras: { 'bbq-live': 1 }, status: 'accepted', created: 9, sent: 8, decided: 2, advance: 'cash' }),
    make({ no: 1040, client: 'Zainab Hussain', phone: '0300-0000009', type: 'Hi-tea', inDays: 30, slot: 'Hi-tea', venue: 'Community hall, Wapda Town', guests: 50, menu: ['chaat', 'bhallay', 'tikka', 'kheer', 'chai'], charges: ['crockery', 'transport'], status: 'declined', created: 11, sent: 10, decided: 3 }),
    make({ no: 1041, client: 'Hamza Sheikh', phone: '0300-0000008', type: 'Aqiqah', inDays: -4, slot: 'Lunch', venue: 'Home, Samanabad', guests: 120, menu: ['mqorma', 'mpulao', 'naan', 'salad', 'zarda', 'drinks'], charges: ['waiters', 'crockery', 'onsite'], status: 'accepted', created: 20, sent: 19, decided: 1, advance: 'cash' }),
    make({ no: 1042, client: 'Sana Iqbal', phone: '0300-0000007', type: 'Birthday', inDays: 15, slot: 'Dinner', venue: 'Farmhouse, Bedian Road', guests: 60, menu: ['chaat', 'ckarahi', 'cbiryani', 'naan', 'halwa', 'drinks'], charges: ['crockery', 'furniture', 'transport'], extras: { 'dessert-table': 1 }, status: 'sent', created: 13, sent: 12 }),
    make({ no: 1043, client: 'Bilal Ahmed', phone: '0300-0000006', type: 'Corporate lunch', inDays: 3, slot: 'Lunch', venue: 'Office, Main Boulevard', guests: 80, menu: ['cqorma', 'vpulao', 'naan', 'salad', 'kheer', 'water'], charges: ['waiters', 'crockery', 'transport'], extras: { boxes: 20 }, status: 'accepted', created: 6, sent: 5, decided: 1 }),
    make({ no: 1044, client: 'Fatima Malik', phone: '0300-0000005', type: 'Mehndi', inDays: 6, slot: 'Dinner', venue: 'Marquee, Raiwind Road', guests: 200, menu: ['soup', 'ckarahi', 'mpulao', 'seekh', 'roghni', 'salad', 'kheer', 'drinks'], charges: ['waiters', 'crockery', 'furniture', 'transport'], extras: { juice: 1 }, status: 'changes', created: 4, sent: 3, msg: 'Can we change mutton pulao to chicken biryani and add a dessert table? Guests may go up to 220.' }),
    make({ no: 1045, client: 'Usman Tariq', phone: '0300-0000004', type: 'Walima', inDays: 12, slot: 'Lunch', venue: 'Marquee, Canal Road', guests: 400, menu: ['soup', 'mqorma', 'cbiryani', 'tikka', 'roghni', 'salad', 'halwa', 'kheer', 'drinks', 'water'], charges: ['waiters', 'crockery', 'furniture', 'transport', 'onsite'], extras: { 'bbq-live': 1, 'tea-stall': 1 }, discount: 20000, status: 'accepted', created: 14, sent: 13, decided: 3, advance: 'bank' }),
    make({ no: 1046, client: 'Ayesha Khan', phone: '0300-0000003', type: 'Wedding (Barat)', inDays: 24, slot: 'Dinner', venue: 'Marquee, Bahria Town', guests: 350, menu: ['soup', 'mqorma', 'cbiryani', 'malai', 'seekh', 'roghni', 'salad', 'tukray', 'kheer', 'drinks', 'water'], charges: ['waiters', 'crockery', 'furniture', 'transport', 'onsite'], extras: { 'bbq-live': 1, 'dessert-table': 1 }, discount: 15000, note: 'Menu tasting for two is free before the event. Mutton is from fresh stock bought the same day.', status: 'sent', created: 3, sent: 2 }),
    make({ no: 1047, client: 'Hira Aslam', phone: '0300-0000002', type: 'Hi-tea', inDays: 9, slot: 'Hi-tea', venue: 'School hall, Township', guests: 180, menu: ['chaat', 'bhallay', 'tikka', 'kheer', 'chai', 'water'], charges: ['waiters', 'crockery', 'transport'], extras: { 'tea-stall': 1 }, status: 'sent', created: 2, sent: 1 }),
    make({ no: 1048, client: 'Kamran Butt', phone: '0300-0000013', type: 'Corporate lunch', inDays: 20, slot: 'Lunch', venue: 'Factory hall, Kot Lakhpat', guests: 300, menu: ['cqorma', 'cbiryani', 'naan', 'salad', 'zarda', 'drinks'], charges: ['waiters', 'crockery', 'transport', 'onsite'], status: 'draft', created: 0 }),
  ];

  return { version: 1, settings, dishes, charges, extras, quotes, nextNo: 1049 };
}

// A blank quote for the builder. It is only saved once something is entered.
export function blankQuote(state, now = Date.now()) {
  const s = state.settings;
  const pick = (ids) => state.charges.filter((c) => ids.includes(c.id)).map((c) => ({ ...c }));
  return {
    id: null, no: state.nextNo, client: '', phone: '', eventType: EVENT_TYPES[0], date: isoDate(now + 21 * DAY), slot: 'Dinner', venue: '', guests: 100,
    menu: [], charges: pick(['waiters', 'crockery', 'transport']), extras: [], discount: 0, taxRate: s.taxRate, advancePct: s.advancePct, validDays: s.validDays, note: '',
    status: 'draft', createdAt: now, updatedAt: now, sentAt: null, decidedAt: null, clientMsg: '', advance: null, log: [],
  };
}
