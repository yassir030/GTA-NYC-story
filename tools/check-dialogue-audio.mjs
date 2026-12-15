import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [manifest, plan, npcSource] = await Promise.all([
  readFile(path.join(root, 'public/audio/dialogue/manifest.json'), 'utf8').then(JSON.parse),
  readFile(path.join(root, 'public/audio/dialogue/voice-plan.json'), 'utf8').then(JSON.parse),
  readFile(path.join(root, 'src/game/npc-system.js'), 'utf8'),
]);

assert.equal(plan.status, 'generated_and_uploaded', 'voice plan should record uploaded audio');
assert.equal(plan.clips.length, 12, 'expected twelve NPC dialogue clips');
assert.equal(Object.keys(manifest.clips).length, 12, 'manifest should contain twelve clips');

for (const clip of plan.clips) {
  assert.ok(clip.id && clip.text && clip.file, 'each planned clip needs an id, text and file');
  assert.equal(manifest.clips[clip.id], clip.file, `manifest path mismatch for ${clip.id}`);
  assert.ok(clip.file.startsWith('/audio/dialogue/') && clip.file.endsWith('.mp3'), `invalid local audio path for ${clip.id}`);
  const filePath = path.join(root, 'public', clip.file.slice(1));
  const fileInfo = await stat(filePath);
  assert.ok(fileInfo.isFile() && fileInfo.size > 1000, `missing or empty audio file: ${filePath}`);
  assert.ok(npcSource.includes(clip.text), `NPC dialogue text does not match the audio for ${clip.id}`);
}
for (const id of Object.keys(manifest.clips)) {
  assert.ok(plan.clips.some((clip) => clip.id === id), `manifest contains an unknown clip: ${id}`);
}
console.log('Dialogue audio check passed: 12 local MP3 files, manifest entries and NPC lines match.');
