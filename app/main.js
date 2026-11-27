// Router and filters for the deal finder. The list lives at #/ and each deal
// at #/deal/<id>. List state (search, category, store, discount, verdict,
// sort) rides in the hash query string, so a filtered view is shareable and
// a screenshot can open it directly, e.g. #/?cat=Audio&sort=discount.

import { deals, verdictOf } from './data.js';
import { listPage, dealPage } from './views.js';

const view = document.getElementById('view');
const SORT_LABELS = {
  discount: 'biggest discount',
  saving: 'biggest saving ($)',
  'price-asc': 'lowest price',
  'price-desc': 'highest price',
  az: 'name A–Z',
};

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  const params = new URLSearchParams(query ?? '');
  const parts = path.split('/').filter(Boolean);
  return { parts, params };
}

function readState(params) {
  return {
    q: params.get('q') ?? '',
    category: params.get('cat') ?? '',
    store: params.get('store') ?? '',
    min: params.get('min') ?? '',
    verdict: params.get('verdict') ?? '',
    sort: params.get('sort') ?? 'discount',
  };
}

function sortDeals(list, sort) {
  const copy = [...list];
  if (sort === 'discount') copy.sort((a, b) => b.was / b.price - a.was / a.price || b.was - b.price - (a.was - a.price));
  else if (sort === 'saving') copy.sort((a, b) => b.was - b.price - (a.was - a.price));
  else if (sort === 'price-asc') copy.sort((a, b) => a.price - b.price);
  else if (sort === 'price-desc') copy.sort((a, b) => b.price - a.price);
  else if (sort === 'az') copy.sort((a, b) => a.title.localeCompare(b.title));
  return copy;
}

function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  const min = state.min === '' ? 0 : Number(state.min);
  return sortDeals(
    deals.filter((d) => {
      if (q !== '' && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
      if (state.category !== '' && state.category !== 'All' && d.category !== state.category) return false;
      if (state.store !== '' && state.store !== 'All' && d.store !== state.store) return false;
      const v = verdictOf(d);
      if (v.pct < min) return false;
      if (state.verdict === 'newlow' && v.key !== 'newlow') return false;
      if (state.verdict === 'strong' && v.key !== 'newlow' && v.key !== 'strong') return false;
      return true;
    }),
    state.sort,
  );
}

function stats() {
  const totalSaved = deals.reduce((sum, d) => sum + (d.was - d.price), 0);
  const maxPct = Math.max(...deals.map((d) => verdictOf(d).pct));
  return {
    count: deals.length,
    stores: new Set(deals.map((d) => d.store)).size,
    maxPct,
    totalSaved: Math.round(totalSaved * 100) / 100,
  };
}

function setHash(state) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.category && state.category !== 'All') params.set('cat', state.category);
  if (state.store && state.store !== 'All') params.set('store', state.store);
  if (state.min) params.set('min', state.min);
  if (state.verdict) params.set('verdict', state.verdict);
  if (state.sort !== 'discount') params.set('sort', state.sort);
  const qs = params.toString();
  history.replaceState(null, '', '#/' + (qs ? '?' + qs : ''));
}

function render() {
  const { parts, params } = parseHash();
  if (parts[0] === 'deal' && parts[1]) {
    const d = deals.find((x) => x.id === decodeURIComponent(parts[1]));
    if (!d) {
      view.innerHTML = '<p class="empty">That deal is not on this board. <a href="#/">Back to all deals</a></p>';
      return;
    }
    const related = deals.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 3);
    view.innerHTML = dealPage(d, related);
    document.title = `${d.title} — Black Friday Deal Finder`;
    window.scrollTo(0, 0);
    return;
  }
  const state = readState(params);
  state.shown = applyFilters(state);
  state.sortLabel = SORT_LABELS[state.sort] ?? SORT_LABELS.discount;
  view.innerHTML = listPage(deals, state, stats());
  document.title = 'Black Friday Deal Finder — real deals, checked Nov 27, 2026';
  const q = document.getElementById('q');
  const store = document.getElementById('store');
  const min = document.getElementById('min');
  const verdict = document.getElementById('verdict');
  const sort = document.getElementById('sort');
  q.addEventListener('input', () => {
    state.q = q.value;
    // Re-rendering rebuilds the search box, so remember where the caret was:
    // without this, typing in the middle of a query jumps the caret to the end
    // on every keystroke.
    const start = q.selectionStart ?? q.value.length;
    const end = q.selectionEnd ?? q.value.length;
    setHash(state);
    render();
    const again = document.getElementById('q');
    again.focus();
    again.setSelectionRange(Math.min(start, again.value.length), Math.min(end, again.value.length));
  });
  store.addEventListener('change', () => {
    state.store = store.value;
    setHash(state);
    render();
  });
  min.addEventListener('change', () => {
    state.min = min.value;
    setHash(state);
    render();
  });
  verdict.addEventListener('change', () => {
    state.verdict = verdict.value;
    setHash(state);
    render();
  });
  sort.addEventListener('change', () => {
    state.sort = sort.value;
    setHash(state);
    render();
  });
  view.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.category = chip.dataset.cat === 'All' ? '' : chip.dataset.cat;
      setHash(state);
      render();
    });
  });
  const clear = document.getElementById('clear-filters');
  if (clear) {
    clear.addEventListener('click', () => {
      history.replaceState(null, '', '#/');
      render();
    });
  }
}

window.addEventListener('hashchange', render);
render();
