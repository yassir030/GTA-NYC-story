// Shared wallet and inventory for story rewards and physical shops.
// The state is serialized by save-state.js, so older version-1 saves remain compatible.
export const STORE_CATALOG = Object.freeze([
  { id: 'leather-jacket', name: 'Leather jacket', category: 'Clothing', description: 'A classic city jacket.', price: 900, slot: 'outerwear' },
  { id: 'city-hoodie', name: 'City hoodie', category: 'Clothing', description: 'A comfortable everyday hoodie.', price: 650, slot: 'top' },
  { id: 'street-sneakers', name: 'Street sneakers', category: 'Clothing', description: 'Light shoes for exploring the city.', price: 550, slot: 'shoes' },
  { id: 'nyc-cap', name: 'NYC cap', category: 'Accessories', description: 'A simple cap with a city look.', price: 300, slot: 'headwear' },
  { id: 'sunglasses', name: 'Sunglasses', category: 'Accessories', description: 'Dark lenses for bright city days.', price: 250, slot: 'eyewear' },
  { id: 'city-backpack', name: 'City backpack', category: 'Accessories', description: 'Extra room for your city essentials.', price: 400, slot: 'backpack' },
]);

const ITEM_IDS = new Set(STORE_CATALOG.map((item) => item.id));
const clampCash = (value) => Math.max(0, Math.min(999999999, Math.floor(Number(value) || 0)));
const clampTransaction = (value) => Math.max(-999999999, Math.min(999999999, Math.trunc(Number(value) || 0)));
const uniqueItems = (items) => [...new Set((Array.isArray(items) ? items : []).filter((id) => ITEM_IDS.has(id)))];

export function makeEconomy(G, world, initial = null) {
  let state = {
    cash: 1500,
    inventory: [],
    rewardsTotal: 0,
    transactions: [],
  };

  function normalize(saved) {
    if (!saved || typeof saved !== 'object') return;
    state = {
      cash: clampCash(saved.cash ?? state.cash),
      inventory: uniqueItems(saved.inventory),
      rewardsTotal: clampCash(saved.rewardsTotal),
      transactions: Array.isArray(saved.transactions)
        ? saved.transactions.slice(-30).filter((entry) => entry && typeof entry.label === 'string').map((entry) => ({
          label: entry.label.slice(0, 80),
          amount: clampTransaction(entry.amount),
          at: Number(entry.at) || 0,
        }))
        : [],
    };
  }
  normalize(initial);

  let wallet = null;
  if (typeof document !== 'undefined') {
    wallet = document.createElement('div');
    wallet.id = 'ts-wallet';
    wallet.setAttribute('aria-live', 'polite');
    wallet.style.cssText = 'position:fixed;z-index:111;right:14px;top:14px;padding:9px 13px;background:rgba(7,20,28,.88);border:1px solid rgba(85,216,208,.72);color:#8ef7ed;font:900 12px/1.2 Arial,sans-serif;letter-spacing:.08em;pointer-events:none;text-shadow:0 1px 5px #000';
    document.body.appendChild(wallet);
  }

  function refresh() {
    if (wallet) wallet.textContent = 'WALLET  $' + state.cash.toLocaleString();
  }
  function record(label, amount) {
    state.transactions.push({ label: String(label || 'Transaction').slice(0, 80), amount: clampTransaction(amount), at: Date.now() });
    state.transactions = state.transactions.slice(-30);
    refresh();
  }
  function credit(amount, reason = 'City reward') {
    const value = clampCash(amount);
    if (!value) return false;
    state.cash = clampCash(state.cash + value);
    state.rewardsTotal = clampCash(state.rewardsTotal + value);
    record(reason, value);
    return true;
  }
  function purchase(itemId) {
    const item = STORE_CATALOG.find((entry) => entry.id === itemId);
    if (!item) return { ok: false, reason: 'Item not found.' };
    if (state.inventory.includes(item.id)) return { ok: false, reason: 'You already own this item.' };
    if (state.cash < item.price) return { ok: false, reason: 'Not enough cash.' };
    state.cash -= item.price;
    state.inventory.push(item.id);
    record('Bought ' + item.name, -item.price);
    return { ok: true, item, cash: state.cash };
  }
  function restore(saved) {
    if (!saved || typeof saved !== 'object') return;
    normalize(saved);
    refresh();
  }

  G.events?.on?.('mission', (event) => {
    if (!event || !['contract-complete', 'story-complete'].includes(event.phase)) return;
    credit(event.reward, event.phase === 'story-complete' ? 'Story mission reward' : 'Solo contract reward');
  });

  refresh();
  return {
    get cash() { return state.cash; },
    get inventory() { return [...state.inventory]; },
    get rewardsTotal() { return state.rewardsTotal; },
    get catalog() { return STORE_CATALOG; },
    has(itemId) { return state.inventory.includes(itemId); },
    credit,
    purchase,
    serialize() { return { cash: state.cash, inventory: [...state.inventory], rewardsTotal: state.rewardsTotal, transactions: state.transactions.map((entry) => ({ ...entry })) }; },
    restore,
    debugState() { return { cash: state.cash, inventory: [...state.inventory], rewardsTotal: state.rewardsTotal }; },
  };
}
