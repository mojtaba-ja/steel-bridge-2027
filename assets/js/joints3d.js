// The team's connections at true size (FreeCAD model of their connection packet, 16 gauge tubes): one view, one joint
// at a time. Data: assets/models/connections.json (7 Scripts/fc_team_joints.py). Draws only when something moves.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const C = { top: 0x4f6fc0, diag: 0x2e9e5c, side: 0xe0781c, fb: 0x3a8cd8, plate: 0x8d99a8, gusset: 0xa9b3bf, clevis: 0x77c497, bolt: 0x2b3038, weld: 0xc8261a };
function colorOf(p) {
  if (p.kind === 'bolt') return C.bolt;
  if (p.kind === 'weld') return C.weld;
  if (p.kind === 'edge') return C.side;
  if (p.kind === 'gusset') return C.gusset;
  if (p.kind === 'clevis') return C.clevis;
  if (p.kind === 'plate') return C.plate;
  if (p.name.startsWith('top chord')) return C.top;
  if (p.name.startsWith('diagonal')) return C.diag;
  return C.fb;
}
const G = '0.065 in wall (16 gauge)';
const INFO = {
  'tc west': ['Top chord', [['Tube', '2 x 2 in, ' + G], ['Pieces', '6 per side, longest 40.90 in']]],
  'tc east': ['Top chord', [['Tube', '2 x 2 in, ' + G], ['Carries', 'the two splice plates, welded on']]],
  'c3 plate': ['Splice plate', [['Plate', '2 1/2 x 1 1/4 x 1/8 in'], ['Per splice', '2, one each side'], ['Welded to', 'the east piece'], ['Laps', '1 1/4 in over the west piece']]],
  'c3 bolt': ['Splice bolt', [['Bolt', '7/16 in, 2 3/4 in long'], ['Through', 'both plates and the tube'], ['Per splice', '1']]],
  'c4 gusset': ['Top gusset', [['Plate', '1/8 in, 3 in wide, 1 1/4 in deep'], ['Welded', 'under the top chord, both faces'], ['Holes', '2, 1 31/32 in apart, 3/4 in below the chord']]],
  'c5 gusset': ['Bottom gusset', [['Plate', '1/8 in, 2 1/2 in wide, 1 1/4 in tall'], ['Welded', 'on the bottom chord, both faces'], ['Holes', '2, 1 9/16 in apart, 3/4 in above the chord']]],
  'diag 1': ['Diagonal', [['Tube', '1 x 1 in, ' + G], ['Ends', 'one 1/4 in bolt each']]],
  'diag 075': ['Diagonal', [['Tube', '3/4 x 3/4 in, ' + G], ['Ends', 'one 1/4 in bolt each']]],
  'clevis': ['Clevis plates', [['Plates', 'two per diagonal end, 1/8 in'], ['Hold', 'the gusset between them'], ['Size', 'set by the team']]],
  'diag bolt': ['Diagonal bolt', [['Bolt', '1/4 in, 1 in long'], ['Through', 'both clevis plates and the gusset']]],
  'bc': ['Bottom chord', [['Tube', '1 1/4 x 1 1/4 in, ' + G], ['Part of', 'the welded side assembly']]],
  'stub': ['Exterior crossmember', [['Tube', '1 x 1 in, ' + G], ['Welded to', 'the bottom chord'], ['Per bridge', '16']]],
  'recv plate': ['Receiving plate', [['Plate', '1/8 in'], ['Welded to', 'the crossmember end'], ['Carries', 'the stringer on its top edge']]],
  'fb plate': ['Floor beam end plate', [['Plate', '1/8 in, 1 3/4 x 2 in'], ['Below the tube', '3/4 in'], ['Bolts', '2, 1 in apart, 3/8 in below the tube']]],
  'fb': ['Floor beam', [['Tube', '1 1/4 x 1 1/4 in, ' + G], ['Piece', 'one removable piece'], ['Per bridge', '8']]],
  'c8 bolt': ['Floor beam bolt', [['Bolt', '1/4 in, 3/4 in long'], ['Per floor beam end', '2'], ['Per bridge', '32']]],
  'stringer': ['Stringer', [['Tube', '2 x 1 in, ' + G + ', 2 in tall'], ['Top', '21 3/4 in above the floor'], ['Part of', 'the welded side assembly']]],
  'c1 plate': ['Stringer end plate', [['Plate', '1/8 in, 1 3/4 x 2 in'], ['Tab', '3/4 x 3/4 in, outward at the bottom']]],
  'c2 plate': ['Bottom chord end plate', [['Plate', '1/8 in, 2 x 1 1/4 in'], ['Tab', '3/4 x 3/4 in, inward, centered']]],
  'weld c4': ['Weld', [['Joins', 'the gusset to the top chord'], ['Where', 'both faces, full 3 in'], ['Made', 'in the shop']]],
  'weld c3': ['Weld', [['Joins', 'each splice plate to the east piece'], ['Where', 'top and bottom edges'], ['Made', 'in the shop']]],
  'weld c5': ['Weld', [['Joins', 'the gusset to the bottom chord'], ['Where', 'both faces, full 2 1/2 in'], ['Made', 'in the shop']]],
  'weld c67': ['Weld', [['Joins', 'the crossmember to the bottom chord'], ['Made', 'in the shop']]],
  'weld recv': ['Weld', [['Joins', 'the crossmember to the receiving plate'], ['Made', 'in the shop']]],
  'weld stringer': ['Weld', [['Joins', 'the stringer to the top of the receiving plate'], ['Made', 'in the shop']]],
  'weld c8': ['Weld', [['Joins', 'the floor beam to its end plate'], ['Where', 'along the tube bottom'], ['Made', 'in the shop']]],
  'weld c2': ['Weld', [['Joins', 'the end plate to the bottom chord'], ['Where', 'top and bottom of the tube'], ['Made', 'in the shop']]],
  'weld c1': ['Weld', [['Joins', 'the end plate to the stringer'], ['Where', 'top and bottom of the tube'], ['Made', 'in the shop']]],
  'c1 bolt': ['Stringer splice bolt', [['Bolt', '1/4 in, 3/4 in long'], ['Along', 'the bridge, through both tabs']]],
  'c2 bolt': ['Bottom chord splice bolt', [['Bolt', '1/4 in, 3/4 in long'], ['Along', 'the bridge, through both tabs']]],
};

