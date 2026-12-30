# Catering Quote Builder: free, open-source catering quote and estimate maker with per head menu pricing, service charges, extras, printable quotes and quote tracking

[![Live demo](https://img.shields.io/badge/live%20demo-open-0f5e4f?style=flat-square)](https://asimcreative.github.io/catering-quote-builder/) [![CI](https://github.com/asimcreative/catering-quote-builder/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/catering-quote-builder/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

Catering Quote Builder is a free, open-source catering quote maker that works out the price of an event from dishes priced per guest, the guest count, service charges and extras, then gives a clean quote to print or share. It runs in the browser with sample data, so you can try every screen without creating an account.

[![Watch the demo video](docs/poster.png)](https://asimcreative.github.io/catering-quote-builder/docs/demo.mp4)

**[Watch the demo video](https://asimcreative.github.io/catering-quote-builder/docs/demo.mp4)** · **[Open the live demo](https://asimcreative.github.io/catering-quote-builder/)** · No sign-up, no install. Sample data loads on first visit.

## Try the live demo

| Screen | What it shows | Open |
|---|---|---|
| Quotes | Every quote with its status, what is waiting for the client, booked events coming up and advances still due. | [Open](https://asimcreative.github.io/catering-quote-builder/demo/#/quotes) |
| Quote builder | Client and event details, dishes priced per guest, service charges, extras, discount and advance, with the total updating as you go. | [Open](https://asimcreative.github.io/catering-quote-builder/demo/#/builder?id=q1046) |
| Client view | The quote as the client sees it on a phone, with Accept and Ask for changes, and a clean printable layout. | [Open](https://asimcreative.github.io/catering-quote-builder/demo/#/view?id=q1046) |
| Menu and rates | The rate card: dishes and their per guest price, service charges, extras, tax and advance settings and the terms printed on every quote. | [Open](https://asimcreative.github.io/catering-quote-builder/demo/#/rates) |

Tip: Open the quote builder on your laptop and the client view of the same quote on your phone or in a second tab, then change the guest count and watch the client's total change.

## Screenshots

**Every quote and its status in one list, with booked events coming up**

![Every quote and its status in one list, with booked events coming up](docs/screenshots/1-quotes.png)

**Build the quote from dishes priced per guest; the total updates as you go**

![Build the quote from dishes priced per guest; the total updates as you go](docs/screenshots/2-builder.png)

**Service charges scale with the guest count, extras have a quantity**

![Service charges scale with the guest count, extras have a quantity](docs/screenshots/3-charges.png)

**The client opens the quote on their phone and accepts it or asks for changes**

![The client opens the quote on their phone and accepts it or asks for changes](docs/screenshots/4-client-phone.png)

**Once accepted, the client sees the advance that confirms the date**

![Once accepted, the client sees the advance that confirms the date](docs/screenshots/5-client-accepted.png)

**A clean quote with the menu, every charge, the advance and your terms, ready to print**

![A clean quote with the menu, every charge, the advance and your terms, ready to print](docs/screenshots/6-print.png)

**Your rate card: dishes, service charges, extras and settings**

![Your rate card: dishes, service charges, extras and settings](docs/screenshots/7-rates.png)

**When a client asks for changes, the message waits on the quote**

![When a client asks for changes, the message waits on the quote](docs/screenshots/8-changes.png)

## Features

- **Per guest menu pricing:** Tap dishes to add them; the menu price per guest and the food total for the guest count update at once.
- **Service charges that scale:** Charges can be per guest, per event or one for every so many guests, such as one waiter for every 25 guests.
- **Extras with quantity:** Add a live BBQ counter, a tea stall or takeaway boxes with a quantity, or per guest extras like a juice counter.
- **Discount, tax and advance:** Take off a discount, add your own tax rate and set the advance percent; the balance for the event day is worked out for you.
- **Printable quote:** A clean quote with the menu, every charge, the total, the advance and your terms, ready to print or save as PDF.
- **Client accepts on the phone:** The client view shows the quote on a phone with Accept and Ask for changes, and the answer reaches the staff screens.
- **Quote list by status:** Draft, sent, changes asked, accepted, declined and expired, with search, filters and sorting by date or total.
- **Advance received:** Record the advance as cash or bank transfer, see the balance due and see booked events still waiting for an advance.
- **Prices stay fixed:** A quote keeps the prices it was made with, so changing the rate card does not change quotes already sent.
- **Activity on each quote:** Each quote shows when it was made, sent, answered and when the advance came in.
- **Your own rate card:** Add and edit dishes, charges and extras, and set the currency, tax, advance, valid days and terms in Settings.
- **Live sync:** Screens open in the same browser update each other within a second, with no server.

## How it works

1. Set up your dishes, service charges, extras and terms once in Menu and rates.
2. Start a quote: enter the client, the event, the date and the guest count.
3. Tap the dishes on the menu, switch on the service charges and add extras; the total and price per guest update as you go.
4. Send the quote. The client opens it on their phone, then accepts it or asks for changes.
5. When the client pays the advance in cash or by bank transfer, tap Advance received.
6. Watch every quote on the Quotes screen: what is waiting, what is booked and what advance is still due.

## Who it is for

It is for caterers, banquet and marquee kitchens and home catering businesses who still work out event prices on paper or in a calculator, and want to see how a quote tool would fit their day before they pay for one. Owners get the full flow: build the quote, send it, see the client accept, record the advance and keep every quote in one list. Developers get small, readable plain JavaScript with no build step that they can take apart and build on.

## Run it on your own computer

It is plain HTML, CSS and JavaScript with no build step and no server code.

1. Download or clone this repository: `git clone https://github.com/asimcreative/catering-quote-builder.git`
2. In the folder, start any static file server, for example `python -m http.server 8000`
3. Open `http://localhost:8000/` in your browser.

To change the sample data, menu or settings, edit `demo/data.js` (dishes, service charges, extras, event types, settings and sample quotes). The price maths is in `quoteTotals` in the same file, the printed quote is in `demo/doc.js` and the look is in `demo/styles.css`.

## What this demo leaves out

This is a demo with no server, so data lives in one browser: a quote link opened on the client's own phone does not reach your laptop. A real setup needs a small server and database for that. There are no staff accounts, so anyone with the link can open every screen. It does not take online payments; Advance received only records cash or a bank transfer you have received. It does not send WhatsApp messages or emails, plan kitchen quantities or track stock. Tax is a simple percent rate that you enter; the demo does not know local tax rules and is not tax or financial advice.

## Need a custom version?

[Aymeetech](https://aymeetech.com) builds this kind of system for real businesses, with a real database, staff accounts, online payments, your own branding and support.

## FAQ

### How do I work out a catering price per head?

Add up the per guest price of each dish on the menu, then multiply by the guest count. This tool does that for you and adds service charges, extras, any discount and tax on top, so you see the full total and the real price per guest.

### Can I charge waiters by the number of guests?

Yes. Set a service charge to one for every so many guests, for example one waiter for every 25 guests. The quote works out how many are needed for the guest count and the amount.

### Can I print the quote or send it as a PDF?

Yes. Tap Print in the builder or Print or save as PDF on the client view. The page prints only the quote, and your browser can save it as a PDF to send on WhatsApp or email.

### What happens to old quotes when I change my prices?

Nothing. Each dish, charge and extra keeps the price it had when it was added to the quote. New quotes use the new prices.

### Does it add tax for me?

Only the rate you enter. Tax starts at 0% because the rate depends on your city and business, so check the rate that applies to you and enter it in Settings.

### Can the client accept the quote online?

In the demo the client view has Accept and Ask for changes buttons, and the answer shows on the staff screens in the same browser. A real setup needs a small server so the client's phone and your laptop share data.

### Is Catering Quote Builder free?

Yes. It is open source under the MIT license. You can use it, change it and use it for clients.

### Where is the data stored?

In your own browser (localStorage). Nothing is sent to a server, so the demo works offline, but data on one device is not shared with another device.

### Can I use it for a real business?

Use it to try the idea, show a client or start your own version. A real business usually needs a database, staff accounts and backups, which this demo leaves out on purpose.

### Can I get a custom version?

Yes. [Aymeetech](https://aymeetech.com) builds custom versions with a real database, staff accounts, online payments and your branding.

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Run `npm test` before you open a pull request.

## License

MIT. Made by [Muhammad Asim Saleem](https://www.asimsaleem.dev). More free projects: [asimcreative.github.io](https://asimcreative.github.io/).
