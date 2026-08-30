/* =========================================================
   کوره غرب — شیدر هیرو: «اسکن حرارتی کوره»
   ---------------------------------------------------------
   یک نوار حرارت کهربایی که روی خمیر و پنیر پیتزا حرکت می‌کند و
   نقاط ماتریسی را روشن می‌کند. مسیر نوار را نقشه‌ی عمقِ همان عکس
   تعیین می‌کند، پس حرکت روی فرم واقعی غذا می‌نشیند نه روی صفحه.

   با Three.js TSL نوشته شده. WebGPU در دسترس باشد از آن استفاده
   می‌شود، وگرنه خود Three به WebGL2 برمی‌گردد.
   این ماژول فقط با import پویا و پشت چند شرط بارگذاری می‌شود
   (js/app.js) تا لود اولیه‌ی صفحه سنگین نشود.
   ========================================================= */

import * as THREE from 'three/webgpu';
import {
  abs, add, blendScreen, float, mix, mod, mx_cell_noise_float, oneMinus,
  pass, smoothstep, texture, uniform, uv, vec2, vec3
} from 'three/tsl';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';

const COLOR_SRC = 'https://images.unsplash.com/photo-1520201163981-8cc95007dd2a' +
                  '?w=1280&h=800&fit=crop&crop=entropy&q=85&auto=format';
const DEPTH_SRC = 'assets/hero-depth.webp';
const IMG_W = 1280, IMG_H = 800;

/* رنگ‌های برند — همان توکن‌های CSS، نه قرمز خام */
const EMBER_HOT  = [1.00, 0.66, 0.16];   // کهربایی داغ
const EMBER_COOL = [0.94, 0.16, 0.07];   // قرمز زغالی

