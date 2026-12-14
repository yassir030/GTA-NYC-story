import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeEconomy } from '../src/game/economy.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const missionBoard = read('src/game/mission-board.js');
const game = read('src/game/index.js');
const story = read('src/game/story-mode.js');
const saveState = read('src/game/save-state.js');
const phone = read('src/phone/link.js');
const economySource = read('src/game/economy.js');
const npcsSource = read('src/game/npc-system.js');
const shopSource = read('src/game/shop.js');
const packageJson = JSON.parse(read('package.json'));
const workflow = read('.github/workflows/deploy-pages.yml');

const soloIds = [
  'courier', 'taxi', 'sprint', 'broadway-rally', 'pedestrian-dash',
  'uptown-express', 'subway-dash', 'skyline-tour', 'cross-town',
  'park-loop', 'night-shift', 'grand-tour',
];
for (const id of soloIds) assert.ok(missionBoard.includes("id: '" + id + "'"), 'Missing solo mission: ' + id);
assert.equal((missionBoard.match(/mode: 'coop'/g) || []).length, 0, 'Co-op missions must be removed');
assert.match(missionBoard, /SOLO MISSIONS/);
assert.match(missionBoard, /MISSION COMPLETE/);
assert.match(missionBoard, /markedPos\(\)/);
assert.doesNotMatch(game, /makeMultiplayer|multiplayer\.update|multiplayer\.js/);
assert.match(game, /makeMissionBoard\(G, world\)/);
assert.match(game, /makeSaveState\(G, world\)/);
assert.match(game, /makeEconomy\(G, world\)/);
assert.match(game, /makeNpcSystem\(G, world\)/);
assert.match(game, /makeShop\(G, world\)/);
assert.match(game, /modalWasOpen/);
assert.match(game, /world\.save\.update\(dt\)/);
assert.match(saveState, /localStorage\.setItem/);
assert.match(saveState, /SAVE \/ CHECKPOINTS/);
assert.match(saveState, /HISTORY_LIMIT/);
assert.match(saveState, /data\.economy = world\.economy/);
assert.match(saveState, /world\.npcs\?\.restore/);
assert.match(economySource, /STORE_CATALOG/);
assert.match(npcsSource, /CITY CONTACT/);
assert.match(shopSource, /TIMES SQUARE STORE/);
assert.match(missionBoard, /reward: success \? old\.contract\.reward : 0/);
assert.match(story, /reward: old\.reward/);

const handlers = new Map();
const fakeEvents = { on(name, fn) { handlers.set(name, fn); } };
const economy = makeEconomy({ events: fakeEvents }, {});
assert.equal(economy.cash, 1500, 'New saves start with the expected wallet balance');
assert.equal(economy.purchase('nyc-cap').ok, true, 'A purchase should deduct cash and add an item');
assert.equal(economy.has('nyc-cap'), true);
assert.equal(economy.cash, 1200);
assert.equal(economy.purchase('nyc-cap').ok, false, 'An item cannot be purchased twice');
handlers.get('mission')({ phase: 'story-complete', reward: 400 });
assert.equal(economy.cash, 1600, 'Story rewards should increase the wallet');
const economySave = economy.serialize();
const restoredEconomy = makeEconomy({ events: { on() {} } }, {}, economySave);
assert.equal(restoredEconomy.cash, 1600, 'Wallet state should survive save/restore');
assert.equal(restoredEconomy.has('nyc-cap'), true, 'Inventory should survive save/restore');
assert.match(story, /serialize\(\)/);
assert.match(story, /restore\(saved\)/);
assert.match(missionBoard, /serialize\(\)/);
assert.match(missionBoard, /restore\(saved\)/);
assert.match(phone, /__RUNOFF_PHONE__/);
assert.match(phone, /\/__phone\/pairing/);
assert.equal(packageJson.scripts['test:offline'], 'node tools/check-offline.mjs');
assert.doesNotMatch(workflow, /deploy-pages|upload-pages-artifact|configure-pages/);
assert.match(workflow, /pnpm test:offline/);

console.log('Offline checks passed: solo missions, autosaves, NPC contacts, store purchases, persistent wallet/inventory, phone controller and no Pages deployment.');
