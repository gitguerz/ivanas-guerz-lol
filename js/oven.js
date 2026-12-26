// Ivana's Cucina: interactive wood-fired brick oven (90 crust sections, even leopard-spot baking),
// hardened on-device hand turning, accessible mobile menu, and coordinated Pause motion support.
// Privacy: Camera video stays 100% on-device; zero data is collected, recorded, or uploaded.

const canvas = document.getElementById('oven');
const ctx = canvas.getContext('2d');
const hint = document.getElementById('oven-hint');
const fill = document.getElementById('char-fill');
const autoBtn = document.getElementById('auto');
const handBtn = document.getElementById('hand-on');
const againBtn = document.getElementById('again');
const video = document.getElementById('cam');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- accessible mobile menu disclosure ----------
const menuBtn = document.getElementById('menu-toggle');
const mobileNav = document.getElementById('mobile-nav');
if (menuBtn && mobileNav) {
  const closeMenu = () => {
    mobileNav.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.textContent = 'Menu';
  };
  menuBtn.addEventListener('click', () => {
    const opening = mobileNav.hidden;
    mobileNav.hidden = !opening;
    menuBtn.setAttribute('aria-expanded', String(opening));
    menuBtn.textContent = opening ? 'Close' : 'Menu';
  });
  mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !mobileNav.hidden) {
      closeMenu();
      menuBtn.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!mobileNav.hidden && !mobileNav.contains(e.target) && !menuBtn.contains(e.target)) {
      closeMenu();
    }
  });
}

// ---------- pizza crust & toppings ----------
const N = 90;
let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const spots = Array.from({ length: N }, () =>
  Array.from({ length: 1 + Math.floor(rnd() * 2.4) }, () => ({ t: rnd(), r: 0.3 + rnd() * 0.7, s: 0.5 + rnd() * 0.9 }))
);
const cheese = Array.from({ length: 14 }, (_, k) => ({
  a: k * 2.39996,
  d: 0.14 + 0.58 * Math.sqrt((k + 0.5) / 14),
  s: 0.075 + rnd() * 0.035
}));

let W = 0, H = 0, dpr = 1, cx = 0, cy = 0, R = 0, fx = 0, fy = 0;
let cook = new Array(N).fill(0);
let rot = 0, baking = false, done = false, spin = 0;

function size() {
  const r = canvas.getBoundingClientRect();
  W = r.width;
  H = r.height;
  dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  R = Math.min(W * 0.25, H * 0.31, 155);
  cx = W * 0.54;
  cy = H * 0.54;
  fx = Math.max(W * 0.12, cx - R * 2.05);
  fy = cy - R * 0.12;
}

// ---------- baking ----------
function bake(dt) {
  for (let i = 0; i < N; i++) {
    const world = (i / N) * 6.283 + rot;
    const face = Math.max(0, Math.cos(world - Math.PI));
    cook[i] += dt * (0.03 + 0.28 * face * face * face);
  }
  const lo = Math.min(...cook);
  const hi = Math.max(...cook);
  const avg = cook.reduce((a, b) => a + b, 0) / N;
  fill.style.width = Math.min(100, avg * 100).toFixed(0) + '%';
  const tell = (msg) => {
    if (hint.textContent !== msg) hint.textContent = msg;
  };
  if (hi > 1.15 && lo < 0.6) tell("That side's catching. Keep turning.");
  else if (lo > 0.45 && hi < 1.15) tell('Looking good. Keep it moving.');
  if (lo >= 0.92) finish(hi);
}

function finish(hi) {
  done = true;
  baking = false;
  spin = 0;
  if (hi > 1.35) {
    hint.textContent = "Charred on one side. Ivana's would've turned it more.";
  } else {
    hint.innerHTML = '<span lang="it">Bella.</span> Leopard spots all the way around.';
  }
  autoBtn.hidden = true;
  againBtn.hidden = false;
}

againBtn.addEventListener('click', () => {
  cook = new Array(N).fill(0);
  done = false;
  baking = true;
  rot = 0;
  hint.textContent = "The fire's on the left. Drag around the pie so the crust chars even.";
  autoBtn.hidden = false;
  againBtn.hidden = true;
  fill.style.width = '0%';
});

autoBtn.addEventListener('click', () => {
  baking = true;
  spin = 1.4;
  if (still) {
    cook = cook.map(() => 1);
    finish(1);
  }
});

