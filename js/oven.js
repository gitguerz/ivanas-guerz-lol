// Ivana's: looking into a wood-fired oven. The fire is on the left; a pie sits on the floor.
// The crust is 90 little sections. Each one cooks faster the more it faces the fire, so you have to turn the pie
// (drag around it, or wave your hand) to get even leopard spots all the way around. Leave it and one side burns.

const canvas = document.getElementById('oven');                      // the oven
const ctx = canvas.getContext('2d');                                 // its pen
const hint = document.getElementById('oven-hint');                   // the line that says what to do
const fill = document.getElementById('char-fill');                   // the doneness bar
const autoBtn = document.getElementById('auto');                     // "Turn it for me"
const handBtn = document.getElementById('hand-on');                  // "Turn with my hand"
const againBtn = document.getElementById('again');                   // "Another pie"
const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // people who asked for less motion

const N = 90;                                                        // crust sections around the pie
let seed = 5;                                                        // fixed seed: the same pie every load
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // tiny repeatable random numbers
const spots = Array.from({ length: N }, () => Array.from({ length: 1 + Math.floor(rnd() * 2.4) }, () => ({ t: rnd(), r: .3 + rnd() * .7, s: .5 + rnd() * .9 }))); // leopard spots waiting in each section
const cheese = Array.from({ length: 14 }, (_, k) => ({ a: k * 2.39996, d: .14 + .58 * Math.sqrt((k + .5) / 14), s: .075 + rnd() * .035 })); // torn mozzarella, spread evenly on a sunflower spiral

let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0, fx = 0, fy = 0;    // canvas size, pie center and radius, fire position
let cook = new Array(N).fill(0);                                     // how cooked each section is: 0 raw, 1 perfect, 1.4 burnt
let rot = 0, baking = false, done = false, spin = 0, t0 = 0;         // pie rotation, state, auto-turn speed, start time

function size() {                                                    // fit everything to the canvas
  const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2); // size
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); // pixels
  R = Math.min(W * .2, H * .2, 170); cx = W / 2; cy = H * (W < 640 ? .5 : .58); // the pie
  fx = Math.max(W * (W < 640 ? .17 : .1), cx - R * 2.6); fy = cy - R * .15; // the fire, to the left, never off the edge
}

// ---------- baking ----------
function bake(dt) {                                                  // cook the pie for dt seconds
  for (let i = 0; i < N; i++) {                                      // every crust section
    const world = (i / N) * 6.283 + rot;                             // where it's facing right now
    const face = Math.max(0, Math.cos(world - Math.PI));             // 1 when it faces the fire (left), 0 when it faces away
    cook[i] += dt * (.03 + .28 * face * face * face);                // a little everywhere, a lot where the fire is
  }
  const lo = Math.min(...cook), hi = Math.max(...cook), avg = cook.reduce((a, b) => a + b, 0) / N; // the spread
  fill.style.width = Math.min(100, avg * 100).toFixed(0) + '%';      // the bar
  const tell = msg => { if (hint.textContent !== msg) hint.textContent = msg; }; // only speak when there's something new
  if (hi > 1.15 && lo < .6) tell("That side's catching. Keep turning.");  // warn them
  else if (lo > .45 && hi < 1.15) tell('Looking good. Keep it moving.');  // encourage them
  if (lo >= .92) finish(hi);                                         // every section is done
}
function finish(hi) {                                                // the pie comes out
  done = true; baking = false; spin = 0;                             // stop
  hint.textContent = hi > 1.35 ? "Charred on one side. Ivana's would've turned it more." : 'Bella. Leopard spots all the way around.'; // the verdict
  autoBtn.hidden = true; againBtn.hidden = false;                    // offer another
}
againBtn.addEventListener('click', () => {                           // "Another pie"
  cook = new Array(N).fill(0); done = false; baking = true; rot = 0; // a fresh pie, straight into the oven
  hint.textContent = "The fire's on the left. Drag around the pie to turn it so the crust chars even."; // instructions again
  autoBtn.hidden = false; againBtn.hidden = true; fill.style.width = '0%'; // reset the buttons and bar
});
autoBtn.addEventListener('click', () => {                            // "Turn it for me"
  baking = true; spin = 1.4;                                         // turn steadily
  if (still) { cook = cook.map(() => 1); finish(1); }                // reduced motion: just finish it
});

