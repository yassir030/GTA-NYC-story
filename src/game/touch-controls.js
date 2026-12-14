// Direct touchscreen controls. Reuses the same input relay consumed by gamepads and the phone controller.
export function makeTouchControls(G, world) {
  const root = document.createElement('div');
  root.id = 'ts-touch-controls';
  root.innerHTML = `
    <div class="move-zone" aria-label="Movement joystick">
      <div class="stick-base"><div class="stick-knob"></div></div>
      <span class="zone-label">MOVE</span>
    </div>
    <div class="look-zone" aria-label="Drag to look"><span>DRAG TO LOOK</span></div>
    <div class="foot-actions action-grid">
      <button type="button" data-hold="RT">FIRE</button>
      <button type="button" data-hold="LT">AIM</button>
      <button type="button" data-tap="X">JUMP</button>
      <button type="button" data-hold="A">RUN</button>
      <button type="button" data-tap="Y">ENTER</button>
      <button type="button" data-key="KeyE">USE</button>
      <button type="button" data-tap="B">RELOAD</button>
      <button type="button" data-hold="LB">WHEEL</button>
      <button type="button" data-tap="Start">PAUSE</button>
      <button type="button" data-key="KeyC">CLOTHES</button>
      <button type="button" data-key="KeyM">ACTIVITY</button>
      <button type="button" data-tap="R3">VIEW</button>
    </div>
    <div class="car-actions action-grid">
      <button type="button" data-hold="RT">GAS</button>
      <button type="button" data-hold="LT">BRAKE</button>
      <button type="button" data-hold="B">HANDBRAKE</button>
      <button type="button" data-tap="Y">EXIT</button>
      <button type="button" data-tap="Start">PAUSE</button>
      <button type="button" data-tap="R3">VIEW</button>
    </div>
    <div class="hint">LEFT STICK · DRAG RIGHT SIDE TO LOOK</div>`;
  const style = document.createElement('style');
  style.textContent = `
    #ts-touch-controls{position:fixed;inset:0;z-index:109;display:none;pointer-events:none;touch-action:none;user-select:none;-webkit-user-select:none;font-family:Arial,Helvetica,sans-serif}
    #ts-touch-controls.visible{display:block}
    #ts-touch-controls .move-zone{position:absolute;left:max(12px,env(safe-area-inset-left));bottom:calc(12px + env(safe-area-inset-bottom));width:min(34vw,190px);height:min(34vw,190px);min-width:126px;min-height:126px;pointer-events:auto;touch-action:none}
    #ts-touch-controls .stick-base{position:absolute;left:50%;top:50%;width:116px;height:116px;transform:translate(-50%,-50%);border-radius:50%;border:2px solid #d6f1ff70;background:#10233370;box-shadow:inset 0 0 24px #0006,0 5px 24px #0005}
    #ts-touch-controls .stick-knob{position:absolute;left:50%;top:50%;width:49px;height:49px;transform:translate(-50%,-50%);border-radius:50%;border:1px solid #d8f6ffb0;background:#83d5ffb8;box-shadow:0 2px 12px #0008}
    #ts-touch-controls .zone-label{position:absolute;left:50%;bottom:-1px;transform:translateX(-50%);color:#eaf7ffb0;font-size:9px;font-weight:900;letter-spacing:.18em;text-shadow:0 1px 5px #000}
    #ts-touch-controls .look-zone{position:absolute;right:0;top:10%;width:50vw;height:48vh;pointer-events:auto;touch-action:none}
    #ts-touch-controls .look-zone span{position:absolute;top:8px;right:18px;color:#eaf7ff55;font-size:9px;font-weight:900;letter-spacing:.16em;text-shadow:0 1px 5px #000}
    #ts-touch-controls .action-grid{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));width:min(47vw,310px);display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;pointer-events:auto}
    #ts-touch-controls .action-grid button{min-width:0;min-height:43px;padding:7px 4px;border:1px solid #d6f1ff8a;border-radius:9px;background:#0a1a2bc9;color:#f2f8ff;font-size:9px;font-weight:900;letter-spacing:.07em;text-shadow:0 1px 2px #000;box-shadow:0 3px 12px #0006;touch-action:none}
    #ts-touch-controls .action-grid button:active,#ts-touch-controls .action-grid button.active{background:#318bb9e8;border-color:#c3edff}
    #ts-touch-controls .car-actions{display:none}
    #ts-touch-controls.in-car .foot-actions{display:none}
    #ts-touch-controls.in-car .car-actions{display:grid}
    #ts-touch-controls .hint{position:absolute;left:50%;bottom:calc(8px + env(safe-area-inset-bottom));transform:translateX(-50%);color:#eaf7ff66;font-size:8px;font-weight:800;letter-spacing:.12em;white-space:nowrap;pointer-events:none;text-shadow:0 1px 5px #000}
    @media (orientation:portrait){
      #ts-touch-controls .move-zone{width:34vw;height:34vw}
      #ts-touch-controls .look-zone{top:12%;height:34vh;width:50vw}
      #ts-touch-controls .action-grid{width:min(48vw,250px);gap:6px}
      #ts-touch-controls .action-grid button{min-height:42px;font-size:8px}
      #ts-touch-controls .hint{bottom:calc(4px + env(safe-area-inset-bottom));font-size:7px}
    }
    @media (orientation:landscape){
      #ts-touch-controls .move-zone{width:min(28vw,170px);height:min(28vw,170px)}
      #ts-touch-controls .look-zone{top:5%;height:52vh}
      #ts-touch-controls .action-grid{width:min(42vw,300px)}
      #ts-touch-controls .action-grid button{min-height:39px}
    }
  `;
  document.head.appendChild(style);
  document.body.appendChild(root);

  const moveZone = root.querySelector('.move-zone');
  const moveBase = root.querySelector('.stick-base');
  const moveKnob = root.querySelector('.stick-knob');
  const lookZone = root.querySelector('.look-zone');
  const heldButtons = new Set();
  const buttonPointers = new Map();
  let movePointer = null, lookPointer = null;
  let moveX = 0, moveY = 0, lookX = 0, lookY = 0;
  let lastTouchAt = 0;
  let remoteActive = false;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const now = () => performance.now();

  function touchActivity() { lastTouchAt = now(); }
  function updateMove(clientX, clientY) {
    const rect = moveBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const radius = Math.max(25, rect.width * 0.39);
    const dx = clientX - cx, dy = clientY - cy;
    const len = Math.hypot(dx, dy), scale = len > radius ? radius / len : 1;
    const x = dx * scale, y = dy * scale;
    moveX = x / radius;
    moveY = y / radius;
    moveKnob.style.transform = 'translate(calc(-50% + ' + x.toFixed(1) + 'px),calc(-50% + ' + y.toFixed(1) + 'px))';
    touchActivity();
  }
  function resetMove() {
    movePointer = null;
    moveX = moveY = 0;
    moveKnob.style.transform = 'translate(-50%,-50%)';
    touchActivity();
  }
  function resetLook() { lookPointer = null; touchActivity(); }

  moveZone.addEventListener('pointerdown', (event) => {
    event.preventDefault(); event.stopPropagation();
    if (movePointer !== null) return;
    movePointer = event.pointerId;
    moveZone.setPointerCapture?.(event.pointerId);
    updateMove(event.clientX, event.clientY);
  });
  moveZone.addEventListener('pointermove', (event) => {
    if (event.pointerId !== movePointer) return;
    event.preventDefault();
    updateMove(event.clientX, event.clientY);
  });
  const endMove = (event) => { if (event.pointerId === movePointer) resetMove(); };
  moveZone.addEventListener('pointerup', endMove);
  moveZone.addEventListener('pointercancel', endMove);
  moveZone.addEventListener('lostpointercapture', endMove);

  lookZone.addEventListener('pointerdown', (event) => {
    event.preventDefault(); event.stopPropagation();
    lookPointer = event.pointerId;
    lookX = event.clientX; lookY = event.clientY;
    lookZone.setPointerCapture?.(event.pointerId);
    touchActivity();
  });
  lookZone.addEventListener('pointermove', (event) => {
    if (event.pointerId !== lookPointer) return;
    event.preventDefault();
    const dx = event.clientX - lookX, dy = event.clientY - lookY;
    lookX = event.clientX; lookY = event.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 0) G.input.remote.look(dx, dy);
    touchActivity();
  });
  const endLook = (event) => { if (event.pointerId === lookPointer) resetLook(); };
  lookZone.addEventListener('pointerup', endLook);
  lookZone.addEventListener('pointercancel', endLook);
  lookZone.addEventListener('lostpointercapture', endLook);

  root.querySelectorAll('button[data-hold],button[data-tap],button[data-key]').forEach((button) => {
    const pointerDown = (event) => {
      event.preventDefault(); event.stopPropagation();
      const hold = button.dataset.hold;
      const tap = button.dataset.tap;
      const key = button.dataset.key;
      if (hold) {
        heldButtons.add(hold);
        button.classList.add('active');
      } else if (tap) {
        G.input.remote.press(tap);
        button.classList.add('active');
      } else if (key) {
        G.input.remote.key(key, 'touch');
        button.classList.add('active');
      }
      buttonPointers.set(event.pointerId, button);
      button.setPointerCapture?.(event.pointerId);
      touchActivity();
    };
    const pointerUp = (event) => {
      if (!buttonPointers.has(event.pointerId)) return;
      if (button.dataset.hold) heldButtons.delete(button.dataset.hold);
      buttonPointers.delete(event.pointerId);
      button.classList.remove('active');
      touchActivity();
    };
    button.addEventListener('pointerdown', pointerDown);
    button.addEventListener('pointerup', pointerUp);
    button.addEventListener('pointercancel', pointerUp);
    button.addEventListener('lostpointercapture', pointerUp);
  });

  function releaseAll() {
    heldButtons.clear();
    buttonPointers.clear();
    movePointer = null; lookPointer = null;
    moveX = moveY = 0;
    moveKnob.style.transform = 'translate(-50%,-50%)';
    root.querySelectorAll('button.active').forEach((button) => button.classList.remove('active'));
    G.input.remote.drop();
    remoteActive = false;
  }

  return {
    update() {
      const modalOpen = world.mission?.phase === 'title'
        || world.pause?.active
        || world.shop?.isOpen
        || world.npcs?.blocksGame
        || world.wardrobe?.blocksGame
        || world.activities?.blocksGame
        || world.multiplayer?.blocksGame
        || world.story?.blocksGame;
      root.classList.toggle('visible', !!G.isMobile && !modalOpen);
      root.classList.toggle('in-car', world.player?.mode === 'car');
      if (!G.isMobile || modalOpen) {
        if (remoteActive || movePointer !== null || lookPointer !== null || heldButtons.size) releaseAll();
        return;
      }
      const active = movePointer !== null || lookPointer !== null || heldButtons.size > 0 || now() - lastTouchAt < 220;
      if (active) {
        G.input.remote.set({
          lx: moveX, ly: moveY, rx: 0, ry: 0, lt: 0, rt: 0, held: [...heldButtons],
        }, 'touch');
        remoteActive = true;
      } else if (remoteActive) {
        G.input.remote.drop();
        remoteActive = false;
      }
    },
    debugState() {
      return { enabled: !!G.isMobile, visible: root.classList.contains('visible'), move: { x: moveX, y: moveY }, held: [...heldButtons] };
    },
  };
}
