# MarginMitr

Fix My Itch MVP (itch 68.5): retailers forced into distributor margins.

An honest calculator. You enter one product's numbers; it prices both routes.

**Inputs (yours only):** MRP/selling price, distributor price, direct/wholesale
alternative price, units sold per month, and transport + storage per month on
each route.

**Outputs:**
- True margin per unit on both routes (after transport/storage per unit), and as % of MRP
- Monthly and yearly profit per route
- Leakage: what staying on the distributor route costs vs direct (per unit / month / year)
- Break-even monthly volume for direct buying (including "already wins" and "never on these inputs")
- Negotiation target solver: distributor price needed to match the direct route,
  and the price needed to keep a target margin % you choose

A live Three.js bar scene in the hero shows MRP vs both true margins vs leakage
per unit and updates with every keystroke.

## Run

Open `index.html` in a browser (Three.js loads from CDN; the calculator itself
works offline once loaded, and all numbers are also printed as text).
No backend, no accounts, no data leaves the page.

## Test

```sh
node --test tests/logic.test.js
```

`logic.js` is pure and shared by the page and the tests.

## Honest limits

- Assumes units sell at MRP. Discounting, GST treatment, credit period,
  damage/expiry, schemes and cashback are **not** modelled — fold them into the
  prices or logistics you enter.
- One product at a time. Split shared direct-trip costs across products yourself.
- It cannot verify that a direct/wholesale supplier will sell to you at the
  price you entered. It only prices the gap between the two routes you describe.
- Preset examples are illustrative starting points, not market prices.
- No market data is fetched or invented anywhere in this app.
