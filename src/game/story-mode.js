// Long-form offline solo story campaign. Progress is stored only in this browser.
const CHAPTERS = [
  { title: 'Chapter 1 — A City of Favors', subtitle: 'A new start in Times Square', quests: [
    ['A Familiar Face','Meet Maya near the bright lights.','Maya','You are new around here, right? I could use someone reliable. Start with a simple pickup.','Take the first package to the diner.','DELIVERY',1,160,false,'The city is full of people with problems. Most just need someone who shows up.'],
    ['The Missing Camera','A local photographer has misplaced a camera bag.','Elliot','I was taking pictures near the square. The bag must be somewhere along my route. Can you help me retrace it?','Visit the photographer’s three last locations.','SEARCH ROUTE',3,210,false,'Elliot got his camera back. He says somebody has been asking questions about the old station.'],
    ['Across Midtown','Maya needs a quick ride across town.','Maya','I have a meeting across Midtown. The subway is delayed. Can you get me there?','Pick up the car and reach the meeting point.','DRIVING',2,220,true,'Maya introduces you to Dante, a mechanic who knows every street in the city.'],
    ['The Workshop','Dante wants you to visit his garage.','Dante','If you are going to work around here, you need to know where to find me. Come by the workshop.','Drive to Dante’s workshop.','MEETUP',1,180,true,'Dante offers you a place to repair and customize your ride. He also mentions a strange set of delivery records.']
  ]},
  { title: 'Chapter 2 — Loose Ends', subtitle: 'Small jobs reveal a bigger picture', quests: [
    ['Old Records','Dante asks you to collect a set of records.','Dante','These notes were left in a storage office. Nothing dangerous — just paperwork someone forgot to collect.','Visit the three record locations on foot.','COLLECTION',3,220,false,'The records show that several neighborhood businesses received confusing invoices.'],
    ['The Bookkeeper','Find the person who can explain the invoices.','Maya','A bookkeeper named Lena works nearby. She might know why these numbers do not add up.','Reach Lena’s office.','MEETUP',1,190,false,'Lena says the invoices were changed after they were approved. She kept copies.'],
    ['A Careful Delivery','Take Lena’s copies to a trusted contact.','Lena','Please keep these dry and get them to Elliot. He has a safe place to store them.','Drive the documents to Elliot.','DELIVERY',2,230,true,'Elliot spots a repeated company name: Northstar Urban.'],
    ['Night Shift','Elliot wants a few city photos after dark.','Elliot','Northstar has been buying up storefronts. I want pictures of the signs before they disappear.','Visit five photo spots around the city.','NIGHT ROUTE',5,280,true,'The photos show that several shops are scheduled to close on the same day.']
  ]},
  { title: 'Chapter 3 — The Northstar Plan', subtitle: 'The neighborhood pushes back', quests: [
    ['Community Board','Help Maya reach a neighborhood meeting.','Maya','People are worried about losing their shops. Let’s get everyone to the community board meeting.','Drive to the community center.','DRIVING',2,220,true,'The neighbors agree to organize a public event and ask for help gathering stories.'],
    ['Stories of the Square','Collect short stories from local residents.','Elliot','Every shop has a story. Visit these corners and I will record what people want to share.','Reach four interview locations on foot.','ON FOOT',4,250,false,'The interviews show how much the neighborhood depends on its small businesses.'],
    ['A Better Route','Dante has a plan to keep deliveries moving.','Dante','If the shops can share one delivery route, they can cut costs. Let’s test it.','Complete the five-stop delivery route.','DELIVERY',5,280,true,'The test works. The shops can cooperate instead of competing for the same customers.'],
    ['The Public Showcase','Help set up the neighborhood showcase.','Maya','We have the stories and the route. Now we need to bring everyone together at the square.','Visit the setup points and reach the main stage.','EVENT SETUP',4,270,false,'The showcase draws a crowd. A Northstar representative asks to meet you.']
  ]},
  { title: 'Chapter 4 — A Different Deal', subtitle: 'A chance to choose what happens next', quests: [
    ['The Invitation','Meet the Northstar representative.','Rowan','I can see you have earned the neighborhood’s trust. I would rather talk than make assumptions.','Reach the hotel entrance for the meeting.','MEETUP',1,190,true,'Rowan says Northstar’s local manager has been hiding the real redevelopment plan.'],
    ['The Second Copy','Lena needs another copy of the public documents.','Lena','The original file is incomplete. I saved a second copy at a records office. Can you bring it back?','Visit the records office and return to Lena.','COLLECTION',2,250,false,'The second copy confirms the plan was changed without the shop owners being informed.'],
    ['A Citywide Errand','Take the documents to the community lawyer.','Maya','The lawyer can explain the next steps. We need to get the papers there before the office closes.','Drive the documents across the city.','DRIVING',3,250,true,'The lawyer says the residents can request a public review of the project.'],
    ['The Open Meeting','Bring the neighborhood representatives together.','Dante','One last trip. Pick everyone up and get to the town hall.','Complete the three meeting checkpoints.','CONVOY ROUTE',3,260,true,'The meeting is officially scheduled. The neighborhood finally has a voice in the decision.']
  ]},
  { title: 'Chapter 5 — Times Square Together', subtitle: 'The future belongs to the people who live here', quests: [
    ['Final Preparations','Help Elliot prepare the final presentation.','Elliot','We need the photos, the interviews and the delivery results in one place. Let’s finish the presentation.','Visit the five preparation locations.','PREPARATION',5,300,false,'Everything is ready. Maya has one final request before the public review.'],
    ['The Last Delivery','Bring the signed statements to the review.','Maya','The shop owners have signed. These statements need to reach the review desk today.','Drive the signed statements to the review venue.','DELIVERY',3,300,true,'The statements are accepted. Rowan agrees to pause the plan while the review takes place.'],
    ['A New Beginning','Celebrate with the neighborhood.','Dante','Whatever happens next, we did this together. Meet us at the square.','Reach the celebration at Times Square.','CELEBRATION',2,220,false,'The neighborhood event is underway. The shops are staying open while a new plan is developed.'],
    ['The City Is Yours','One final city tour with your new friends.','Maya','You came here looking for a fresh start. Now you have a whole city of people who know your name. Take one last drive with us.','Complete the grand tour of the city.','GRAND TOUR',6,360,true,'STORY COMPLETE — You helped Times Square find a future built around its community. This is only the beginning of your free-roam story.']
  ]}
];

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const SAVE_KEY = 'gta-times-square-story-v1';

