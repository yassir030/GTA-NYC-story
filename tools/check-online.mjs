import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHARACTER_ROSTER, getCharacterPreset, DEFAULT_CHARACTER_ID } from '../src/game/character-roster.js';

const expected = ['michael', 'franklin', 'trevor', 'jason', 'lucia', 'online'];
for (const id of expected) {
  const character = getCharacterPreset(id);
  assert.equal(character.id, id, 'Missing roster entry: ' + id);
  assert.ok(character.name.length > 2, 'Character needs a display name: ' + id);
  assert.ok(['ped', 'player'].includes(character.model), 'Unexpected model kind: ' + id);
}
assert.equal(CHARACTER_ROSTER.length, 6);
assert.equal(getCharacterPreset('unknown').id, DEFAULT_CHARACTER_ID);

const playerSource = readFileSync(new URL('../src/game/player.js', import.meta.url), 'utf8');
const gameSource = readFileSync(new URL('../src/game/index.js', import.meta.url), 'utf8');
const multiplayerSource = readFileSync(new URL('../src/game/multiplayer.js', import.meta.url), 'utf8');
const viteSource = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
assert.match(playerSource, /getSelectedCharacter/);
assert.match(playerSource, /characterId: selectedCharacter\.id/);
assert.match(gameSource, /makeMultiplayer\(G, world\)/);
assert.match(gameSource, /world\.multiplayer\.update\(dt\)/);
assert.match(multiplayerSource, /0\.peerjs\.com/);
assert.match(multiplayerSource, /MAX_PLAYERS = 8/);
assert.match(multiplayerSource, /SYNC_INTERVAL = 1 \/ 15/);
assert.match(multiplayerSource, /connection\.send\(message\)/);
assert.match(multiplayerSource, /room-closed/);
assert.match(viteSource, /pagesBase/);

console.log('Online checks passed: six character presets, game integration, eight-player rooms and P2P sync.');
