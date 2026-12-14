// A small physical shop at the existing Times Square storefront.
import { STORE_CATALOG } from './economy.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function makeShop(G, world) {
  const door = G.level.anchors?.nvidia_store_door || G.level.store?.door || { x: 0, z: 0 };
  const prompt = document.createElement('div');
  prompt.id = 'ts-shop-prompt';
  prompt.style.cssText = 'position:fixed;z-index:116;left:50%;bottom:15%;transform:translateX(-50%);display:none;padding:11px 16px;background:rgba(5,13,20,.92);border:1px solid #55d8d0;color:#8ef7ed;font:900 12px Arial,sans-serif;letter-spacing:.08em;pointer-events:none;text-align:center';
  document.body.appendChild(prompt);

  const root = document.createElement('div');
  root.id = 'ts-shop';
  root.innerHTML = `
    <div class="shade"><section class="panel" role="dialog" aria-modal="true" aria-label="City store">
      <header><div><div class="eyebrow">TIMES SQUARE STORE</div><h2>City essentials</h2></div><button class="close" type="button" aria-label="Close">×</button></header>
      <p class="intro">Pick up clothing and accessories with the money you earn around the city.</p>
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
  let near = false;
  const api = {
    get isOpen() { return root.classList.contains('open'); },
    get isNear() { return near; },
    open() { document.exitPointerLock?.(); root.classList.add('open'); render(); },
    close() { root.classList.remove('open'); prompt.style.display = 'none'; },
    update() {
      if (api.isOpen) {
        if (G.input.pressed('Escape')) api.close();
        return;
      }
      near = world.player.mode === 'foot' && world.mission?.phase !== 'title' && distance(world.player.pos, door) < 5.2;
      if (!near) { prompt.style.display = 'none'; return; }
      prompt.textContent = 'E  ENTER THE CITY STORE';
      prompt.style.display = 'block';
      if (G.input.pressed('KeyE')) api.open();
    },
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
  root.querySelector('.shade').addEventListener('click', (event) => { if (event.target === root.querySelector('.shade')) api.close(); });
  return api;
}
