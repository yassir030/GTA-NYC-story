// Enterable NVIDIA flagship shop with an in-world interior, browse counter and saved shop state.
import { STORE_CATALOG } from './economy.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const finite = (n, fallback = 0) => Number.isFinite(Number(n)) ? Number(n) : fallback;

export function makeShop(G, world) {
  const store = G.world?.landmarks?.nvidia || null;
  const lot = store?.lot || null;
  const door = store?.door || G.level.anchors?.nvidia_store_door || G.level.store?.door || { x: 0, z: 0 };
  const inside = store?.inside || { x: door.x + 3, y: G.groundY(door.x + 3, door.z), z: door.z };
  const halfDoor = Math.max(0.9, finite(store?.doorWidth, 2.8) / 2);
  const hasInterior = !!(lot && Number.isFinite(lot.minX) && Number.isFinite(lot.maxX));
  const savedBuildingBoxes = [];
  const interiorSolids = [];
  const roomRef = { id: 'nvidia-shop-interior' };
  let near = false;
  let isInterior = false;

  const prompt = document.createElement('div');
  prompt.id = 'ts-shop-prompt';
  prompt.style.cssText = 'position:fixed;z-index:116;left:50%;bottom:15%;transform:translateX(-50%);display:none;padding:11px 16px;background:rgba(5,13,20,.94);border:1px solid #55d8d0;color:#8ef7ed;font:900 12px Arial,sans-serif;letter-spacing:.08em;pointer-events:none;text-align:center';
  document.body.appendChild(prompt);

  const root = document.createElement('div');
  root.id = 'ts-shop';
  root.innerHTML = `
    <div class="shade"><section class="panel" role="dialog" aria-modal="true" aria-label="City store">
      <header><div><div class="eyebrow">TIMES SQUARE STORE</div><h2>City essentials</h2></div><button class="close" type="button" aria-label="Close">×</button></header>
      <p class="intro">Browse the store, pick up clothing and accessories, and equip your purchases from the wardrobe.</p>
      <div class="wallet"></div><div class="items"></div><div class="footnote">Purchases are saved with your local game progress.</div>
    </section></div>`;
  const style = document.createElement('style');
  style.textContent = `
    #ts-shop{position:fixed;inset:0;z-index:131;display:none;font-family:Arial,sans-serif;color:#f4f8fc}
    #ts-shop.open{display:block}
    #ts-shop .shade{position:absolute;inset:0;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.74);backdrop-filter:blur(8px)}
    #ts-shop .panel{width:min(94vw,720px);max-height:90vh;overflow:auto;padding:22px;background:linear-gradient(145deg,#162d37,#07131b);border:1px solid #55d8d080;box-shadow:0 24px 80px #000b}
    #ts-shop header{display:flex;justify-content:space-between;align-items:flex-start}
    #ts-shop .eyebrow{font-size:10px;font-weight:900;letter-spacing:.22em;color:#8ef7ed}
    #ts-shop h2{margin:7px 0 0;font-size:27px;text-transform:uppercase}
    #ts-shop .close{border:0;background:none;color:white;font-size:28px;cursor:pointer}
    #ts-shop .intro{color:#afc4ce;font-size:13px;line-height:1.55}
    #ts-shop .wallet{margin:12px 0;padding:10px 12px;background:#55d8d014;border:1px solid #55d8d055;color:#8ef7ed;font-weight:900}
    #ts-shop .items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    #ts-shop .item{padding:13px;background:#ffffff09;border:1px solid #ffffff20}
    #ts-shop .item b{display:block;font-size:13px}
    #ts-shop .item small{display:block;margin:5px 0;color:#9eb4c2;font-size:10px;letter-spacing:.12em;text-transform:uppercase}
    #ts-shop .item p{min-height:32px;margin:0 0 10px;color:#bdcbd3;font-size:11px;line-height:1.4}
    #ts-shop .item button{width:100%;padding:10px;border:1px solid #55d8d0;background:#55d8d0;color:#06151a;font-weight:900;letter-spacing:.08em;cursor:pointer}
    #ts-shop .item button:disabled{background:transparent;color:#8ef7ed;opacity:.62;cursor:default}
    #ts-shop .footnote{margin-top:14px;color:#819ba7;font-size:10px}
    @media(max-width:520px){#ts-shop .panel{padding:18px 13px}#ts-shop .items{grid-template-columns:1fr}#ts-shop .item p{min-height:0}}
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);
  const $ = (selector) => root.querySelector(selector);

  function addWall(minX, maxX, minZ, maxZ, y0 = G.level.curbH, y1 = 7.4) {
    if (maxX <= minX || maxZ <= minZ) return;
    interiorSolids.push(G.collision.addBox({
      minX, maxX, minZ, maxZ, y0, y1,
      tag: 'shop-interior-wall', ref: roomRef,
    }));
  }

  function buildInteriorCollision() {
    if (!hasInterior || interiorSolids.length) return;
    const x0 = lot.minX, x1 = lot.maxX, z0 = lot.minZ, z1 = lot.maxZ;
    const thickness = 0.28, ground = G.level.curbH, ceiling = 7.4;
    const doorZ = finite(store.door.z, door.z);
    const leftDoor = doorZ - halfDoor, rightDoor = doorZ + halfDoor;

    // Existing landmark geometry already supplies the walls, glass, ceiling, floor and fixtures.
    // These invisible colliders make the real interior walkable without letting the player pass through its shell.
    addWall(x0, x1, z0, z0 + thickness, ground, ceiling);
    addWall(x0, x1, z1 - thickness, z1, ground, ceiling);
    addWall(x1 - thickness, x1, z0, z1, ground, ceiling);
    addWall(x0, x0 + thickness, z0, Math.max(z0, leftDoor), ground, ceiling);
    addWall(x0, x0 + thickness, Math.min(z1, rightDoor), z1, ground, ceiling);
    addWall(x0, x0 + thickness, leftDoor, rightDoor, 3.0, ceiling);

    // Low barriers around the display tables and the checkout counter match the existing 3D fixtures.
    const G0 = ground + 0.02;
    for (const tx of [x0 + 5, x0 + 11, x0 + 17]) {
      for (const tz of [z0 + 5, z0 + 11.5, z0 + 18, z0 + 24.5]) {
        interiorSolids.push(G.collision.addBox({
          minX: tx - 1.3, maxX: tx + 1.3, minZ: tz - 0.6, maxZ: tz + 0.6,
          y0: G0, y1: G0 + 1.3, tag: 'shop-fixture', ref: roomRef,
        }));
      }
    }
    interiorSolids.push(G.collision.addBox({
      minX: x1 - 3.4, maxX: x1 - 2.4, minZ: z0 + 3, maxZ: z0 + 12,
      y0: G0, y1: G0 + 1.05, tag: 'shop-fixture', ref: roomRef,
    }));
  }

  function removeInteriorCollision() {
    for (const solid of interiorSolids) G.collision.remove(solid);
    interiorSolids.length = 0;
  }

  function removeBuildingCollision() {
    if (!hasInterior || savedBuildingBoxes.length) return;
    const boxes = G.collision.boxes.filter((box) => box.ref === lot);
    for (const box of boxes) {
      savedBuildingBoxes.push({
        minX: box.minX, maxX: box.maxX,
        minZ: box.minZ, maxZ: box.maxZ,
        y0: box.y0, y1: box.y1, tag: box.tag, ref: box.ref,
      });
      G.collision.remove(box);
    }
  }

  function restoreBuildingCollision() {
    removeInteriorCollision();
    for (const box of savedBuildingBoxes) G.collision.addBox(box);
    savedBuildingBoxes.length = 0;
  }

  function setPlayerPosition(point, heading = Math.PI / 2) {
    const player = world.player;
    player.pos.set(point.x, G.groundY(point.x, point.z), point.z);
    player.yaw = heading;
    player.moveHeading = heading;
    player.speed = 0;
    player.cancelJump?.();
    player.char.heading = heading;
    player.char.group.rotation.y = heading;
    player.snapCamera?.();
  }

  function activateInterior(movePlayer = true) {
    if (!hasInterior || isInterior) return false;
    removeBuildingCollision();
    buildInteriorCollision();
    isInterior = true;
    if (movePlayer) setPlayerPosition(inside);
    prompt.textContent = 'WALK TO THE COUNTER TO BROWSE · E NEAR THE DOOR TO EXIT';
    world.hud.toast('Welcome inside the Times Square store');
    world.save?.save(false);
    G.events?.emit?.('store:entered', {});
    return true;
  }

  function exitInterior() {
    if (!isInterior) return false;
    const outside = { x: door.x - 1.8, z: door.z };
    restoreBuildingCollision();
    isInterior = false;
    setPlayerPosition(outside);
    near = false;
    prompt.style.display = 'none';
    world.hud.toast('You stepped back onto Times Square');
    world.save?.save(false);
    G.events?.emit?.('store:exited', {});
    return true;
  }

  const api = {
    get isOpen() { return root.classList.contains('open'); },
    get isNear() { return near; },
    get isInterior() { return isInterior; },
    open() { document.exitPointerLock?.(); root.classList.add('open'); render(); },
    close() { root.classList.remove('open'); prompt.style.display = 'none'; },
    update() {
      if (api.isOpen) {
        if (G.input.pressed('Escape')) api.close();
        return;
      }
      near = false;
      if (world.player.mode !== 'foot' || world.mission?.phase === 'title') {
        prompt.style.display = 'none';
        return;
      }

      if (isInterior && hasInterior) {
        const player = world.player.pos;
        const doorZone = Math.abs(player.z - door.z) < halfDoor + 1.0 && player.x < lot.minX + 2.8;
        const counter = { x: lot.maxX - 2.9, z: lot.minZ + 7.5 };
        const atCounter = distance(player, counter) < 3.8;
        near = doorZone || atCounter;
        if (doorZone) {
          prompt.textContent = 'E  EXIT TO TIMES SQUARE';
          prompt.style.display = 'block';
          if (G.input.pressed('KeyE')) exitInterior();
        } else if (atCounter) {
          prompt.textContent = 'E  BROWSE THE STORE';
          prompt.style.display = 'block';
          if (G.input.pressed('KeyE')) api.open();
        } else {
          prompt.style.display = 'none';
        }
        return;
      }

      const d = distance(world.player.pos, door);
      near = d < 5.2;
      if (!near) { prompt.style.display = 'none'; return; }
      prompt.textContent = 'E  ENTER THE CITY STORE';
      prompt.style.display = 'block';
      if (G.input.pressed('KeyE')) {
        if (hasInterior) activateInterior(true);
        else api.open();
      }
    },
    constrainInterior() {
      if (!isInterior || !hasInterior) return;
      const p = world.player.pos;
      p.x = Math.max(lot.minX + 0.65, Math.min(lot.maxX - 0.65, p.x));
      p.z = Math.max(lot.minZ + 0.65, Math.min(lot.maxZ - 0.65, p.z));
      p.y = G.groundY(p.x, p.z);
    },
    serialize() { return { interior: isInterior }; },
    restore(saved) {
      if (saved?.interior === true && !isInterior) {
        removeBuildingCollision();
        buildInteriorCollision();
        isInterior = true;
      }
    },
    debugState() { return { isInterior, isOpen: api.isOpen, colliders: interiorSolids.length }; },
  };

  function render() {
    $('.wallet').textContent = 'AVAILABLE CASH  $' + world.economy.cash.toLocaleString();
    const list = $('.items');
    list.replaceChildren();
    for (const item of STORE_CATALOG) {
      const owned = world.economy.has(item.id);
      const card = document.createElement('article');
      card.className = 'item';
      const name = document.createElement('b'); name.textContent = item.name;
      const category = document.createElement('small'); category.textContent = item.category + ' · $' + item.price.toLocaleString();
      const description = document.createElement('p'); description.textContent = item.description;
      const button = document.createElement('button'); button.type = 'button'; button.disabled = owned;
      button.textContent = owned ? 'OWNED' : 'BUY ITEM';
      button.addEventListener('click', () => {
        const result = world.economy.purchase(item.id);
        if (!result.ok) world.hud.toast(result.reason);
        else {
          world.hud.toast('Purchased ' + item.name);
          world.save?.save(false);
        }
        render();
      });
      card.append(name, category, description, button);
      list.append(card);
    }
  }

  $('.close').addEventListener('click', api.close);
  root.querySelector('.shade').addEventListener('click', (event) => {
    if (event.target === root.querySelector('.shade')) api.close();
  });
  return api;
}