export async function jointsViewer(box, opts = {}) {
  const canvas = box.querySelector('canvas');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const prMax = Math.min(window.devicePixelRatio, coarse ? 1.5 : 2); let pr = prMax; renderer.setPixelRatio(pr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-3, 8, 6); scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 0.6));
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 500);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.screenSpacePanning = true;
  let dirty = true; controls.addEventListener('change', () => { dirty = true; });
  canvas.style.touchAction = 'pan-y';
  box.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, { capture: true });
  let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.01 }).observe(box);

  const D = await (await fetch(opts.data || 'assets/models/connections.json')).json();
  const groups = {}, picks = {}, labels = {};
  const mats = {}; const mat = c => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: c, metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide }));
  for (const [key, S] of Object.entries(D.scenes)) {
    const g = new THREE.Group(); g.visible = false; scene.add(g); groups[key] = g; picks[key] = [];
    for (const p of S.parts) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p.mesh.v, 3)); geo.setIndex(p.mesh.f);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat(colorOf(p))); m.userData = p; g.add(m); picks[key].push(m);
    }
    labels[key] = S.labels.map(L => { const d = document.createElement('div'); d.className = 'jlab'; d.textContent = L.t; d.style.display = 'none'; box.appendChild(d); return { p: new THREE.Vector3(...L.p), d }; });
  }

  // tap a part: its card
  const card = document.createElement('div'); card.className = 'jcard'; box.appendChild(card);
  let sel = null; const hi = new THREE.Color(0xffc040);
  function select(m) {
    if (sel) { sel.material = mat(colorOf(sel.userData)); sel = null; }
    if (!m) { card.style.display = 'none'; dirty = true; return; }
    sel = m; m.material = m.material.clone(); m.material.color.lerp(hi, 0.55);
    const [title, rows] = INFO[m.userData.info] || [m.userData.name, []];
    card.innerHTML = `<button class="x" aria-label="Close">&times;</button><h4>${title}</h4><table>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`;
    card.querySelector('.x').onclick = () => select(null);
    card.style.display = 'block'; dirty = true;
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(picks[cur], false)[0]; select(hit ? hit.object : null);
  });

  // put together: the parts arrive in the team's assembly order, one step at a time (data: step, from)
  const STEP_T = 1.7, MOVE_T = 1.1; let playing = false, tPlay = 0;
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3);
  function pose(tt) {                                     // tt seconds into the animation; returns the current step
    const n = (D.scenes[cur].steps || ['']).length, k = Math.floor(tt / STEP_T), f = ease((tt - k * STEP_T) / MOVE_T);
    for (const m of picks[cur]) { const p = m.userData, fr = p.from || [0, 0, 0];
      const st = p.step || 0; m.visible = st <= k; const s = st < k ? 0 : 1 - f; m.position.set(fr[0] * s, fr[1] * s, fr[2] * s); }
    return Math.min(k, n - 1);
  }
  function stopPlay() {
    if (!playing || !cur) return; playing = false; pose(1e6);
    if (opts.play) opts.play.classList.remove('on');
    if (opts.caption) opts.caption.textContent = VIEW[cur]?.caption || '';
  }
  function play() {
    if (!(D.scenes[cur].steps || []).length) return;
    select(null); playing = true; tPlay = performance.now(); opts.play.classList.add('on');
    labels[cur].forEach(L => { L.d.style.display = 'none'; }); dirty = true;
  }
  if (opts.play) opts.play.addEventListener('click', play);

  // one joint at a time
  const VIEW = opts.views || {};
  let cur = null, W = 0, H = 0;
  function show(key) {
    if (cur) { groups[cur].visible = false; labels[cur].forEach(L => { L.d.style.display = 'none'; }); }
    select(null); stopPlay(); cur = key; groups[key].visible = true;
    const b = D.scenes[key].bbox, c = new THREE.Vector3((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
    const narrow = box.clientWidth < 600;                 // phones: portrait frame, step back so the joint and its labels fit
    const rad = 0.5 * Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) * (VIEW[key]?.zoom || 0.62) * (narrow ? 1.45 : 1);
    const fovV = camera.fov * Math.PI / 180, fovH = 2 * Math.atan(Math.tan(fovV / 2) * (camera.aspect || 1));
    const dist = rad / Math.sin(Math.min(fovV, fovH) / 2);
    const v = new THREE.Vector3(...(VIEW[key]?.dir || [0.6, 0.5, 1])).normalize();
    if (VIEW[key]?.target) c.set(...VIEW[key].target);
    controls.target.copy(c); camera.position.copy(c).addScaledVector(v, dist); controls.update();
    (opts.buttons || []).forEach(x => x.classList.toggle('on', x.dataset.joint === key));
    if (opts.play) opts.play.style.display = (D.scenes[key].steps || []).length ? '' : 'none';
    if (opts.caption) opts.caption.textContent = VIEW[key]?.caption || '';
    dirty = true;
  }
  (opts.buttons || []).forEach(x => x.addEventListener('click', () => show(x.dataset.joint)));
  new ResizeObserver(() => { W = box.clientWidth; H = box.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); dirty = true; }).observe(box);
  W = box.clientWidth; H = box.clientHeight; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  show(opts.start || Object.keys(D.scenes)[0]);
  if (opts.play && opts.play.dataset.pending) { delete opts.play.dataset.pending; play(); }   // pressed while still loading

  let nRender = 0, ema = 16, lastDraw = 0, lastAdj = 0; const v3 = new THREE.Vector3();
  if (location.search.includes('debug')) (window.__viewers = window.__viewers || []).push({ id: box.id, renders: () => nRender, view: (k, o) => { VIEW[k] = Object.assign(VIEW[k] || {}, o); show(k); } });
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || !W || !H) return;
    const moved = controls.update();
    if (playing) {
      const tt = (now - tPlay) / 1000, S = D.scenes[cur], k = pose(tt);
      if (tt > S.steps.length * STEP_T + 0.8) stopPlay();
      else if (opts.caption) opts.caption.textContent = `Step ${k + 1} of ${S.steps.length}: ${S.steps[k]}`;
      dirty = true;
    }
    if (!(dirty || moved)) return;
    dirty = false; nRender++;
    if (lastDraw && now - lastDraw < 120) { ema = 0.85 * ema + 0.15 * (now - lastDraw);
      if (now - lastAdj > 900) { if (ema > 26 && pr > 0.6) { pr = Math.max(0.6, pr * 0.8); lastAdj = now; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); }
        else if (ema < 17 && pr < prMax) { pr = Math.min(prMax, pr * 1.15); lastAdj = now; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); } } }
    lastDraw = now;
    renderer.render(scene, camera);
    const placed = [];                                   // labels stay inside the frame and never sit on each other
    for (const L of (playing ? [] : labels[cur])) {
      v3.copy(L.p).project(camera); if (v3.z >= 1) { L.d.style.display = 'none'; continue; }
      L.d.style.display = ''; const w = L.d.offsetWidth + 6, h = L.d.offsetHeight + 4;
      let x = Math.min(Math.max((v3.x + 1) / 2 * W, w / 2), W - w / 2), y = Math.min(Math.max((1 - v3.y) / 2 * H, h / 2 + 50), H - h / 2);
      for (let k = 0; k < 8; k++) {
        const hit = placed.find(r => Math.abs(r[0] - x) < (r[2] + w) / 2 && Math.abs(r[1] - y) < (r[3] + h) / 2);
        if (!hit) break; y = hit[1] + (y >= hit[1] ? 1 : -1) * ((hit[3] + h) / 2 + 1); y = Math.min(Math.max(y, h / 2 + 50), H - h / 2);
      }
      placed.push([x, y, w, h]); L.d.style.left = x + 'px'; L.d.style.top = y + 'px';
    }
  }
  requestAnimationFrame(frame);
  return { show };
}
