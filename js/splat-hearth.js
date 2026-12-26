// Ivana's Cucina — Full-Bleed 3D Wood-Fired Hearth & Rising Ember Gaussian Splatting Backdrop
// Renders a custom depth-sorted 3D Gaussian Splatting cloud in Three.js (WebGL):
// warm brick-oven terracotta glow, rising wood-fire sparks, and floating golden heat embers.
// Accessibility: Honors prefers-reduced-motion and provides a Pause motion toggle (WCAG 2.2 SC 2.2.2).

const hero = document.querySelector('.oven');
const canvas = document.getElementById('splat-canvas');
const pauseBtn = document.getElementById('pause-3d-btn');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
window.__ivanaMotionPaused = still;

if (hero && canvas) {
  initSplatHearth().catch(() => {
    if (pauseBtn) pauseBtn.hidden = true;
  });
}

async function initSplatHearth() {
  const THREE = await import('https://esm.sh/three@0.170.0');

  const isCompact = window.innerWidth < 768;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#17120e');
  scene.fog = new THREE.FogExp2('#17120e', 0.045);

  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 80);
  camera.position.set(0, 0.1, 7.0);

  const splats = [];
  let seed = 14556187;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // tag: 0 = warm terracotta oven brick wall, 1 = rising bright fire sparks, 2 = drifting hearth bokeh embers
  const pushSplat = (x, y, z, r, g, b, size, alpha, tag = 0) => {
    splats.push({ x, y, z, r, g, b, size, alpha, tag });
  };

  // 1. Warm brick-oven hearth wall & glowing terracotta arch halo
  const wallCount = isCompact ? 650 : 1000;
  for (let i = 0; i < wallCount; i++) {
    const x = (rnd() - 0.5) * 18;
    const y = (rnd() - 0.5) * 9.5;
    const z = -4.0 + (rnd() - 0.5) * 1.2;
    const hearthGlow = Math.max(0, 1 - Math.hypot(x - 1.2, y + 1.4) / 6.2);
    pushSplat(
      x, y, z,
      0.16 + hearthGlow * 0.52 + rnd() * 0.04,
      0.08 + hearthGlow * 0.22 + rnd() * 0.03,
      0.04 + hearthGlow * 0.06,
      0.85 + rnd() * 1.3,
      0.22 + rnd() * 0.16,
      0
    );
  }

  // 2. Glowing wood-fire bed along lower-right hearth depth
  const bedCount = isCompact ? 220 : 380;
  for (let i = 0; i < bedCount; i++) {
    const x = -1.5 + rnd() * 8.5;
    const y = -3.4 + Math.pow(rnd(), 1.6) * 2.2;
    const z = -2.2 + (rnd() - 0.5) * 1.6;
    const heat = rnd();
    pushSplat(
      x, y, z,
      1.0,
      0.34 + heat * 0.44,
      0.08 + heat * 0.16,
      0.35 + rnd() * 0.65,
      0.26 + heat * 0.34,
      0
    );
  }

  // 3. Rising glowing wood-fire sparks (looping upward smoothly in vertex shader)
  const sparkCount = isCompact ? 260 : 480;
  for (let i = 0; i < sparkCount; i++) {
    const hot = rnd();
    pushSplat(
      (rnd() - 0.5) * 14,
      (rnd() - 0.5) * 7.6,
      -1.2 + rnd() * 4.4,
      1.0,
      0.46 + hot * 0.44,
      0.10 + hot * 0.28,
      0.10 + rnd() * 0.20,
      0.48 + rnd() * 0.36,
      1
    );
  }

  // 4. Soft warm golden/tomato bokeh heat haze in foreground
  const hazeCount = isCompact ? 140 : 240;
  for (let i = 0; i < hazeCount; i++) {
    const isTomato = rnd() < 0.35;
    pushSplat(
      (rnd() - 0.5) * 13,
      (rnd() - 0.5) * 6.8,
      0.6 + rnd() * 3.4,
      isTomato ? 0.92 : 1.0,
      isTomato ? 0.28 : 0.68,
      isTomato ? 0.14 : 0.24,
      0.24 + rnd() * 0.45,
      0.14 + rnd() * 0.18,
      2
    );
  }

  splats.sort((a, b) => a.z - b.z);

  const count = splats.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);
  const tags = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const s = splats[i];
    positions[i * 3] = s.x;
    positions[i * 3 + 1] = s.y;
    positions[i * 3 + 2] = s.z;
    colors[i * 3] = s.r;
    colors[i * 3 + 1] = s.g;
    colors[i * 3 + 2] = s.b;
    sizes[i] = s.size;
    alphas[i] = s.alpha;
    tags[i] = s.tag;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geometry.setAttribute('aTag', new THREE.BufferAttribute(tags, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uPixelRatio: { value: renderer.getPixelRatio() },
      uTime: { value: 0 }
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      attribute float aTag;
      uniform float uPixelRatio;
      uniform float uTime;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        vec3 pos = position;

        // Tag 1: gently rising sparks that wrap smoothly
        if (aTag > 0.5 && aTag < 1.5) {
          float span = 7.6;
          float speed = 0.42 + fract(abs(pos.x * 0.37 + pos.z * 0.21)) * 0.35;
          pos.y = mod(pos.y + uTime * speed + span * 0.5, span) - span * 0.5;
          pos.x += sin(uTime * 0.9 + pos.y * 1.1) * 0.16;
        }
        // Tag 2: soft drifting heat haze
        if (aTag > 1.5) {
          pos.y += sin(uTime * 0.4 + pos.x * 0.7) * 0.18;
          pos.x += cos(uTime * 0.32 + pos.z * 0.6) * 0.10;
        }

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = clamp((aSize * 305.0 * uPixelRatio) / max(-mvPosition.z, 0.6), 2.0, 200.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float r2 = dot(p, p);
        if (r2 > 0.25) discard;
        float gauss = exp(-r2 * 18.0);
        gl_FragColor = vec4(vColor, gauss * vAlpha);
      }
    `
  });

  scene.add(new THREE.Points(geometry, material));

  let paused = still;
  let targetX = 0, targetY = 0;
  let curX = 0, curY = 0;
  const clock = new THREE.Clock();

  function resize() {
    const r = hero.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  }

  if (pauseBtn) {
    if (paused) {
      pauseBtn.setAttribute('aria-pressed', 'true');
      pauseBtn.textContent = 'Resume motion';
    }
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      window.__ivanaMotionPaused = paused;
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.textContent = paused ? 'Resume motion' : 'Pause motion';
    });
  }

  hero.addEventListener('pointermove', (e) => {
    if (paused) return;
    const r = hero.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    targetX = Math.max(-1, Math.min(1, nx));
    targetY = Math.max(-0.8, Math.min(0.8, -ny));
  });

  function renderSingleFrame() {
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;
    camera.position.x = curX * 1.05;
    camera.position.y = 0.1 + curY * 0.45;
    camera.lookAt(0, 0, -1.5);
    renderer.render(scene, camera);
  }

  function loop() {
    if (!paused) {
      material.uniforms.uTime.value = clock.getElapsedTime();
      renderSingleFrame();
    }
    requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener('resize', resize);
  renderSingleFrame();
  requestAnimationFrame(loop);
}
