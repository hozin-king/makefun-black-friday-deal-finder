// HTML for each page, built from the deal data in data.js. Every value that
// comes from the data is escaped before it goes into the page.

import { verdictOf } from './data.js';

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const usd = (n) =>
  `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

export function checkDay(iso) {
  return (
    new Date(iso).toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'UTC',
    }) + ' UTC'
  );
}

function verdictBadge(d) {
  const v = verdictOf(d);
  return `<span class="verdict verdict-${v.key}" title="${escape(d.why)}">${v.key === 'newlow' ? '★ ' : ''}${v.label}</span>`;
}

export function dealCard(d) {
  const v = verdictOf(d);
  return `<article class="card">
  <div class="card-top"><span class="tag">${escape(d.category)}</span><span class="store">${escape(d.store)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <div class="prices"><span class="now">${usd(d.price)}</span><span class="was"><s>${usd(d.was)}</s></span><span class="off">−${v.pct}%</span></div>
  <div class="save">You save ${usd(v.saved)}</div>
  ${verdictBadge(d)}
  <p class="why">${escape(d.why)}</p>
  <p class="checked">Checked ${checkDay(d.checked)}</p>
  <div class="card-actions"><a class="buy" href="${escape(d.url)}" rel="noopener" target="_blank">View at ${escape(d.store)} ↗</a><a class="details" href="#/deal/${encodeURIComponent(d.id)}">Details</a></div>
</article>`;
}

export function listPage(deals, state, stats) {
  const cats = ['All', ...new Set(deals.map((d) => d.category))];
  const stores = ['All', ...new Set(deals.map((d) => d.store))];
  const catChips = cats
    .map(
      (c) =>
        `<button type="button" class="chip${state.category === c || (c === 'All' && state.category === '') ? ' on' : ''}" data-cat="${escape(c)}">${escape(c)}</button>`,
    )
    .join('');
  const storeOptions = stores
    .map((s) => `<option value="${escape(s)}"${state.store === s || (s === 'All' && state.store === '') ? ' selected' : ''}>${escape(s === 'All' ? 'All stores' : s)}</option>`)
    .join('');
  const minOptions = ['', '20', '30', '40', '50']
    .map(
      (m) =>
        `<option value="${m}"${String(state.min) === m ? ' selected' : ''}>${m === '' ? 'Any discount' : m + '% off or more'}</option>`,
    )
    .join('');
  const sortOptions = [
    ['discount', 'Biggest discount'],
    ['saving', 'Biggest saving ($)'],
    ['price-asc', 'Lowest price'],
    ['price-desc', 'Highest price'],
    ['az', 'Name A–Z'],
  ]
    .map(
      ([v, label]) => `<option value="${v}"${state.sort === v ? ' selected' : ''}>${label}</option>`,
    )
    .join('');
  const verdictOptions = [
    ['', 'All verdicts'],
    ['newlow', 'New lows only'],
    ['strong', 'Strong deals and better'],
  ]
    .map(
      ([v, label]) => `<option value="${v}"${state.verdict === v ? ' selected' : ''}>${label}</option>`,
    )
    .join('');
  const rows = state.shown.map(dealCard).join('\n');
  const empty =
    state.shown.length === 0
      ? '<p class="empty">No deal matches those filters. <button type="button" id="clear-filters">Clear all filters</button></p>'
      : '';
  return `<section class="hero">
  <p class="kicker">BLACK FRIDAY · NOV 27–30, 2026 · CYBER MONDAY INCLUDED</p>
  <h1>Real Black Friday deals, checked today.</h1>
  <p class="lede">Every price below was read by our finder on Friday, November 27, 2026, in a deals source that names the store. Each card shows the sale price, the usual price, the saving, and an honest verdict — including the thin cuts.</p>
  <dl class="stats">
    <div><dt>Deals checked</dt><dd>${stats.count}</dd></div>
    <div><dt>Stores</dt><dd>${stats.stores}</dd></div>
    <div><dt>Deepest cut</dt><dd>${stats.maxPct}% off</dd></div>
    <div><dt>Total savings</dt><dd>${usd(stats.totalSaved)}</dd></div>
  </dl>
</section>
<section class="controls" aria-label="Find a deal">
  <label class="search">Search <input id="q" type="search" placeholder="Try “AirPods”, “TV”, “laptop”…" value="${escape(state.q)}"></label>
  <div class="chips" role="group" aria-label="Category">${catChips}</div>
  <div class="selects">
    <label>Store <select id="store">${storeOptions}</select></label>
    <label>Discount <select id="min">${minOptions}</select></label>
    <label>Verdict <select id="verdict">${verdictOptions}</select></label>
    <label>Sort <select id="sort">${sortOptions}</select></label>
  </div>
  <p class="count" id="count">${state.shown.length} of ${deals.length} deals · sorted by ${escape(state.sortLabel)}</p>
</section>
<section class="grid" aria-live="polite">${rows}</section>
${empty}
<section class="how">
  <h2>How the verdict works</h2>
  <ul>
    <li><span class="verdict verdict-newlow">★ NEW LOW</span> — a source calls it the lowest price ever for that product.</li>
    <li><span class="verdict verdict-strong">STRONG DEAL</span> — 40% off or more, or $500+ saved at 25%+ off.</li>
    <li><span class="verdict verdict-good">GOOD DEAL</span> — 25% off or more, or $100+ saved.</li>
    <li><span class="verdict verdict-fair">FAIR DEAL</span> — 15% off or more. Worth it if you need it now.</li>
    <li><span class="verdict verdict-caution">THIN CUT</span> — under 15% off. The price is real, the saving is small.</li>
  </ul>
  <p>Prices move all day on Black Friday — always check the price at the store before you order. Links go straight to the store; this finder takes no cut from them.</p>
</section>`;
}

export function dealPage(d, related) {
  const v = verdictOf(d);
  const rel = related.map(dealCard).join('\n');
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top"><span class="tag">${escape(d.category)}</span><span class="store">${escape(d.store)}</span></div>
  <h1>${escape(d.title)}</h1>
  <div class="prices big"><span class="now">${usd(d.price)}</span><span class="was"><s>${usd(d.was)}</s></span><span class="off">−${v.pct}%</span></div>
  <p class="save big">You save ${usd(v.saved)} off the usual ${usd(d.was)}</p>
  ${verdictBadge(d)}
  <p class="why big">${escape(d.why)}</p>
  <dl class="facts">
    <div><dt>Store</dt><dd>${escape(d.store)}</dd></div>
    <div><dt>Category</dt><dd>${escape(d.category)}</dd></div>
    <div><dt>Sale price</dt><dd>${usd(d.price)}</dd></div>
    <div><dt>Usual price</dt><dd>${usd(d.was)}</dd></div>
    <div><dt>Discount</dt><dd>${v.pct}% off — ${usd(v.saved)} saved</dd></div>
    <div><dt>Price checked</dt><dd>${checkDay(d.checked)}</dd></div>
    <div><dt>Read in</dt><dd>${escape(d.source)}</dd></div>
  </dl>
  <p><a class="buy big" href="${escape(d.url)}" rel="noopener" target="_blank">View it at ${escape(d.store)} ↗</a></p>
  <p class="note">Prices change fast on Black Friday. The price above is what the source named showed when it was checked; confirm it on the store page before ordering.</p>
</article>
${related.length ? `<section class="related"><h2>More ${escape(d.category)} deals</h2><div class="grid">${rel}</div></section>` : ''}`;
}