// ---------- drawing ----------
function crustColor(c) {
  const stops = [
    [0, [233, 207, 156]],
    [0.75, [214, 150, 72]],
    [1.1, [150, 82, 34]],
    [1.5, [38, 24, 16]]
  ];
  for (let k = 1; k < stops.length; k++) {
    if (c <= stops[k][0] || k === stops.length - 1) {
      const [a, ca] = stops[k - 1];
      const [b, cb] = stops[k];
      const t = Math.max(0, Math.min(1, (c - a) / (b - a)));
      return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * t)).join(',')})`;
    }
  }
}

function drawOven(time) {
  ctx.fillStyle = '#141210';
  ctx.fillRect(0, 0, W, H);
  const floor = ctx.createRadialGradient(fx, fy, R * 0.3, cx, cy, Math.max(W, H) * 0.72);
  floor.addColorStop(0, 'rgba(255,170,68,.60)');
  floor.addColorStop(0.38, 'rgba(130,62,24,.45)');
  floor.addColorStop(1, 'rgba(20,18,16,0)');
  ctx.fillStyle = '#2b241e';
  ctx.beginPath();
  ctx.ellipse(cx, cy + R * 0.1, W * 0.54, H * 0.52, 0, 0, 7);
  ctx.fill();
  ctx.fillStyle = floor;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(0,0,0,.35)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 36; k++) {
    const a = (k / 36) * 6.283;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * W * 0.45, cy + R * 0.1 + Math.sin(a) * H * 0.44);
    ctx.lineTo(cx + Math.cos(a) * W * 0.52, cy + R * 0.1 + Math.sin(a) * H * 0.52);
    ctx.stroke();
  }

  ctx.fillStyle = '#3a2416';
  ctx.save();
  ctx.translate(fx, fy + R * 0.34);
  ctx.rotate(0.5);
  ctx.fillRect(-R * 0.5, -R * 0.07, R, R * 0.14);
  ctx.rotate(-1);
  ctx.fillRect(-R * 0.5, -R * 0.07, R, R * 0.14);
  ctx.restore();

  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 7; k++) {
    const fl = Math.sin(time / 140 + k * 1.7) * 0.5 + 0.5;
    const g = ctx.createRadialGradient(
      fx + (k - 3) * R * 0.1,
      fy + R * 0.1 - fl * R * 0.25,
      2,
      fx + (k - 3) * R * 0.1,
      fy,
      R * (0.45 + fl * 0.25)
    );
    g.addColorStop(0, 'rgba(255,234,158,.92)');
    g.addColorStop(0.4, 'rgba(246,126,42,.48)');
    g.addColorStop(1, 'rgba(242,90,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fx + (k - 3) * R * 0.1, fy, R * 0.8, 0, 7);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawPie() {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.fillStyle = 'rgba(0,0,0,.38)';
  ctx.beginPath();
  ctx.arc(R * 0.04, R * 0.06, R * 1.02, 0, 7);
  ctx.fill();

  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * 6.283;
    const a1 = ((i + 1.06) / N) * 6.283;
    ctx.fillStyle = crustColor(cook[i]);
    ctx.beginPath();
    ctx.arc(0, 0, R, a0, a1);
    ctx.arc(0, 0, R * 0.84, a1, a0, true);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#b82e18';
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.85, 0, 7);
  ctx.fill();

  for (const c of cheese) {
    const i = Math.floor(((c.a / 6.283) * N) % N);
    ctx.fillStyle = cook[i] > 0.8 ? '#f1dfb8' : '#f9f3e6';
    ctx.beginPath();
    ctx.arc(Math.cos(c.a) * c.d * R, Math.sin(c.a) * c.d * R, c.s * R, 0, 7);
    ctx.fill();
  }

  ctx.fillStyle = '#1c120c';
  for (let i = 0; i < N; i++) {
    const strength = Math.max(0, Math.min(1, (cook[i] - 0.55) * 2.2));
    if (!strength) continue;
    for (const s of spots[i]) {
      const a = ((i + s.t) / N) * 6.283;
      const rr = R * (0.86 + s.r * 0.12);
      ctx.globalAlpha = strength * 0.85;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, R * 0.028 * s.s, 0, 7);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  if (done) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 6.283 + 0.4;
      const d = R * (k % 2 ? 0.45 : 0.2);
      ctx.save();
      ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
      ctx.rotate(a);
      ctx.fillStyle = '#2c5527';
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.1, R * 0.05, 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

let lastMove = performance.now();
for (const ev of ['pointermove', 'pointerdown', 'keydown', 'scroll']) {
  addEventListener(ev, () => { lastMove = performance.now(); }, { passive: true });
}
const resting = () => still || window.__ivanaMotionPaused || performance.now() - lastMove > 4500;
let last = performance.now();
let fireT = 0;

function frame(time) {
  const dt = Math.min(0.05, (time - last) / 1000);
  last = time;
  if (baking && !done) {
    rot += spin * dt;
    bake(dt);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!resting()) fireT += dt * 1000;
  drawOven(fireT);
  drawPie();
  requestAnimationFrame(frame);
}

// ---------- turning by pointer / touch ----------
let dragA = null;
function angleAt(e) {
  const r = canvas.getBoundingClientRect();
  return Math.atan2(e.clientY - r.top - cy, e.clientX - r.left - cx);
}
canvas.addEventListener('pointerdown', (e) => {
  canvas.setPointerCapture(e.pointerId);
  dragA = angleAt(e);
  baking = baking || !done;
  spin = 0;
});
canvas.addEventListener('pointermove', (e) => {
  if (dragA === null) return;
  const a = angleAt(e);
  let d = a - dragA;
  if (d > Math.PI) d -= 6.283;
  if (d < -Math.PI) d += 6.283;
  rot += d;
  dragA = a;
});
canvas.addEventListener('pointerup', () => { dragA = null; });
canvas.addEventListener('pointercancel', () => { dragA = null; });

// ---------- hardened hand tracking: sweep hand to turn the pie ----------
let landmarker = null;
let activeStream = null;
let camState = 'off'; // 'off' | 'starting' | 'on'
let camSession = 0;
let lastX = null;

function stopCam(silent = false) {
  camSession++;
  camState = 'off';
  lastX = null;
  if (activeStream) {
    activeStream.getTracks().forEach((t) => {
      t.enabled = false;
      t.stop();
    });
    activeStream = null;
  }
  if (video && video.srcObject) {
    video.srcObject.getTracks().forEach((t) => {
      t.enabled = false;
      t.stop();
    });
    video.pause();
    video.srcObject = null;
    video.removeAttribute('src');
  }
  handBtn.setAttribute('aria-pressed', 'false');
  handBtn.textContent = 'Turn with my hand';
  if (!silent && !done) {
    hint.textContent = 'Camera off. Drag around the pie or press Turn it for me.';
  }
}

async function startCam() {
  const session = ++camSession;
  camState = 'starting';
  handBtn.setAttribute('aria-pressed', 'true');
  handBtn.textContent = 'Cancel camera…';
  hint.textContent = 'Starting on-device hand tracking (0 data collected)…';

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: 640, height: 480 },
      audio: false
    });
    if (session !== camSession) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    activeStream = stream;
    video.srcObject = stream;
    await video.play();

    if (!landmarker) {
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');
      const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
      const model = await vision.HandLandmarker.createFromOptions(files, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numHands: 1
      });
      if (session !== camSession) {
        model.close?.();
        return;
      }
      landmarker = model;
    }
    if (session !== camSession) return;

    camState = 'on';
    baking = baking || !done;
    handBtn.setAttribute('aria-pressed', 'true');
    handBtn.textContent = 'Turn camera off';
    hint.textContent = 'Sweep your hand side to side to spin the pie.';
    track(session);
  } catch {
    if (session !== camSession) return;
    stopCam(true);
    hint.textContent = 'Camera unavailable or declined. Drag the pie or press Turn it for me.';
  }
}

function track(session) {
  if (camState !== 'on' || session !== camSession) return;
  if (landmarker && video.readyState >= 2) {
    const res = landmarker.detectForVideo(video, performance.now());
    const h = res.landmarks && res.landmarks[0];
    if (h) {
      const x = 1 - h[9].x;
      if (lastX !== null) rot += (x - lastX) * 9;
      lastX = x;
    } else {
      lastX = null;
    }
  }
  requestAnimationFrame(() => track(session));
}

handBtn.addEventListener('click', () => {
  if (camState === 'off') startCam();
  else stopCam(false);
});

window.addEventListener('pagehide', () => { if (camState !== 'off') stopCam(true); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && camState !== 'off') stopCam(true);
});

// ---------- open now (America/New_York) and today's row ----------
(function openState() {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
  const day = now.getDay();
  const m = now.getHours() * 60 + now.getMinutes();
  const hours = {
    0: [720, 1200],  // Sun 12:00 PM - 8:00 PM
    2: [660, 1200],  // Tue 11:00 AM - 8:00 PM
    3: [660, 1200],  // Wed
    4: [660, 1200],  // Thu
    5: [660, 1260],  // Fri 11:00 AM - 9:00 PM
    6: [720, 1260]   // Sat 12:00 PM - 9:00 PM
  };
  const badge = document.getElementById('open-badge');
  const h = hours[day];
  if (h && m >= h[0] && m < h[1]) {
    badge.classList.add('is-open');
    badge.textContent = 'Open now';
  } else {
    badge.textContent = 'Closed now';
  }
  document.querySelectorAll('.week tr').forEach((r) => {
    if (r.dataset.days.split(' ').includes(String(day))) r.classList.add('is-today');
  });
})();

// ---------- start ----------
size();
addEventListener('resize', () => {
  if (canvas.getBoundingClientRect().width !== W) size();
});
requestAnimationFrame(frame);
