import assert from 'node:assert/strict';
import {
  CHARACTER_IDS, VEHICLE_TYPES, ROOM_SIZE_LIMIT,
  normalizeName, normalizeCharacterId, normalizePlayerState,
} from './multiplayer-server.js';

assert.equal(ROOM_SIZE_LIMIT, 8);
assert.ok(CHARACTER_IDS.includes('michael'));
assert.ok(CHARACTER_IDS.includes('franklin'));
assert.ok(CHARACTER_IDS.includes('trevor'));
assert.ok(CHARACTER_IDS.includes('jason'));
assert.ok(CHARACTER_IDS.includes('lucia'));
assert.equal(normalizeName('  Alex   Player  '), 'Alex Player');
assert.equal(normalizeName('<script>alert(1)</script>'), 'scriptalert(1)/script');
assert.equal(normalizeName(''), 'Player');
assert.equal(normalizeCharacterId('jason'), 'jason');
assert.equal(normalizeCharacterId('unlisted-character'), 'franklin');

const valid = normalizePlayerState({
  x: -120, y: 1.2, z: 85, yaw: Math.PI * 3,
  mode: 'car', characterId: 'lucia', vehicleType: 'suv', vehicleColor: 11,
});
assert.ok(valid);
assert.equal(valid.mode, 'car');
assert.equal(valid.characterId, 'lucia');
assert.equal(valid.vehicleType, 'suv');
assert.equal(valid.vehicleColor, 11);
assert.ok(Math.abs(valid.yaw - Math.PI) < 1e-8);
assert.equal(normalizePlayerState({ x: NaN, z: 0, yaw: 0 }), null);
assert.equal(normalizePlayerState({ x: 9000, z: 0, yaw: 0 }), null);
assert.equal(normalizePlayerState({ x: 0, z: 9000, yaw: 0 }), null);
assert.equal(normalizePlayerState({ x: 0, z: 0, yaw: Infinity }), null);
assert.ok(VEHICLE_TYPES.includes('sedan'));
assert.ok(VEHICLE_TYPES.includes('pickup'));

console.log('Multiplayer relay validation passed: room capacity, player names, character IDs and synced state.');
