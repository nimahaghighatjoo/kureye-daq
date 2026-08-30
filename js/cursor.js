/* =========================================================
   کوره غرب — نشانگر سفارشی «گاززده»
   ---------------------------------------------------------
   یک حلقه با یک گاز کوچک (مثل گازِ زده‌شده از یک کلوچه) که با
   تأخیر نرم دنبال ماوس می‌آید، روی عناصر تعاملی بزرگ و می‌چرخد،
   و روی دکمه‌ی افزودن یک «+» نشان می‌دهد.

   فقط روی pointer:fine و بدون prefers-reduced-motion فعال می‌شود؛
   هرگز جایگزین کرسر لمسی/قلم نمی‌شود. اگر کاربر بین حالت‌ها
   جابه‌جا شود (مثلاً دستگاه هیبریدی)، خودش را زنده/خاموش می‌کند.
   ========================================================= */
(function () {
  'use strict';

  var fine = window.matchMedia('(pointer: fine)');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var root = document.documentElement;
  var dot, ring, active = false;
  var mx = -100, my = -100;              /* موقعیت واقعی ماوس */
  var rx = -100, ry = -100;              /* موقعیت نرم‌شده‌ی حلقه (تأخیردار) */
  var raf = 0, pressed = false;

  var HOVER_SEL = 'a, button, .card, .cat-card, .tab, .chip, .icon-btn, [role="button"], summary';
  var TEXT_SEL  = 'input, textarea, select';

  function build() {
    if (dot) return;
    var wrap = document.createElement('div');
    wrap.className = 'cur-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML =
      '<div class="cur-ring">' +
        '<svg viewBox="0 0 40 40"><path d="M20 3a17 17 0 1 1-7.6 1.8c.5 2.6 2.7 4.4 5.4 4.4 3 0 5.5-2.3 5.7-5.3.2 0 .3-.1.5-.1v-.8Z"/></svg>' +
        '<span class="cur-plus">+</span>' +
      '</div>' +
      '<div class="cur-dot"></div>';
    document.body.appendChild(wrap);
    dot = wrap.querySelector('.cur-dot');
    ring = wrap.querySelector('.cur-ring');
  }

  function loop() {
    /* حلقه با تأخیر نرم دنبال می‌کند، نقطه بلافاصله می‌رود */
    rx += (mx - rx) * 0.18;
    ry += (my - ry) * 0.18;
    var pressScale = pressed ? ' scale(.6)' : '';
    ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) translate(-50%,-50%)';
    dot.style.transform  = 'translate(' + mx + 'px,' + my + 'px) translate(-50%,-50%)' + pressScale;
    raf = requestAnimationFrame(loop);
  }

  function onMove(e) {
    mx = e.clientX; my = e.clientY;
    var t = e.target.closest ? e.target : null;
    if (!t) return;

    var overText = t.closest(TEXT_SEL);
    var overHover = t.closest(HOVER_SEL);
    var overAdd = t.closest('.add-btn, .cart-btn, .btn-primary, .btn-amber');

    root.classList.toggle('cur-over-text', !!overText);
    root.classList.toggle('cur-over-hover', !!overHover && !overText);
    root.classList.toggle('cur-over-add', !!overAdd && !overText);
  }

  function onDown() { pressed = true; root.classList.add('cur-down'); }
  function onUp()   { pressed = false; root.classList.remove('cur-down'); }
  function onLeaveWindow() { root.classList.add('cur-hidden'); }
  function onEnterWindow() { root.classList.remove('cur-hidden'); }

  function activate() {
    if (active) return;
    active = true;
    build();
    root.classList.add('cur-fx-on');
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeaveWindow);
    document.addEventListener('mouseenter', onEnterWindow);
    raf = requestAnimationFrame(loop);
  }

  function deactivate() {
    if (!active) return;
    active = false;
    root.classList.remove('cur-fx-on', 'cur-over-text', 'cur-over-hover', 'cur-over-add', 'cur-down', 'cur-hidden');
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointerup', onUp);
    document.removeEventListener('mouseleave', onLeaveWindow);
    document.removeEventListener('mouseenter', onEnterWindow);
    cancelAnimationFrame(raf);
    if (dot) { dot.parentNode.remove(); dot = ring = null; }
  }

  function evaluate() {
    if (fine.matches && !reduced.matches) activate();
    else deactivate();
  }

  /* واکنش به تغییر نوع دستگاه (مثلاً لپ‌تاپ لمسی که موس هم دارد) یا تغییر تنظیمات کاربر */
  (fine.addEventListener ? fine.addEventListener.bind(fine) : fine.addListener.bind(fine))('change', evaluate);
  (reduced.addEventListener ? reduced.addEventListener.bind(reduced) : reduced.addListener.bind(reduced))('change', evaluate);

  /* ذره‌های ریز کلوچه که هنگام افزودن به سبد از نشانگر می‌پاشند */
  window.__cursorCrumbBurst = function (x, y) {
    if (!active) return;
    var colors = ['#F2A32C', '#E0342A', '#FFC15E'];
    for (var i = 0; i < 6; i++) {
      var p = document.createElement('span');
      p.className = 'cur-crumb';
      var ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
      var dist = 26 + Math.random() * 18;
      p.style.left = x + 'px';
      p.style.top = y + 'px';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      p.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
      document.body.appendChild(p);
      p.addEventListener('animationend', function () { this.remove(); });
    }
  };

  evaluate();
})();