const DECISIONS = Object.freeze({
  12: {
    speaker: 'Maya',
    prompt: 'How should the neighbourhood approach Northstar?',
    options: [
      { id: 'public-review', label: 'Request an open public review', consequence: 'Maya is glad the residents will have a clear voice. The next meeting will be organised around public questions.' },
      { id: 'private-dialogue', label: 'Arrange a private discussion', consequence: 'Rowan agrees to a smaller discussion with shop owners. The group will try to reach a shared agreement first.' },
    ],
  },
  15: {
    speaker: 'Elliot',
    prompt: 'Who should present the community findings first?',
    options: [
      { id: 'residents-first', label: 'Let local residents speak first', consequence: 'The meeting opens with the people who live and work on these streets.' },
      { id: 'joint-plan', label: 'Present one shared shop-owner plan', consequence: 'The shop owners present a coordinated plan with one clear set of requests.' },
    ],
  },
  18: {
    speaker: 'Dante',
    prompt: 'How should the neighbourhood present its next chapter?',
    options: [
      { id: 'local-shops', label: 'Highlight independent shops and neighbours', consequence: 'The celebration focuses on the people and small businesses that make the neighbourhood special.' },
      { id: 'citywide-event', label: 'Host a citywide event', consequence: 'The celebration invites people from across the city to discover the neighbourhood.' },
    ],
  },
});

