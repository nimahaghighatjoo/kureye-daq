/* =========================================================
   پس‌زمینه‌ی زنده: پیتزایی که مواد از رویش بلند می‌شوند
   ---------------------------------------------------------
   نسخه‌ی اول این فایل فریم‌های ویدیو را اسکراب می‌کرد. مشکل این بود که
   خودِ ویدیو انفجار فیزیکی ندارد — یک تیلت دوربین و یک دیزالو دارد.
   هرچقدر بهتر پخشش می‌کردیم، چیزی که در ویدیو نبود بیرون نمی‌آمد.

   حالا خودِ حرکت ساخته می‌شود: هشت ماده‌ی واقعی از عکس برش خورده‌اند و
   ~۵۸ نمونه از آن‌ها روی سطح چیده شده. اسکرول یک عدد می‌دهد (۰ تا ۱ و
   برگشت)، و هر ماده با تأخیر، جهت، چرخش و ارتفاع مخصوص خودش بلند می‌شود.
   جای خالی‌اش با یک گودی سایه‌دار تیره می‌شود تا واقعاً «کنده شده» به نظر برسد.

   وزن کل: ~۱۶۰ کیلوبایت (به‌جای ۲٫۴ مگابایت فریم).
   ========================================================= */
(function () {
  'use strict';

  var BACK     = 'assets/pizza-back.webp';    // صحنه‌ی تار (عمق میدان)
  var DISC     = 'assets/pizza-disc.webp';    // خود پیتزا، جدا از صحنه
  var ATLAS    = 'assets/pizza-toppings.webp';
  var CELL     = 128;                 // اندازه‌ی هر خانه‌ی اطلس
  var COUNT    = 178;                 // تعداد مواد روی پیتزا
  var CYCLES   = 3;                   // چند بار بلندشدن+نشستن در طول صفحه

  // در فایل دیسک، شعاع خمیر ۰٫۹۴۳۵ نصفِ عرض تصویر است
  var DISC_R  = 0.9569;
  // پیتزا چقدر از ارتفاع ویوپورت را بگیرد (قطر). فضای اطراف عمداً باز
  // می‌ماند تا موادِ بلندشده جا برای رفتن داشته باشند.
  var PIZZA_H = 0.78;

  // [ایندکس اطلس، شعاع واقعی در عکس ۱۲۸۰، وزن انتخاب]
  var KINDS = [
    [0, 43, 16],  // پپرونی
    [1, 43, 14],  // پپرونی ۲
    [2, 20,  9],  // زیتون
    [3, 19,  7],  // زیتون ۲
    [4, 30, 14],  // قارچ
    [5, 35, 12],  // فلفل دلمه‌ای
    [6, 26, 10],  // فلفل ۲
    [7, 28, 11]   // پیاز قرمز
  ];

  /* ---------- گیت‌ها ---------- */
  // حالا که وزن ناچیز است، فقط حرکت‌کاهیده و دستگاه‌های خیلی ضعیف کنار می‌مانند.
  function allowed() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (navigator.deviceMemory && navigator.deviceMemory < 2) return false;
    return true;
  }
  if (!allowed()) return;

  /* ---------- تصادفِ تکرارپذیر ----------
     Math.random نه: چیدمان باید بین رفرش‌ها و بین رندرها ثابت بماند. */
  function mulberry(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------- چیدمان مواد ---------- */
  function pickKind(rnd) {
    var total = 0, i;
    for (i = 0; i < KINDS.length; i++) total += KINDS[i][2];
    var x = rnd() * total;
    for (i = 0; i < KINDS.length; i++) { x -= KINDS[i][2]; if (x <= 0) return KINDS[i]; }
    return KINDS[0];
  }

  function buildPieces() {
    var rnd = mulberry(20260827);
    var out = [];
    // نمونه‌برداری با دفع: نقاط خیلی نزدیک به هم رد می‌شوند تا چیدمان
    // طبیعی دربیاید و مواد روی هم تلنبار نشوند.
    var tries = 0;
    while (out.length < COUNT && tries < COUNT * 60) {
      tries++;
      var ang = rnd() * Math.PI * 2;
      var rad = Math.sqrt(rnd()) * 0.845;        // sqrt: توزیع یکنواخت روی سطح
      var hx = Math.cos(ang) * rad, hy = Math.sin(ang) * rad;
      var kind = pickKind(rnd);
      var size = kind[1] / 401 * (0.85 + rnd() * 0.4);   // شعاع نسبت به شعاع پیتزا
      var okay = true;
      for (var i = 0; i < out.length; i++) {
        var dx = out[i].hx - hx, dy = out[i].hy - hy;
        if (Math.sqrt(dx * dx + dy * dy) < (out[i].size + size) * 0.50) { okay = false; break; }
      }
      if (!okay) continue;

      // جهت پرتاب: بیشتر شعاعی به بیرون، با کمی انحراف تا مکانیکی نشود
      var fly = ang + (rnd() - 0.5) * 1.05;
      out.push({
        hx: hx, hy: hy, size: size, kind: kind[0],
        fx: Math.cos(fly), fy: Math.sin(fly),
        dist: 0.10 + Math.pow(rnd(), 2) * 0.56,   // چقدر دور می‌شود
        rise: 0.12 + Math.pow(rnd(), 2) * 0.52,   // چقدر بالا می‌آید
        rot0: rnd() * Math.PI * 2,
        spin: (rnd() - 0.5) * 1.9,
        delay: rnd() * 0.34             // تأخیر پلکانی: همه با هم بلند نمی‌شوند
      });
    }
    // ترتیب رسم: کوچک‌ترها اول، تا موادی که بالاتر می‌آیند روی بقیه بیفتند
    out.sort(function (a, b) { return (a.rise + a.size) - (b.rise + b.size); });
    return out;
  }

  /* ---------- حالت ---------- */
  var pieces = buildPieces();
  var back = null, disc = null, atlas = null, shadow = null;
  var canvas, ctx, layer = null, dpr = 1;
  var live = false, pending = false;

  /* ---------- بافت‌های کمکی (یک‌بار ساخته می‌شوند) ---------- */
  function makeBlob(inner, outer, size) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.55, inner);
    grad.addColorStop(1, outer);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
    return c;
  }

  /* ---------- بوم ---------- */
  function build() {
    var wrap = document.createElement('div');
    wrap.className = 'pizza-bg';
    wrap.setAttribute('aria-hidden', 'true');
    canvas = document.createElement('canvas');
    wrap.appendChild(canvas);
    document.body.insertBefore(wrap, document.body.firstChild);
    layer = wrap;
    ctx = canvas.getContext('2d', { alpha: false });
    // گودی: قهوه‌ای تیره با ضرب، تا ماده‌ی زیرین را به سایه بنشاند
    shadow = makeBlob('rgba(24,14,8,.62)', 'rgba(24,14,8,0)', 96);
    resize();
    window.addEventListener('resize', debounce(function () { resize(); schedule(); }, 150));
  }

  function resize() {
    // عمداً innerWidth نه: نوار اسکرول را می‌شمارد ولی ظرف fixed نمی‌شمارد،
    // و چون صفحه RTL است سرریزش به چپ می‌زد.
    var w = layer.clientWidth  || document.documentElement.clientWidth;
    var h = layer.clientHeight || document.documentElement.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    canvas.width  = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width  = w + 'px';
    canvas.style.height = h + 'px';
  }

  /* ---------- پیشرفت اسکرول ---------- */
  function progress() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, window.scrollY / max));
  }

  /* ---------- ضربان تعاملی ----------
     وقتی کاربر چیزی به سبد اضافه می‌کند، پس‌زمینه یک تکان کوتاه می‌خورد.
     پس‌زمینه‌ای که فقط به اسکرول واکنش بدهد تزئین است؛ این آن را به خودِ
     عملِ سفارش گره می‌زند. */
  var pulseStart = 0;
  var PULSE_MS = 900;

  function pulseAmount() {
    if (!pulseStart) return 0;
    var t = (performance.now() - pulseStart) / PULSE_MS;
    if (t >= 1) { pulseStart = 0; return 0; }
    // بالا رفتن سریع، برگشت نرم
    return t < 0.22 ? smooth(t / 0.22) : smooth(1 - (t - 0.22) / 0.78);
  }

  window.__pizzaPulse = function () {
    if (!live) return;
    pulseStart = performance.now();
    animate();
  };

  // تا وقتی ضربان زنده است هر فریم دوباره رسم می‌کن؛ بعدش خودش می‌ایستد
  // و دیگر هیچ حلقه‌ی rAFی در پس‌زمینه نمی‌ماند.
  var animating = false;
  function animate() {
    if (animating) return;
    animating = true;
    (function step() {
      draw();
      if (pulseStart) requestAnimationFrame(step);
      else animating = false;
    })();
  }

  function explodeAt(p) {
    var t  = p * CYCLES;
    var ph = t - Math.floor(t);
    return ph < 0.5 ? ph * 2 : (1 - ph) * 2;   // موج مثلثی: ۰ → ۱ → ۰
  }

  function smooth(t) { return t * t * (3 - 2 * t); }

  /* ---------- رسم ---------- */
  function draw() {
    pending = false;
    if (!live) return;

    var cw = canvas.width, ch = canvas.height;
    var p  = progress();
    // ضربان روی مقدار اسکرول سوار می‌شود، جایگزینش نمی‌شود
    var e  = Math.min(1, explodeAt(p) + pulseAmount() * 0.55);

    // ۱) صحنه‌ی تار به‌عنوان عمق میدان
    var iw = back.naturalWidth, ih = back.naturalHeight;
    var sc = Math.max(cw / iw, ch / ih) * 1.16;
    var dw = iw * sc, dh = ih * sc;
    var slack = Math.max(0, (dh - ch) / 2);
    var shift = (p - 0.5) * ch * 0.13;
    if (shift >  slack) shift =  slack;
    if (shift < -slack) shift = -slack;

    ctx.fillStyle = '#120d0a';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(back, (cw - dw) / 2, (ch - dh) / 2 + shift, dw, dh);

    // ۲) خود پیتزا — سوژه‌ی واضح، با پارالاکس کندتر از پس‌زمینه
    // به کوچک‌ترین بُعد بسته می‌شود نه ارتفاع: روی صفحه‌ی باریکِ موبایل
    // معیارِ ارتفاع پیتزا را از دو طرف بیرون کادر می‌برد.
    var pr = Math.min(cw, ch) * PIZZA_H / 2;   // شعاع خمیر روی صفحه
    var half = pr / DISC_R;                    // نصف عرض تصویر دیسک
    var px = cw / 2;
    var py = ch / 2 + (p - 0.5) * ch * 0.05;

    // سایه‌ی خود پیتزا روی میز
    ctx.globalAlpha = 0.5;
    ctx.drawImage(shadow, px - pr * 1.28, py - pr * 1.16, pr * 2.56, pr * 2.56);
    ctx.globalAlpha = 1;
    ctx.drawImage(disc, px - half, py - half, half * 2, half * 2);

    var i, s, t, tt, cxp, cyp, rr, lift;

    // ۱) سایه روی سطح پنیر — با بلندشدنِ ماده بزرگ‌تر، کم‌رنگ‌تر و جابه‌جا می‌شود.
    //    همین است که حس «بالای پیتزا» را می‌سازد، نه صرفاً «کنارِ» آن.
    for (i = 0; i < pieces.length; i++) {
      s = pieces[i];
      t = (e - s.delay) / (1 - s.delay);
      if (t <= 0) continue;
      tt = smooth(Math.min(1, t));
      lift = tt * s.rise;
      cxp = px + (s.hx + s.fx * s.dist * tt * 0.55) * pr;
      cyp = py + (s.hy + s.fy * s.dist * tt * 0.55) * pr + lift * pr * 0.09;
      rr  = s.size * pr * (1 + lift * 1.15);
      ctx.globalAlpha = 0.46 * (1 - tt * 0.45);
      ctx.drawImage(shadow, cxp - rr, cyp - rr, rr * 2, rr * 2);
    }

    // ۲) خود مواد
    for (i = 0; i < pieces.length; i++) {
      s = pieces[i];
      t = Math.max(0, (e - s.delay) / (1 - s.delay));
      tt = smooth(Math.min(1, t));
      lift = tt * s.rise;
      cxp = px + (s.hx + s.fx * s.dist * tt) * pr;
      cyp = py + (s.hy + s.fy * s.dist * tt) * pr - lift * pr * 0.07;
      rr  = s.size * pr * (1 + lift * 1.05);   // نزدیک‌شدن به دوربین
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(cxp, cyp);
      ctx.rotate(s.rot0 + s.spin * tt);
      ctx.drawImage(atlas, s.kind * CELL, 0, CELL, CELL, -rr, -rr, rr * 2, rr * 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(draw);
  }

  function debounce(fn, ms) {
    var t;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }

  /* ---------- بارگذاری ---------- */
  function loadImg(src) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () { res(img); };
      img.onerror = rej;
      img.src = src;
    });
  }

  function start() {
    build();
    Promise.all([loadImg(BACK), loadImg(DISC), loadImg(ATLAS)]).then(function (r) {
      back = r[0]; disc = r[1]; atlas = r[2];
      live = true;
      document.documentElement.classList.add('kg-bg-on');
      schedule();
    }).catch(function () { /* بدون پس‌زمینه ادامه بده — سایت سالم می‌ماند */ });

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('kg:layout-changed', schedule);
  }

  function boot() {
    if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 1500 });
    else setTimeout(start, 400);
  }

  // load ممکن است هرگز شلیک نشود (کافی است یک عکس روی شبکه گیر کند)،
  // پس با یک مهلت مسابقه می‌دهد.
  var booted = false;
  function once() { if (!booted) { booted = true; boot(); } }
  if (document.readyState === 'complete') once();
  else { window.addEventListener('load', once, { once: true }); setTimeout(once, 2500); }
})();