export async function initHeroShader(canvas, opts = {}) {
  const onReady = opts.onReady || function () {};

  /* ---------- بارگذاری بافت‌ها ---------- */
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin('anonymous');
  const load = (src) => new Promise((res, rej) => loader.load(src, res, undefined, rej));

  const [rawMap, depthMap] = await Promise.all([load(COLOR_SRC), load(DEPTH_SRC)]);
  for (const t of [rawMap, depthMap]) {
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
  }
  depthMap.colorSpace = THREE.NoColorSpace;   // عمق داده است، نه رنگ

  /* ---------- رندرر ---------- */
  const renderer = new THREE.WebGPURenderer({
    canvas, antialias: false, alpha: true, powerPreference: 'low-power'
  });
  await renderer.init();
  renderer.setClearColor(0x000000, 0);

  const backend = renderer.backend && renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2';

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /* ---------- یونیفرم‌ها ---------- */
  const uPointer  = uniform(new THREE.Vector2(0, 0));
  const uProgress = uniform(0);
  const uCover    = uniform(new THREE.Vector2(1, 1));   // اصلاح نسبت تصویر (cover)
  const uReveal   = uniform(0);                         // ظهور نرم بعد از آماده شدن

  /* ---------- گراف TSL ---------- */
  /* uv اصلاح‌شده تا عکس بدون کشیدگی کل هیرو را بپوشاند */
  const coverUv = uv().sub(0.5).mul(uCover).add(0.5);

  const tDepth = texture(depthMap, coverUv);

  /* پارالاکس: نقاط نزدیک‌تر بیشتر با حرکت ماوس جابه‌جا می‌شوند */
  const parallax = 0.012;
  const tMap = texture(rawMap, coverUv.add(tDepth.r.mul(uPointer).mul(parallax)));

  /* ماتریس نقطه‌ای — سلول‌ها مربع می‌مانند چون uv نسبت‌اصلاح‌شده است */
  const aspect = float(IMG_W).div(IMG_H);
  const cellUv = vec2(coverUv.x.mul(aspect), coverUv.y);
  const tiling = vec2(62.0);
  const tiled  = mod(cellUv.mul(tiling), 2.0).sub(1.0);
  const grain  = mx_cell_noise_float(cellUv.mul(tiling).div(2));
  const dots   = float(smoothstep(0.62, 0.34, float(tiled.length()))).mul(grain.mul(0.75).add(0.25));

  /* نوار حرارت: خط هم‌ترازِ عمق که با uProgress جارو می‌شود */
  const band  = float(0.10);   /* پهنای نوار حرارت روی محور عمق */
  const edge  = abs(tDepth.r.sub(uProgress));
  const flow  = oneMinus(smoothstep(0, band, edge));
  const core  = oneMinus(smoothstep(0, band.mul(0.35), edge));   // مغز داغ‌تر نوار

  /* رنگ زغال: لبه‌ها قرمز، مغز کهربایی — مثل فلزِ داغ */
  const ember = mix(
    vec3(EMBER_COOL[0], EMBER_COOL[1], EMBER_COOL[2]),
    vec3(EMBER_HOT[0],  EMBER_HOT[1],  EMBER_HOT[2]),
    core
  );

  /* روی عکسِ روشنِ پنیر، blendScreen عملاً دیده نمی‌شود.
     پس زیر نوار کمی تصویر را تیره می‌کنیم و بعد زغال را اضافه می‌کنیم؛
     همان کاری که حرارت واقعی می‌کند: کاراملی‌شدن + تابش. */
  const heat   = dots.mul(flow).mul(uReveal);
  const scorch = oneMinus(flow.mul(uReveal).mul(0.72));   /* نوار، عکس را می‌سوزاند */
  const glow   = ember.mul(heat).mul(1.95);               /* در گاموت می‌ماند تا کهربایی بماند */
  const final  = blendScreen(tMap.mul(scorch), glow);

  const material = new THREE.MeshBasicNodeMaterial({ colorNode: final, transparent: true });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  scene.add(quad);

  /* ---------- پس‌پردازش: درخشش ملایم ---------- */
  const Pipeline = THREE.RenderPipeline || THREE.PostProcessing;   // نام در نسخه‌های جدید عوض شده
  const post = new Pipeline(renderer);
  const scenePass = pass(scene, camera);
  const sceneColor = scenePass.getTextureNode('output');
  /* آستانه بالای روشنایی پنیر (~۰.۸۵) تا فقط زغال‌ها هاله بگیرند،
     نه کل عکس. پایین‌تر از این، تصویر شسته و مه‌آلود می‌شود. */
  post.outputNode = add(sceneColor, bloom(sceneColor, 1.15, 0.62, 1.02));

  /* ---------- اندازه و نسبت ---------- */
  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);

    const aScreen = w / h, aImg = IMG_W / IMG_H;
    if (aScreen > aImg) uCover.value.set(1, aImg / aScreen);
    else                uCover.value.set(aScreen / aImg, 1);
  }
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  /* ---------- ورودی اشاره‌گر (نرم‌شده) ---------- */
  const target = new THREE.Vector2(0, 0);
  function onPointer(e) {
    target.set((e.clientX / window.innerWidth) * 2 - 1,
               -(e.clientY / window.innerHeight) * 2 + 1);
  }
  window.addEventListener('pointermove', onPointer, { passive: true });

  /* ---------- حلقه‌ی رندر ---------- */
  let running = true, raf = 0, revealed = false;
  let t0 = performance.now(), paused = 0;          /* THREE.Clock منسوخ شده */

  function frame() {
    if (!running) return;
    const t = (performance.now() - t0) / 1000;

    /* جارو از دور به نزدیک، با مکث کوتاه در انتها */
    const cycle = (t * 0.16) % 1;
    uProgress.value = smoothCycle(cycle);

    uPointer.value.lerp(target, 0.055);
    uReveal.value += ((revealed ? 1 : 0) - uReveal.value) * 0.05;

    post.render();                                  /* renderAsync منسوخ شده */

    if (!revealed) { revealed = true; onReady(); }
    raf = requestAnimationFrame(frame);
  }
  function smoothCycle(x) {
    /* منحنی ease-in-out تا نوار در دو سر حرکت کند شود */
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function start() {
    if (running) return;
    running = true;
    t0 += performance.now() - paused;               /* زمان توقف را جبران کن تا نوار نپرد */
    frame();
  }
  function stop() {
    if (!running) return;
    running = false; paused = performance.now(); cancelAnimationFrame(raf);
  }

  /* وقتی هیرو از دید خارج شد یا تب پنهان شد، رندر متوقف شود (باتری/CPU) */
  const io = new IntersectionObserver((es) => { es[0].isIntersecting ? start() : stop(); },
                                      { threshold: 0.02 });
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    document.hidden ? stop() : (canvas.getBoundingClientRect().bottom > 0 && start());
  });

  frame();

  return {
    backend,
    destroy() {
      stop(); ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove', onPointer);
      material.dispose(); quad.geometry.dispose();
      rawMap.dispose(); depthMap.dispose(); renderer.dispose();
    }
  };
}