export function evaluateStoryEnding(decisions = {}) {
  const community = (decisions[12] === 'public-review' ? 2 : 0)
    + (decisions[15] === 'residents-first' ? 2 : 0)
    + (decisions[18] === 'local-shops' ? 1 : 0);
  const partnership = (decisions[12] === 'private-dialogue' ? 2 : 0)
    + (decisions[15] === 'joint-plan' ? 2 : 0)
    + (decisions[18] === 'citywide-event' ? 1 : 0);
  if (community >= partnership + 2) {
    return { id: 'community-led', title: 'A Community-led Future', description: 'Residents and independent shop owners keep a strong voice in the neighbourhood’s future.' };
  }
  if (partnership >= community + 2) {
    return { id: 'shared-partnership', title: 'A Shared Partnership', description: 'The neighbourhood and Northstar agree on a plan built around cooperation and shared commitments.' };
  }
  return { id: 'balanced-agreement', title: 'A Balanced Agreement', description: 'The final plan combines public input with a practical agreement between the neighbourhood and its partners.' };
}

export function makeStoryMode(G, world) {
  const root = document.createElement('div');
  root.id = 'ts-story-mode';
  root.innerHTML = `
    <button class="launch" type="button">STORY MODE <span>✦</span></button>
    <div class="backdrop"><section class="panel" role="dialog" aria-modal="true" aria-label="Story mode">
      <header><div><div class="kicker">TIMES SQUARE ORIGINAL STORY</div><h2>Story Mode</h2></div><button class="close" type="button" aria-label="Close">×</button></header>
      <p class="intro">A five-chapter solo campaign. Your progress is saved on this computer.</p>
      <div class="overall"></div><div class="chapters"></div><footer><span class="status">Campaign ready</span><button class="resume" type="button">CONTINUE STORY</button></footer>
    </section></div>
    <div class="dialog-backdrop"><section class="dialog" role="dialog" aria-modal="true"><div class="kicker">STORY</div><div class="speaker"></div><p class="line"></p><div class="choice-box" hidden><div class="choice-options"></div></div><button class="next" type="button">CONTINUE</button></section></div>`;
  const style = document.createElement('style');
  style.textContent = `
    #ts-story-mode{position:fixed;inset:0;z-index:119;pointer-events:none;font-family:Arial,Helvetica,sans-serif;color:#f4f1ea}
    #ts-story-mode *{box-sizing:border-box}
    #ts-story-mode .launch{pointer-events:auto;position:fixed;right:22px;top:112px;border:1px solid rgba(95,190,255,.8);background:rgba(8,10,14,.9);color:#83d5ff;padding:11px 16px;font-weight:900;font-size:12px;letter-spacing:.16em;cursor:pointer}
    #ts-story-mode .backdrop,#ts-story-mode .dialog-backdrop{pointer-events:auto;position:fixed;inset:0;display:none;place-items:center;padding:16px;background:rgba(0,0,0,.82);backdrop-filter:blur(8px)}
    #ts-story-mode .backdrop.open,#ts-story-mode .dialog-backdrop.open{display:grid}
    #ts-story-mode .panel{width:min(94vw,760px);max-height:92vh;overflow:auto;background:linear-gradient(145deg,#17212d,#080d14);border:1px solid rgba(95,190,255,.45);padding:24px;box-shadow:0 24px 80px #000b}
    #ts-story-mode header{display:flex;justify-content:space-between;align-items:flex-start}
    #ts-story-mode .kicker{font-size:10px;font-weight:900;letter-spacing:.24em;color:#83d5ff}
    #ts-story-mode h2{margin:7px 0 0;font-size:29px;letter-spacing:.04em;text-transform:uppercase}
    #ts-story-mode .close{border:0;background:transparent;color:#fff;font-size:28px;cursor:pointer}
    #ts-story-mode .intro{color:#aab8c7;font-size:13px;line-height:1.5}
    #ts-story-mode .overall{height:5px;background:#ffffff20;margin:16px 0 20px}
    #ts-story-mode .overall i{display:block;height:100%;background:#83d5ff}
    #ts-story-mode .chapter{border:1px solid #ffffff1c;background:#ffffff08;margin:10px 0;padding:13px}
    #ts-story-mode .chapter h3{margin:0 0 4px;font-size:14px;color:#83d5ff}
    #ts-story-mode .chapter>p{margin:0 0 10px;color:#aab8c7;font-size:11px}
    #ts-story-mode .quest{display:grid;grid-template-columns:26px 1fr auto;gap:8px;align-items:center;padding:8px 0;border-top:1px solid #ffffff12}
    #ts-story-mode .quest .num{color:#83d5ff;font-size:11px;font-weight:900}
    #ts-story-mode .quest b{display:block;font-size:12px}
    #ts-story-mode .quest small{display:block;color:#9eabb8;font-size:10px;margin-top:3px}
    #ts-story-mode .quest button,#ts-story-mode .resume,#ts-story-mode .next{border:1px solid #83d5ff;background:#83d5ff;color:#07111a;padding:9px 12px;font-size:10px;font-weight:900;letter-spacing:.1em;cursor:pointer}
    #ts-story-mode button:disabled{opacity:.35;cursor:not-allowed}
    #ts-story-mode footer{display:flex;justify-content:space-between;align-items:center;gap:12px;border-top:1px solid #ffffff20;padding-top:14px;margin-top:16px}
    #ts-story-mode .status{font-size:11px;color:#aab8c7}
    #ts-story-mode .dialog{width:min(92vw,520px);padding:24px;background:linear-gradient(145deg,#17212d,#080d14);border:1px solid #83d5ff80;box-shadow:0 24px 80px #000b}
    #ts-story-mode .speaker{font-size:20px;font-weight:900;margin-top:12px}
    #ts-story-mode .line{font-size:14px;line-height:1.65;color:#d4deea;min-height:62px}
    #ts-story-mode .choice-box[hidden]{display:none}
    #ts-story-mode .choice-options{display:grid;gap:8px;margin-top:12px}
    #ts-story-mode .choice-options button{width:100%;padding:12px 14px;text-align:left;border:1px solid #83d5ff88;background:#83d5ff12;color:#eaf6ff;font-size:12px;line-height:1.45;font-weight:800;cursor:pointer}
    #ts-story-mode .choice-options button:hover{background:#83d5ff28}
    #ts-story-mode .next{margin-top:8px}
    @media(max-width:680px){#ts-story-mode .launch{right:12px;top:104px}#ts-story-mode .panel{padding:18px 14px}#ts-story-mode .quest{grid-template-columns:20px 1fr auto}#ts-story-mode .quest button{padding:8px 7px}}
  `;
  document.head.appendChild(style); document.body.appendChild(root);
  const $ = (s) => root.querySelector(s);
  const backdrop = $('.backdrop'), dialogBackdrop = $('.dialog-backdrop');
  const chaptersEl = $('.chapters'), overallEl = $('.overall'), statusEl = $('.status');
  let completed = new Set(), active = null, earned = 0, dialogueAction = null, dialogueLines = [];
  let decisions = {};
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
    if (Array.isArray(saved.completed)) completed = new Set(saved.completed.filter(Number.isInteger).filter((n) => n >= 0 && n < 20));
    earned = Number(saved.earned) || 0;
    if (saved.decisions && typeof saved.decisions === 'object') {
      for (const [index, spec] of Object.entries(DECISIONS)) {
        const selected = spec.options.find((option) => option.id === saved.decisions[index]);
        if (selected) decisions[index] = selected.id;
      }
    }
    if (saved.active && Number.isInteger(saved.active.index)) active = saved.active;
  } catch {}
  const flat = CHAPTERS.flatMap((chapter, ci) => chapter.quests.map((q, qi) => ({ chapter, ci, qi, index: ci * 4 + qi, data: q })));
  const currentIndex = () => { for (const q of flat) if (!completed.has(q.index)) return q.index; return 20; };
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ completed: [...completed], earned, active, decisions })); } catch {} };
  const current = () => flat[currentIndex()] || null;
  function normalizeActive(value) {
    if (!value || !Number.isInteger(value.index) || value.index < 0 || value.index >= 20 || !Array.isArray(value.route) || !value.route.length || value.route.length > 6) return null;
    const item = flat[value.index], q = item?.data;
    const route = value.route.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z)).map((p) => ({ x: p.x, z: p.z }));
    if (!q || route.length !== value.route.length) return null;
    const checkpoint = clamp(Number(value.checkpoint) || 0, 0, route.length - 1);
    return { index: value.index, title: q[0], description: q[1], speaker: q[2], objective: q[4], category: q[5], route, checkpoint, remaining: clamp(Number(value.remaining) || q[7], 1, q[7]), seconds: q[7], requireCar: q[8], reward: 650 + value.index * 75, outro: q[9] };
  }
  active = normalizeActive(active);
  function open() { document.exitPointerLock?.(); backdrop.classList.add('open'); render(); }
  function close() { backdrop.classList.remove('open'); }
  function say(speaker, line, action) {
    dialogueAction = action || null;
    $('.choice-box').hidden = true;
    $('.next').style.display = '';
    $('.speaker').textContent = speaker;
    $('.line').textContent = line;
    document.exitPointerLock?.();
    dialogBackdrop.classList.add('open');
  }
  function showChoices(speaker, prompt, options, onChoose) {
    dialogueAction = null;
    $('.speaker').textContent = speaker;
    $('.line').textContent = prompt;
    $('.choice-box').hidden = false;
    $('.next').style.display = 'none';
    const list = $('.choice-options');
    list.replaceChildren();
    for (const option of options) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = option.label;
      button.addEventListener('click', () => {
        $('.choice-box').hidden = true;
        $('.next').style.display = '';
        dialogBackdrop.classList.remove('open');
        onChoose(option);
      });
      list.append(button);
    }
    document.exitPointerLock?.();
    dialogBackdrop.classList.add('open');
  }
  function askQuestChoice(index) {
    const choice = DECISIONS[index];
    if (!choice || decisions[index]) { render(); return; }
    showChoices(choice.speaker, choice.prompt, choice.options, (selected) => {
      decisions[index] = selected.id;
      save();
      world.save?.save(false);
      world.hud.toast('Story decision saved');
      say(choice.speaker, selected.consequence, () => render());
    });
  }
  function introFor(index, defaultIntro) {
    if (index === 13 && decisions[12] === 'public-review') return 'The public review is now on the schedule. Lena has a second copy of the documents so the residents can check every detail.';
    if (index === 13 && decisions[12] === 'private-dialogue') return 'Rowan has agreed to a smaller discussion with the shop owners. Lena has a second copy of the documents so everyone can prepare.';
    if (index === 16 && decisions[15] === 'residents-first') return 'The residents are ready to speak first. Elliot has organised their stories and photos into a clear presentation.';
    if (index === 16 && decisions[15] === 'joint-plan') return 'The shop owners have agreed on one shared proposal. Elliot has organised the figures and photos into a clear presentation.';
    if (index === 19 && decisions[18] === 'local-shops') return 'Dante wants one final tour that highlights the independent shops and the people behind them.';
    if (index === 19 && decisions[18] === 'citywide-event') return 'Maya wants one final tour that shows visitors how the whole city came together for the neighbourhood.';
    return defaultIntro;
  }
  function hideDialogue() { dialogBackdrop.classList.remove('open'); const action = dialogueAction; dialogueAction = null; action?.(); }
  function makeTarget(origin, id) {
    const bounds = G.level.playable || G.level.bounds;
    const streets = (G.level.streets || []).map((s) => s.axis === 'x'
      ? { x: (s.from + s.to) / 2, z: s.c } : { x: s.c, z: (s.from + s.to) / 2 })
      .filter((p) => p.x >= bounds.minX + 8 && p.x <= bounds.maxX - 8 && p.z >= bounds.minZ + 8 && p.z <= bounds.maxZ - 8);
    const candidates = streets.filter((p) => distance(origin, p) > 65 && distance(origin, p) < 260);
    const options = candidates.length ? candidates : streets;
    if (options.length) { let hash = 0; for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0; return { ...options[hash % options.length] }; }
    const a = Math.atan2(origin.x, origin.z) + 2.2;
    return { x: clamp(origin.x + Math.sin(a) * 100, bounds.minX + 10, bounds.maxX - 10), z: clamp(origin.z + Math.cos(a) * 100, bounds.minZ + 10, bounds.maxZ - 10) };
  }
  function render() {
    chaptersEl.replaceChildren();
    const done = completed.size;
    overallEl.replaceChildren(); const fill = document.createElement('i'); fill.style.width = (done / 20 * 100) + '%'; overallEl.append(fill);
    for (let ci = 0; ci < CHAPTERS.length; ci++) {
      const chapter = CHAPTERS[ci], section = document.createElement('section'); section.className = 'chapter';
      const h = document.createElement('h3'); h.textContent = chapter.title;
      const p = document.createElement('p'); p.textContent = chapter.subtitle; section.append(h,p);
      chapter.quests.forEach((q, qi) => {
        const index = ci * 4 + qi, row = document.createElement('div'); row.className = 'quest';
        const n = document.createElement('span'); n.className = 'num'; n.textContent = String(index + 1).padStart(2,'0');
        const info = document.createElement('div'), title = document.createElement('b'), desc = document.createElement('small');
        title.textContent = q[0]; desc.textContent = q[5] + ' · ' + (q[6] > 1 ? q[6] + ' stops' : '1 destination');
        info.append(title,desc);
        const button = document.createElement('button'), unlocked = index === currentIndex() || completed.has(index);
        button.textContent = completed.has(index) ? 'RECAP' : active?.index === index ? 'ACTIVE' : 'START';
        button.disabled = !!active || (!unlocked && !completed.has(index));
        button.addEventListener('click', () => completed.has(index) ? say(q[2], q[9], () => {}) : beginQuest(index));
        row.append(n,info,button); section.append(row);
      });
      chaptersEl.append(section);
    }
    statusEl.textContent = done + '/20 quests complete · ' + Object.keys(decisions).length + '/3 decisions · $' + earned.toLocaleString() + ' earned';
    $('.resume').disabled = !!active || currentIndex() >= 20;
    $('.resume').textContent = currentIndex() >= 20 ? 'STORY COMPLETED' : active ? 'MISSION ACTIVE' : 'CONTINUE STORY';
  }
  function beginQuest(index) {
    const item = flat[index]; if (!item || active || world.sideJobs?.debugState?.().active || (index !== currentIndex() && !completed.has(index))) return;
    if (completed.has(index)) return;
    const q = item.data;
    const [title, description, speaker, intro, objective, category, count, seconds, requireCar, outro] = q;
    const route = []; let from = world.player.pos;
    for (let i=0;i<Math.max(1,Math.min(6,count));i++) { const next = makeTarget(from, 'story-' + index + '-' + i); route.push(next); from = next; }
    active = { index, title, description, speaker, objective, category, route, checkpoint: 0, remaining: seconds, seconds, requireCar, reward: 650 + index * 75, outro };
    save(); world.save?.save(false);
    close();
    say(speaker, introFor(index, intro), () => {
      world.hud.objective('STORY: ' + title + ' · ' + objective);
      world.hud.toast('Story mission started: ' + title);
      G.events.emit('mission', { phase: 'story-start', id: 'story-' + index, mode: 'solo' });
    });
    render();
  }
  function finish(success) {
    if (!active) return;
    const old = active; active = null; world.hud.objective('');
    if (success) {
      completed.add(old.index); earned += old.reward; save(); world.save?.save(false);
      world.hud.banner('STORY MISSION COMPLETE', '+$' + old.reward.toLocaleString() + ' · ' + old.title, 5);
      G.events.emit('mission', { phase: 'story-complete', id: 'story-' + old.index, mode: 'solo', reward: old.reward });
      render();
      const ending = old.index === 19 ? evaluateStoryEnding(decisions) : null;
      const outro = old.index === 19
        ? old.outro + ' Ending unlocked: ' + ending.title + '. ' + ending.description + ' Campaign progress is saved on this computer.'
        : old.outro + ' Your next story mission is now unlocked.';
      say(old.speaker, outro, () => {
        if (DECISIONS[old.index] && !decisions[old.index]) askQuestChoice(old.index);
        else render();
      });
    } else {
      save(); world.save?.save(false);
      world.hud.banner('MISSION FAILED', old.title + ' · time expired', 4);
      G.events.emit('mission', { phase: 'story-failed', id: 'story-' + old.index, mode: 'solo' });
      say(old.speaker, 'We ran out of time. Take a moment, then try the mission again.', () => render());
    }
  }
  $('.launch').addEventListener('click', open);
  $('.close').addEventListener('click', close);
  $('.resume').addEventListener('click', () => { const q = current(); if (q && !active) beginQuest(q.index); });
  $('.next').addEventListener('click', hideDialogue);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  const api = {
    get blocksGame() { return backdrop.classList.contains('open') || dialogBackdrop.classList.contains('open'); },
    update(dt) {
      if (!active || world.mission?.phase === 'title') return;
      active.remaining -= dt;
      const d = distance(world.player.pos, active.route[active.checkpoint]);
      const modeOk = !active.requireCar || world.player.mode === 'car';
      if (d < 14 && modeOk) {
        active.checkpoint++;
        save(); world.save?.save(false);
        if (active.checkpoint >= active.route.length) { finish(true); return; }
        world.hud.objective('STORY: ' + active.title + ' · Stop ' + active.checkpoint + '/' + active.route.length);
        world.hud.toast('Story checkpoint ' + active.checkpoint + '/' + active.route.length);
      }
      if (active.remaining <= 0) { finish(false); return; }
    },
    markedPos() { return active ? active.route[active.checkpoint] : null; },
    serialize() { return { completed: [...completed], earned, active, decisions: { ...decisions } }; },
    restore(saved) {
      if (!saved || typeof saved !== 'object') return;
      if (Array.isArray(saved.completed)) completed = new Set(saved.completed.filter((n) => Number.isInteger(n) && n >= 0 && n < 20));
      earned = Math.max(0, Number(saved.earned) || 0);
      decisions = {};
      if (saved.decisions && typeof saved.decisions === 'object') {
        for (const [index, spec] of Object.entries(DECISIONS)) {
          const selected = spec.options.find((option) => option.id === saved.decisions[index]);
          if (selected) decisions[index] = selected.id;
        }
      }
      active = normalizeActive(saved.active);
      save(); render();
      if (active) world.hud.objective('STORY: ' + active.title + ' · Stop ' + (active.checkpoint + 1) + '/' + active.route.length);
    },
    debugState() { return { active: active?.index ?? null, checkpoint: active?.checkpoint ?? null, completed: [...completed], total: 20, earned, decisions: { ...decisions }, ending: currentIndex() >= 20 ? evaluateStoryEnding(decisions) : null }; },
  };
  render();
  return api;
}
