// Player wardrobe: owned shop items become visible low-poly attachments on the existing character rig.
import * as THREE from 'three';

const COLORS = {
  hoodie: 0x285e72, cap: 0x1e293b, glasses: 0x111820,
  shoes: 0x20262d, backpack: 0x344c55,
};

export function makeWardrobe(G, world) {
  const char = world.player.char;
  const baseJacket = !!char.jacket;
  const attachments = [];
  let equipped = {};

  function clearAttachments() {
    for (const mesh of attachments) {
      mesh.parent?.remove(mesh);
      mesh.geometry?.dispose?.();
      if (mesh.material && !Array.isArray(mesh.material)) mesh.material.dispose?.();
    }
    attachments.length = 0;
  }
  function attach(boneName, geometry, material, position = [0, 0, 0], scale = [1, 1, 1]) {
    const parent = char.bones?.[boneName] || char.group;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    parent.add(mesh);
    attachments.push(mesh);
  }
  function material(color, roughness = 0.88) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
  }
  function apply() {
    clearAttachments();
    const jacketOn = equipped.outerwear === 'leather-jacket' || baseJacket;
    char.setJacket?.(jacketOn);

    if (equipped.top === 'city-hoodie') {
      attach('spine2', new THREE.BoxGeometry(0.48, 0.46, 0.27), material(COLORS.hoodie), [0, 0.02, -0.02]);
      attach('neck', new THREE.TorusGeometry(0.09, 0.025, 5, 9), material(COLORS.hoodie), [0, -0.035, -0.02], [1, 0.7, 0.7]);
    }
    if (equipped.shoes === 'street-sneakers') {
      const m = material(COLORS.shoes);
      for (const side of ['L', 'R']) attach('foot' + side, new THREE.BoxGeometry(0.17, 0.09, 0.27), m.clone(), [0, -0.035, 0.065]);
      m.dispose();
    }
    if (equipped.headwear === 'nyc-cap') {
      const m = material(COLORS.cap);
      attach('head', new THREE.SphereGeometry(0.145, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, 0.115, 0]);
      attach('head', new THREE.CylinderGeometry(0.15, 0.15, 0.018, 12), m.clone(), [0, 0.075, 0.045]);
    }
    if (equipped.eyewear === 'sunglasses') {
      const m = material(COLORS.glasses, 0.3);
      attach('head', new THREE.BoxGeometry(0.095, 0.052, 0.025), m, [-0.071, 0.015, 0.105]);
      attach('head', new THREE.BoxGeometry(0.095, 0.052, 0.025), m.clone(), [0.071, 0.015, 0.105]);
      attach('head', new THREE.BoxGeometry(0.055, 0.018, 0.02), m.clone(), [0, 0.018, 0.105]);
    }
    if (equipped.backpack === 'city-backpack') {
      attach('spine3', new THREE.BoxGeometry(0.3, 0.38, 0.15), material(COLORS.backpack), [0, -0.17, -0.15]);
      attach('spine3', new THREE.BoxGeometry(0.34, 0.045, 0.17), material(0x182b34), [0, -0.01, -0.15]);
    }
  }

  const root = document.createElement('div');
  root.id = 'ts-wardrobe';
  root.innerHTML = `
    <button class="launch" type="button">WARDROBE <span>(C)</span></button>
    <div class="shade"><section class="panel" role="dialog" aria-modal="true" aria-label="Wardrobe">
      <header><div><div class="eyebrow">YOUR CHARACTER</div><h2>Wardrobe</h2></div><button class="close" type="button" aria-label="Close">×</button></header>
      <p class="intro">Equip the clothing and accessories you own. New items can be bought at the Times Square store.</p>
      <div class="outfit"></div><div class="items"></div>
    </section></div>`;
  const style = document.createElement('style');
  style.textContent = `
    #ts-wardrobe{position:fixed;inset:0;z-index:132;font-family:Arial,sans-serif;color:#f4f8fc;pointer-events:none}
    #ts-wardrobe .launch{position:fixed;right:14px;top:158px;pointer-events:auto;background:rgba(7,20,28,.9);border:1px solid #83d5ff;color:#b9e8ff;padding:9px 12px;font-size:10px;font-weight:900;letter-spacing:.12em;cursor:pointer}
    #ts-wardrobe .launch span{opacity:.6}
    #ts-wardrobe .shade{position:absolute;inset:0;display:none;place-items:center;padding:16px;background:rgba(0,0,0,.76);backdrop-filter:blur(8px);pointer-events:auto}
    #ts-wardrobe.open .shade{display:grid}
    #ts-wardrobe .panel{width:min(94vw,700px);max-height:90vh;overflow:auto;padding:22px;background:linear-gradient(145deg,#172b3b,#08121d);border:1px solid #83d5ff80;box-shadow:0 24px 80px #000b}
    #ts-wardrobe header{display:flex;justify-content:space-between;align-items:flex-start}
    #ts-wardrobe .eyebrow{font-size:10px;font-weight:900;letter-spacing:.22em;color:#83d5ff}
    #ts-wardrobe h2{margin:7px 0 0;font-size:27px;text-transform:uppercase}
    #ts-wardrobe .close{border:0;background:none;color:white;font-size:28px;cursor:pointer}
    #ts-wardrobe .intro{color:#afc4ce;font-size:13px;line-height:1.55}
    #ts-wardrobe .outfit{margin:12px 0;padding:10px 12px;background:#83d5ff12;border:1px solid #83d5ff55;color:#b9e8ff;font-size:11px;font-weight:900;letter-spacing:.08em}
    #ts-wardrobe .items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    #ts-wardrobe .item{padding:13px;background:#ffffff09;border:1px solid #ffffff20}
    #ts-wardrobe .item b{display:block;font-size:13px}
    #ts-wardrobe .item small{display:block;margin:5px 0;color:#9eb4c2;font-size:10px;letter-spacing:.12em;text-transform:uppercase}
    #ts-wardrobe .item button{width:100%;margin-top:7px;padding:9px;border:1px solid #83d5ff;background:#83d5ff;color:#071521;font-weight:900;letter-spacing:.08em;cursor:pointer}
    #ts-wardrobe .item button.off{background:transparent;color:#b9e8ff}
    #ts-wardrobe .empty{color:#9eb4c2;font-size:12px;padding:18px;border:1px dashed #ffffff30}
    @media(max-width:520px){#ts-wardrobe .panel{padding:18px 13px}#ts-wardrobe .items{grid-template-columns:1fr}}
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);
  const $ = (selector) => root.querySelector(selector);
  const api = {
    get blocksGame() { return root.classList.contains('open'); },
    open() { root.classList.add('open'); render(); document.exitPointerLock?.(); },
    close() { root.classList.remove('open'); },
    update() {
      if (api.blocksGame) {
        if (G.input.pressed('Escape')) api.close();
        return;
      }
      $('.launch').style.display = world.mission?.phase === 'title' || world.player.mode !== 'foot' ? 'none' : '';
      if (world.player.mode === 'foot' && G.input.pressed('KeyC')) api.open();
    },
    serialize() { return { equipped: { ...equipped } }; },
    restore(saved) {
      if (!saved || typeof saved !== 'object' || !saved.equipped) return;
      const owned = new Set(world.economy.inventory);
      equipped = Object.fromEntries(Object.entries(saved.equipped).filter(([slot, id]) => owned.has(id) && world.economy.catalog.some((item) => item.id === id && item.slot === slot)));
      apply();
      render();
    },
    debugState() { return { equipped: { ...equipped } }; },
  };

  function render() {
    const owned = world.economy.catalog.filter((item) => world.economy.has(item.id));
    const slots = ['outerwear', 'top', 'shoes', 'headwear', 'eyewear', 'backpack'];
    $('.outfit').textContent = 'EQUIPPED: ' + (slots.map((slot) => equipped[slot]).filter(Boolean).join(' · ') || 'DEFAULT OUTFIT');
    const list = $('.items');
    list.replaceChildren();
    if (!owned.length) {
      const empty = document.createElement('p'); empty.className = 'empty'; empty.textContent = 'You have no clothing or accessories yet. Visit the city store to buy your first item.';
      list.append(empty); return;
    }
    for (const item of owned) {
      const active = equipped[item.slot] === item.id;
      const card = document.createElement('article'); card.className = 'item';
      const name = document.createElement('b'); name.textContent = item.name;
      const meta = document.createElement('small'); meta.textContent = item.category + ' · ' + item.slot;
      const button = document.createElement('button'); button.className = active ? 'off' : ''; button.textContent = active ? 'UNEQUIP' : 'EQUIP';
      button.addEventListener('click', () => {
        if (active) delete equipped[item.slot];
        else equipped[item.slot] = item.id;
        apply(); world.save?.save(false); render();
      });
      card.append(name, meta, button); list.append(card);
    }
  }

  $('.launch').addEventListener('click', api.open);
  $('.close').addEventListener('click', api.close);
  root.querySelector('.shade').addEventListener('click', (event) => { if (event.target === root.querySelector('.shade')) api.close(); });
  apply();
  return api;
}
