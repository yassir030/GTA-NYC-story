import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(root, 'tools/dialogue-audio-sources.json');
const manifestPath = resolve(root, 'public/audio/dialogue/manifest.json');
const planPath = resolve(root, 'public/audio/dialogue/voice-plan.json');
const markerPath = resolve(root, '.voice-assets-synced');

const plan = JSON.parse(readFileSync(planPath, 'utf8'));
const expectedIds = plan.clips.map((clip) => clip.id);

async function validateExistingAssets() {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.version, 1, 'Dialogue manifest version must be 1');
  for (const clip of plan.clips) {
    assert.equal(manifest.clips?.[clip.id], clip.file, 'Missing manifest entry for ' + clip.id);
    const path = resolve(root, 'public', clip.file.replace(/^\/+/, ''));
    assert.ok(existsSync(path), 'Missing committed audio file: ' + clip.file);
    assert.ok(statSync(path).size > 512, 'Audio file is empty or truncated: ' + clip.file);
  }
  console.log('All 12 generated dialogue audio files are already present and valid.');
}

if (!existsSync(sourcePath)) {
  await validateExistingAssets();
} else {
  const sources = JSON.parse(readFileSync(sourcePath, 'utf8'));
  assert.equal(sources.version, 1);
  assert.equal(sources.clips.length, 12);
  assert.deepEqual(sources.clips.map((clip) => clip.id), expectedIds, 'Source files must cover the planned clips in order');

  const manifest = { version: 1, clips: {} };
  for (const clip of sources.clips) {
    assert.ok(clip.url.startsWith('https://elevenlabsusercontent.com/'), 'Unexpected audio host for ' + clip.id);
    const response = await fetch(clip.url, { redirect: 'follow' });
    if (!response.ok) { const details = (await response.text()).slice(0, 1000); throw new Error('Download failed for ' + clip.id + ': HTTP ' + response.status + ' — ' + details); }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length <= 512) throw new Error('Downloaded audio is empty or truncated: ' + clip.id);
    const isId3 = bytes.length >= 3 && bytes.subarray(0, 3).toString('ascii') === 'ID3';
    const isMpegFrame = bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
    if (!isId3 && !isMpegFrame) throw new Error('Downloaded file is not a recognizable MP3: ' + clip.id);
    const relative = clip.file.replace(/^\/+/, '');
    const destination = resolve(root, 'public', relative);
    writeFileSync(destination, bytes);
    manifest.clips[clip.id] = clip.file;
    console.log(clip.id + ': ' + bytes.length + ' bytes');
  }

  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  const currentPlan = JSON.parse(readFileSync(planPath, 'utf8'));
  const byId = Object.fromEntries(sources.clips.map((clip) => [clip.id, clip]));
  currentPlan.clips = currentPlan.clips.map((clip) => {
    const source = byId[clip.id];
    return {
      ...clip,
      file: source.file,
      text: source.text,
      generation_id: source.generation_id,
      duration_seconds: source.duration_seconds,
      credits: source.credits,
      voice_id: source.voice_id,
    };
  });
  currentPlan.status = 'generated';
  currentPlan.note = 'All 12 generated NPC dialogue clips are stored locally in this repository. The game plays the files from the local manifest and never calls ElevenLabs at runtime.';
  currentPlan.credits_billed = sources.billing.total_credits_billed;
  currentPlan.selected_clips_credits = sources.billing.selected_clips_credits;
  currentPlan.discarded_take_credits = sources.billing.discarded_take_credits;
  currentPlan.credit_limit = sources.billing.credit_limit;
  currentPlan.credits_remaining = sources.billing.credits_remaining;
  currentPlan.generated_at = '2026-12-14';
  writeFileSync(planPath, JSON.stringify(currentPlan, null, 2) + '\n');

  unlinkSync(sourcePath);
  writeFileSync(markerPath, 'downloaded\n');
  console.log('Downloaded and registered all generated NPC dialogue clips.');
}
