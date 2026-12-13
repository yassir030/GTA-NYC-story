import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const missionBoard = read('src/game/mission-board.js');
const game = read('src/game/index.js');
const story = read('src/game/story-mode.js');
const saveState = read('src/game/save-state.js');
const phone = read('src/phone/link.js');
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
assert.match(game, /world\.save\.update\(dt\)/);
assert.match(saveState, /localStorage\.setItem/);
assert.match(saveState, /SAVE \/ CHECKPOINTS/);
assert.match(saveState, /HISTORY_LIMIT/);
assert.match(story, /serialize\(\)/);
assert.match(story, /restore\(saved\)/);
assert.match(missionBoard, /serialize\(\)/);
assert.match(missionBoard, /restore\(saved\)/);
assert.match(phone, /__RUNOFF_PHONE__/);
assert.match(phone, /\/__phone\/pairing/);
assert.equal(packageJson.scripts['test:offline'], 'node tools/check-offline.mjs');
assert.doesNotMatch(workflow, /deploy-pages|upload-pages-artifact|configure-pages/);
assert.match(workflow, /pnpm test:offline/);

console.log('Offline checks passed: 12 solo missions, local autosaves and checkpoints, no multiplayer runtime, local phone-controller relay and no Pages deployment.');