// ---------- drawing ----------
function crustColor(c) {                                             // dough → golden → char, by how cooked
  const stops = [[0, [233, 207, 156]], [.75, [214, 150, 72]], [1.1, [150, 82, 34]], [1.5, [38, 24, 16]]]; // the color stops
  for (let k = 1; k < stops.length; k++) if (c <= stops[k][0] || k === stops.length - 1) { // find the two stops it's between
    const [a, ca] = stops[k - 1], [b, cb] = stops[k], t = Math.max(0, Math.min(1, (c - a) / (b - a))); // how far between them
    return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * t)).join(',')})`; // mix
  }
}
function drawOven(time) {                                            // the oven chamber and the fire
  ctx.fillStyle = '#141210'; ctx.fillRect(0, 0, W, H);              // darkness at the edges
  const floor = ctx.createRadialGradient(fx, fy, R * .3, cx, cy, Math.max(W, H) * .7); // fire light across the floor
  floor.addColorStop(0, 'rgba(242,162,58,.55)'); floor.addColorStop(.35, 'rgba(120,60,25,.45)'); floor.addColorStop(1, 'rgba(20,18,16,0)'); // hot near the fire, dark far away
  ctx.fillStyle = '#2b2621'; ctx.beginPath(); ctx.ellipse(cx, cy + R * .1, W * .52, H * .5, 0, 0, 7); ctx.fill(); // the oven floor
  ctx.fillStyle = floor; ctx.fillRect(0, 0, W, H);                   // light it
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;            // bricks around the dome
  for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * W * .46, cy + R * .1 + Math.sin(a) * H * .44); ctx.lineTo(cx + Math.cos(a) * W * .52, cy + R * .1 + Math.sin(a) * H * .5); ctx.stroke(); } // brick joints
  ctx.fillStyle = '#3a2416';                                         // two logs
  ctx.save(); ctx.translate(fx, fy + R * .35); ctx.rotate(.5); ctx.fillRect(-R * .5, -R * .07, R, R * .14); ctx.rotate(-1); ctx.fillRect(-R * .5, -R * .07, R, R * .14); ctx.restore(); // crossed
  ctx.globalCompositeOperation = 'lighter';                          // flames add light
  for (let k = 0; k < 7; k++) {                                      // seven flickering tongues
    const fl = Math.sin(time / 140 + k * 1.7) * .5 + .5;             // flicker
    const g = ctx.createRadialGradient(fx + (k - 3) * R * .1, fy + R * .1 - fl * R * .25, 2, fx + (k - 3) * R * .1, fy, R * (.45 + fl * .25)); // one flame
    g.addColorStop(0, 'rgba(255,230,150,.9)'); g.addColorStop(.4, 'rgba(242,120,40,.45)'); g.addColorStop(1, 'rgba(242,90,20,0)'); // white-hot core to orange edge
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx + (k - 3) * R * .1, fy, R * .8, 0, 7); ctx.fill(); // draw it
  }
  ctx.globalCompositeOperation = 'source-over';                      // back to normal
}
function drawPie() {                                                 // the pizza, top down, turned by rot
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);                // turn it
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(R * .04, R * .06, R * 1.02, 0, 7); ctx.fill(); // shadow on the floor
  for (let i = 0; i < N; i++) {                                      // the crust, section by section
    const a0 = i / N * 6.283, a1 = (i + 1.06) / N * 6.283;           // this section's slice of the circle
    ctx.fillStyle = crustColor(cook[i]);                             // its color
    ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.arc(0, 0, R * .84, a1, a0, true); ctx.closePath(); ctx.fill(); // the ring segment
  }
  ctx.fillStyle = '#b8321b'; ctx.beginPath(); ctx.arc(0, 0, R * .85, 0, 7); ctx.fill(); // tomato sauce
  for (const c of cheese) {                                          // mozzarella blobs
    const i = Math.floor(((c.a / 6.283) * N) % N);                   // the crust section nearest it
    ctx.fillStyle = cook[i] > .8 ? '#f1dfb8' : '#f8f2e4';            // browns a little as it cooks
    ctx.beginPath(); ctx.arc(Math.cos(c.a) * c.d * R, Math.sin(c.a) * c.d * R, c.s * R, 0, 7); ctx.fill(); // the blob
  }
  ctx.fillStyle = '#1c120c';                                         // leopard spots
  for (let i = 0; i < N; i++) {                                      // each section
    const strength = Math.max(0, Math.min(1, (cook[i] - .55) * 2.2)); // spots come in as it chars
    if (!strength) continue;                                         // not yet
    for (const s of spots[i]) {                                      // its spots
      const a = (i + s.t) / N * 6.283, rr = R * (.86 + s.r * .12);   // where on the crust
      ctx.globalAlpha = strength * .85; ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, R * .028 * s.s, 0, 7); ctx.fill(); // the spot
    }
  }
  ctx.globalAlpha = 1;                                               // full strength again
  if (done) for (let k = 0; k < 6; k++) {                            // basil goes on once it's out of the oven
    const a = k / 6 * 6.283 + .4, d = R * (k % 2 ? .45 : .2);        // where each leaf lands
    ctx.save(); ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(a); // place it
    ctx.fillStyle = '#3d6b35'; ctx.beginPath(); ctx.ellipse(0, 0, R * .1, R * .05, 0, 0, 7); ctx.fill(); // the leaf
    ctx.restore();                                                   // next leaf
  }
  ctx.restore();                                                     // done turning
}
let lastMove = performance.now();                                    // when the visitor last did anything
for (const ev of ['pointermove', 'pointerdown', 'keydown', 'scroll']) addEventListener(ev, () => { lastMove = performance.now(); }, { passive: true }); // any sign of life
const resting = () => still || performance.now() - lastMove > 4500;  // background motion stops by itself within 5 seconds, or right away with reduced motion
let last = performance.now(), fireT = 0;                             // for frame timing, and the fire's own clock
function frame(time) {                                               // one frame
  const dt = Math.min(.05, (time - last) / 1000); last = time;       // seconds since last frame, capped
  if (baking && !done) { rot += spin * dt; bake(dt); }               // turn (if auto) and bake
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);                            // CSS pixels
  if (!resting()) fireT += dt * 1000;                                // the fire flickers while someone's here
  drawOven(fireT); drawPie();                                         // draw
  requestAnimationFrame(frame);                                      // next frame
}

// ---------- turning by hand: drag around the pie ----------
let dragA = null;                                                    // the angle where the drag is
function angleAt(e) { const r = canvas.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - cy, e.clientX - r.left - cx); } // pointer angle around the pie
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); dragA = angleAt(e); baking = baking || !done; spin = 0; }); // grab the peel
canvas.addEventListener('pointermove', e => {                        // turning
  if (dragA === null) return;                                        // not dragging
  const a = angleAt(e); let d = a - dragA;                           // how far it moved
  if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283;         // take the short way round
  rot += d; dragA = a;                                               // turn the pie
});
canvas.addEventListener('pointerup', () => { dragA = null; });        // let go
canvas.addEventListener('pointercancel', () => { dragA = null; });    // or the browser took over

// ---------- turning with your hand ----------
let landmarker = null, camOn = false, lastX = null;                  // hand model, camera state, last palm position
handBtn.addEventListener('click', async () => {                      // "Turn with my hand"
  if (camOn) { stopCam(); return; }                                  // pressing again turns it off
  handBtn.textContent = 'Starting camera…';                          // tell them it's working
  try {
    const video = document.getElementById('cam');                    // the hidden video
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } }); // front camera
    await video.play();                                              // start the feed
    if (!landmarker) {                                               // load the hand model once
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs'); // MediaPipe
      const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'); // its engine
      landmarker = await vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1 }); // one hand
    }
    camOn = true; baking = baking || !done; handBtn.textContent = 'Turn camera off'; // it's on
    hint.textContent = 'Sweep your hand side to side to spin the pie.'; // new instruction
    track(video);                                                    // start watching
  } catch (err) { handBtn.textContent = 'Camera unavailable'; hint.textContent = 'No camera here. The mouse, a finger or the buttons all work.'; }      // no camera, or permission denied
});
function track(video) {                                              // read the hand every frame
  if (!camOn) return;                                                // stopped
  const res = landmarker.detectForVideo(video, performance.now());   // find the hand
  const h = res.landmarks && res.landmarks[0];                       // the first hand
  if (h) { const x = 1 - h[9].x; if (lastX !== null) rot += (x - lastX) * 9; lastX = x; } else lastX = null; // palm moving sideways turns the pie
  requestAnimationFrame(() => track(video));                         // next frame
}
function stopCam() {                                                 // turn the camera off
  camOn = false; const v = document.getElementById('cam');           // stop tracking
  if (v.srcObject) v.srcObject.getTracks().forEach(t => t.stop());   // release the camera
  v.srcObject = null; handBtn.textContent = 'Turn with my hand'; // back to the start
}

// ---------- open now, and today's row ----------
(function openState() {                                              // is it open, in New York time?
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })); // the shop's clock
  const day = now.getDay(), m = now.getHours() * 60 + now.getMinutes(); // weekday, minutes since midnight
  const hours = { 0: [720, 1200], 2: [660, 1200], 3: [660, 1200], 4: [660, 1200], 5: [660, 1260], 6: [720, 1260] }; // Tue to Sun
  const badge = document.getElementById('open-badge'), h = hours[day]; // badge, today's hours
  if (h && m >= h[0] && m < h[1]) { badge.classList.add('is-open'); badge.textContent = 'Open now'; } else badge.textContent = 'Closed now'; // open or closed
  document.querySelectorAll('.week tr').forEach(r => { if (r.dataset.days.split(' ').includes(String(day))) r.classList.add('is-today'); }); // today
})();

// ---------- start ----------
size(); addEventListener('resize', () => { if (canvas.getBoundingClientRect().width !== W) size(); }); // fit, and refit when the width changes
                                                                     // the pie starts baking on the first turn, so nobody comes back to a burnt one
requestAnimationFrame(frame);                                        // start drawing
