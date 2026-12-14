import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeEconomy } from '../src/game/economy.js';
import { createPatrolRoute } from '../src/game/npc-system.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const missionBoard = read('src/game/mission-board.js');
const game = read('src/game/index.js');
const story = read('src/game/story-mode.js');
const saveState = read('src/game/save-state.js');
const phone = read('src/phone/link.js');
const economySource = read('src/game/economy.js');
const npcsSource = read('src/game/npc-system.js');
const shopSource = read('src/game/shop.js');
const wardrobeSource = read('src/game/wardrobe.js');
const activitiesSource = read('src/game/activities.js');
const dialogueAudioSource = read('src/game/dialogue-audio.js');
const dialogueManifest = JSON.parse(read('public/audio/dialogue/manifest.json'));
const multiplayerClient = read('src/game/multiplayer.js');
const multiplayerServer = read('server/multiplayer-server.js');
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
assert.match(game, /makeMultiplayer\(G, world\)/);
assert.match(game, /world\.multiplayer\.update\(dt\)/);
assert.match(game, /world\.multiplayer\.blocksGame/);
assert.match(multiplayerClient, /room:create/);
assert.match(multiplayerClient, /room:join/);
assert.match(multiplayerClient, /player:update/);
assert.match(multiplayerServer, /ROOM_SIZE_LIMIT = 8/);
assert.match(multiplayerServer, /room:player-update/);
assert.match(game, /makeMissionBoard\(G, world\)/);
assert.match(game, /makeSaveState\(G, world\)/);
assert.match(game, /makeEconomy\(G, world\)/);
assert.match(game, /makeNpcSystem\(G, world\)/);
assert.match(game, /makeShop\(G, world\)/);
assert.match(game, /makeWardrobe\(G, world\)/);
assert.match(game, /makeActivities\(G, world\)/);
assert.match(game, /makeDialogueAudio\(\)/);
assert.match(game, /activityTarget = world\.activities\.markedPos\(\)/);
assert.match(game, /modalWasOpen/);
assert.match(game, /world\.save\.update\(dt\)/);
assert.match(saveState, /localStorage\.setItem/);
assert.match(saveState, /SAVE \/ CHECKPOINTS/);
assert.match(saveState, /HISTORY_LIMIT/);
assert.match(saveState, /data\.economy = world\.economy/);
assert.match(saveState, /world\.npcs\?\.restore/);
assert.match(saveState, /data\.wardrobe = world\.wardrobe/);
assert.match(saveState, /data\.activities = world\.activities/);
assert.match(npcsSource, /dialogueAudio\?\.play/);
assert.match(wardrobeSource, /char\.setJacket/);
assert.match(wardrobeSource, /EQUIPPED:/);
assert.match(activitiesSource, /Photo Walk/);
assert.match(activitiesSource, /Courier Loop/);
assert.match(activitiesSource, /City Explorer/);
assert.match(dialogueAudioSource, /audio\/dialogue\/manifest\.json/);
assert.equal(dialogueManifest.version, 1);
assert.deepEqual(dialogueManifest.clips, {}, 'No ElevenLabs audio should be generated without explicit approval');
assert.match(economySource, /STORE_CATALOG/);
assert.match(npcsSource, /CITY CONTACT/);
assert.match(npcsSource, /updateContact\(contact, dt\)/);
assert.match(npcsSource, /relationships\[active\.id\]/);
assert.match(npcsSource, /positions: Object\.fromEntries/);
assert.match(npcsSource, /saved\.relationships/);
assert.match(npcsSource, /saved\.positions/);
assert.match(npcsSource, /patrolPoints:/);

const patrolHome = { x: 10, z: 20 };
const clearRoute = createPatrolRoute(patrolHome, 'maya');
assert.equal(clearRoute.length, 6, 'A clear patrol area should produce six patrol points');
assert.deepEqual(createPatrolRoute(patrolHome, 'maya'), clearRoute, 'NPC patrol routes should be deterministic');
const safeRoute = createPatrolRoute(patrolHome, 'elliot', (x, z) => {
  if (x > patrolHome.x + 0.1) return 'road';
  if (z > patrolHome.z + 0.1) return 'water';
  if (x < patrolHome.x - 0.1 && z > patrolHome.z - 0.1) return 'lot';
  return 'sidewalk';
});
assert.ok(safeRoute.length >= 1, 'NPC should retain a safe fallback point when the route is obstructed');
for (const point of safeRoute) {
  const surface = point.x > patrolHome.x + 0.1 ? 'road'
    : point.z > patrolHome.z + 0.1 ? 'water'
    : point.x < patrolHome.x - 0.1 && point.z > patrolHome.z - 0.1 ? 'lot' : 'sidewalk';
  assert.ok(!['road', 'lot', 'water'].includes(surface), 'NPC routes must not use blocked surfaces');
}
assert.match(shopSource, /TIMES SQUARE STORE/);
assert.match(shopSource, /G\.world\?\.landmarks\?\.nvidia/);
assert.match(shopSource, /removeBuildingCollision\(\)/);
assert.match(shopSource, /restoreBuildingCollision\(\)/);
assert.match(shopSource, /buildInteriorCollision\(\)/);
assert.match(shopSource, /constrainInterior\(\)/);
assert.match(shopSource, /store:entered/);
assert.match(saveState, /data\.shop = world\.shop/);
assert.match(saveState, /world\.shop\?\.restore/);
assert.match(game, /world\.shop\.constrainInterior/);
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
assert.equal(economy.serialize().transactions[0].amount, -300, 'Purchases should retain a negative transaction amount');
assert.equal(restoredEconomy.serialize().transactions[0].amount, -300, 'Transaction history should preserve signed values');
assert.match(story, /serialize\(\)/);
assert.match(story, /restore\(saved\)/);
assert.match(missionBoard, /serialize\(\)/);
assert.match(missionBoard, /restore\(saved\)/);
assert.match(phone, /__RUNOFF_PHONE__/);
assert.match(phone, /\/__phone\/pairing/);
assert.equal(packageJson.scripts['test:offline'], 'node tools/check-offline.mjs');
assert.doesNotMatch(workflow, /deploy-pages|upload-pages-artifact|configure-pages/);
assert.match(workflow, /pnpm test:offline/);

console.log('Game checks passed: solo missions, autosaves, NPC trust and patrol routes, enterable store, wardrobe, activities, local voices, phone controller and multiplayer room integration.');
