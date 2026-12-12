// Playable character presets for GTA Times Square.
// The repository's own stylised character assets are used; these are not Rockstar models or exact likenesses.
export const CHARACTER_ROSTER = Object.freeze([
  { id: 'michael', name: 'Michael De Santa', game: 'GTA V', role: 'Story protagonist', description: 'Formal city style, based on the existing suit-wearing character asset.', model: 'ped', variant: 15 },
  { id: 'franklin', name: 'Franklin Clinton', game: 'GTA V', role: 'Story protagonist', description: 'Streetwear look, based on the existing hoodie-wearing character asset.', model: 'ped', variant: 27 },
  { id: 'trevor', name: 'Trevor Philips', game: 'GTA V', role: 'Story protagonist', description: 'Rugged older look, based on the existing bomber-jacket character asset.', model: 'ped', variant: 6 },
  { id: 'jason', name: 'Jason Duval', game: 'GTA VI', role: 'Story protagonist', description: 'Casual city look, based on the existing character asset.', model: 'ped', variant: 31 },
  { id: 'lucia', name: 'Lucia Caminos', game: 'GTA VI', role: 'Story protagonist', description: 'Distinct feminine character style, based on the existing character asset.', model: 'ped', variant: 39 },
  { id: 'online', name: 'Online Avatar', game: 'GTA Online style', role: 'Original player character', description: 'The detailed original lead model, with the project’s leather jacket.', model: 'player', variant: 0 },
]);

export const DEFAULT_CHARACTER_ID = 'franklin';
const CHARACTER_STORAGE_KEY = 'gta-ts-character';

export function getCharacterPreset(id) {
  return CHARACTER_ROSTER.find((character) => character.id === id)
    || CHARACTER_ROSTER.find((character) => character.id === DEFAULT_CHARACTER_ID);
}

export function getSelectedCharacter() {
  let selected = DEFAULT_CHARACTER_ID;
  if (typeof window !== 'undefined') {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('character');
      const fromStorage = window.localStorage.getItem(CHARACTER_STORAGE_KEY);
      selected = fromUrl || fromStorage || DEFAULT_CHARACTER_ID;
    } catch {
      // Private browsing or a restricted storage context: use the default preset.
    }
  }
  return getCharacterPreset(selected);
}
