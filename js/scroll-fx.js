/* =========================================================
   کوره غرب — انیمیشن‌های اسکرول (GSAP + ScrollTrigger)
   ---------------------------------------------------------
   این ماژول فقط عناصر «ایستا»یی را که هرگز دوباره رندر نمی‌شوند
   هدف می‌گیرد: دسته‌ها، ریل پرفروش‌ها، چرا-ما، نظرات، محله‌ها،
   فوتر. کارت‌های منو (که با فیلتر دسته دوباره ساخته می‌شوند) دست
   نخورده باقی می‌مانند — همان سیستم IntersectionObserver قبلی
   که با re-render سازگار است آن‌ها را مدیریت می‌کند؛ اگر GSAP هم
   به همان عناصر ترنسفورم/اپاسیتی می‌داد، دو سیستم روی هم سوار
   می‌شدند.

   بارگذاری: کلاسیک (UMD)، نه ماژول — باندل‌های GSAP از CDN از
   نوع UMD هستند، پس با <script> تزریقی لود می‌شوند نه import().
   ========================================================= */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function boot() {
    var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    /* بعد از هر تویین ورودی، transform اینلاین پاک می‌شود تا
       CSS:hover همان عنصر (لرزش، بالا رفتن) بعداً دوباره کار کند —
       وگرنه استایل اینلاینِ باقی‌مانده روی CSS غالب می‌ماند. */
    function clearAfter(targets) {
      return function () { gsap.set(targets, { clearProps: 'transform' }); };
    }

    /* چرا fromTo و نه صورتِ تک‌آرگومانیِ from؟
       حالت from مقدار «طبیعی» عنصر را هنگام ساخت تویین از DOM می‌خواند. این صفحه پر از
       عکس lazy است، پس ScrollTrigger بارها refresh می‌شود و آن مقدار دوباره خوانده
       می‌شود — و چون immediateRender از قبل opacity را صفر کرده بود، صفر به‌عنوان
       «مقدار طبیعی» ثبت می‌شد و انیمیشن از صفر به صفر می‌رفت. نتیجه: عنصر برای همیشه
       نامرئی می‌ماند (باگ واقعیِ چیپ‌های محله).
       fromTo با مقادیر صریح هیچ‌چیز را از DOM نمی‌خواند، پس refresh نمی‌تواند خرابش کند. */

    /* بارگذاری GSAP عمداً به تعویق افتاده (idle + دانلود از CDN)، پس وقتی
       boot() اجرا می‌شود ممکن است کاربر از قبل بخشی از صفحه را دیده باشد.
       اگر روی چنین عنصری از حالت opacity:0 شروع کنیم، همان لحظه محو می‌شود
       و بعد دوباره ظاهر — یک چشمک بد. پس عناصری که همین الان قابل‌مشاهده‌اند
       را از پویش حذف می‌کنیم و دست‌نخورده می‌گذاریم. */
    function notYetSeen(list) {
      var cutoff = window.innerHeight * 1.05;
      return list.filter(function (el) { return el.getBoundingClientRect().top > cutoff; });
    }

    /* ---------- پارالاکس هیرو ---------- */
    var heroBg = document.querySelector('.hero-bg');
    if (heroBg) {
      gsap.to(heroBg, {
        yPercent: 14, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 }
      });
    }

    /* ---------- تیتر هر بخش: فید+بالا روی ورود به دید ---------- */
    notYetSeen(gsap.utils.toArray('.sec-head, .areas-in > div:first-child')).forEach(function (head) {
      gsap.fromTo(head,
        { opacity: 0, y: 22 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out',
          scrollTrigger: { trigger: head, start: 'top 88%', toggleActions: 'play none none reverse' },
          onComplete: clearAfter(head)
        });
    });

    /* ---------- کاشی‌های دسته: پلکانی با کمی چرخش ---------- */
    var cats = notYetSeen(gsap.utils.toArray('.cat-card'));
    if (cats.length) {
      gsap.fromTo(cats,
        { opacity: 0, y: 34, scale: 0.88, rotate: function (i) { return i % 2 ? 4 : -4; } },
        { opacity: 1, y: 0, scale: 1, rotate: 0,
          duration: 0.55, stagger: 0.08, ease: 'back.out(1.5)',
          scrollTrigger: { trigger: '.cats-grid', start: 'top 85%', toggleActions: 'play none none reverse' },
          onComplete: clearAfter(cats)
        });
    }

    /* ---------- ریل پرفروش‌ها: پلکانی از راست (RTL) ---------- */
    var railCards = notYetSeen(gsap.utils.toArray('#bestRail .card'));
    if (railCards.length) {
      gsap.fromTo(railCards,
        { opacity: 0, x: 46 },
        { opacity: 1, x: 0, duration: 0.5, stagger: 0.07, ease: 'power2.out',
          scrollTrigger: { trigger: '#bestRail', start: 'top 88%', toggleActions: 'play none none reverse' },
          onComplete: clearAfter(railCards)
        });
    }

    /* ---------- چیپ‌های محله: پاپ ورود ---------- */
    var chips = notYetSeen(gsap.utils.toArray('#areaChips .chip'));
    if (chips.length) {
      gsap.fromTo(chips,
        { opacity: 0, scale: 0.7 },
        { opacity: 1, scale: 1, duration: 0.35, stagger: 0.035, ease: 'back.out(2)',
          scrollTrigger: { trigger: '#areaChips', start: 'top 90%', toggleActions: 'play none none reverse' },
          onComplete: clearAfter(chips)
        });
    }

    /* ---------- کارت‌های «چرا ما» ---------- */
    var whys = notYetSeen(gsap.utils.toArray('.why-card'));
    if (whys.length) {
      gsap.fromTo(whys,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out',
          scrollTrigger: { trigger: '.why-grid', start: 'top 85%', toggleActions: 'play none none reverse' },
          onComplete: clearAfter(whys)
        });
    }

    /* ---------- نظرات مشتری‌ها ---------- */
    var says = notYetSeen(gsap.utils.toArray('.say'));
    if (says.length) {
      gsap.fromTo(says,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out',
          scrollTrigger: { trigger: '.says-grid', start: 'top 85%', toggleActions: 'play none none reverse' },
          onComplete: clearAfter(says)
        });
    }

    /* ---------- ستون‌های فوتر ---------- */
    var fcols = notYetSeen(gsap.utils.toArray('.f-grid > *'));
    if (fcols.length) {
      gsap.fromTo(fcols,
        { opacity: 0, y: 24 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out',
          scrollTrigger: { trigger: '.f-grid', start: 'top 92%', toggleActions: 'play none none reverse' },
          onComplete: clearAfter(fcols)
        });
    }

    /* ---------- فقط دسکتاپِ ماوس‌دار: دکمه‌ی مغناطیسی + کج‌شدن کارت‌ها ---------- */
    if (fine) {
      gsap.utils.toArray('.hero-cta .btn, .cta .btn-row .btn').forEach(function (btn) {
        var xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'elastic.out(1,0.4)' });
        var yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'elastic.out(1,0.4)' });
        btn.addEventListener('pointermove', function (e) {
          var r = btn.getBoundingClientRect();
          xTo((e.clientX - r.left - r.width / 2) * 0.3);
          yTo((e.clientY - r.top - r.height / 2) * 0.3);
        });
        btn.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
      });

      /* perspective از CSS والدِ گرید می‌آید (.cats-grid/.why-grid) نه از اینجا —
         گذاشتنش روی خودِ کارت یک transform اینلاینِ دائمی می‌ساخت که
         بعداً روی CSS:hover غالب می‌شد، حتی وقتی تیلت غیرفعال بود. */
      gsap.utils.toArray('.cat-card, .why-card').forEach(function (card) {
        var rxTo = gsap.quickTo(card, 'rotateY', { duration: 0.4, ease: 'power2.out' });
        var ryTo = gsap.quickTo(card, 'rotateX', { duration: 0.4, ease: 'power2.out' });
        var sTo  = gsap.quickTo(card, 'scale', { duration: 0.4, ease: 'power2.out' });
        card.addEventListener('pointermove', function (e) {
          var r = card.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width - 0.5;
          var py = (e.clientY - r.top) / r.height - 0.5;
          rxTo(px * 14); ryTo(-py * 14); sTo(1.03);
        });
        card.addEventListener('pointerleave', function () { rxTo(0); ryTo(0); sTo(1); });
      });
    }

    /* بعد از اضافه/حذف آیتم‌های داینامیک (که خودشان انیمیت نمی‌شوند)، فقط
       ارتفاع صفحه را به ScrollTrigger اطلاع بده تا محاسبات اسکرول درست بماند */
    window.addEventListener('kg:layout-changed', function () { ScrollTrigger.refresh(); });

    /* عکس‌های lazy بعد از ساخته‌شدن تریگرها لود می‌شوند و ارتفاع صفحه را عوض می‌کنند.
       بدون refresh، نقطه‌ی شروع تریگرها به موقعیت واقعی عناصر نمی‌خورد. */
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    var pending = 0;
    Array.prototype.forEach.call(document.images, function (img) {
      if (img.complete) return;
      pending++;
      var done = function () { if (--pending === 0) ScrollTrigger.refresh(); };
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    }
  }

  function init() {
    if (reduced) return;   /* بدون هیچ حرکتی: فقط استایل نهایی که همین الان هم برقرار است */
    var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 1200); };
    idle(function () {
      loadScript('https://unpkg.com/gsap@3.12.5/dist/gsap.min.js')
        .then(function () { return loadScript('https://unpkg.com/gsap@3.12.5/dist/ScrollTrigger.min.js'); })
        .then(boot)
        .catch(function (err) {
          if (window.console) console.warn('[scroll-fx]', err && err.message);
          /* شکست بارگذاری = محتوا همان‌طور که هست دیده می‌شود، هیچ‌چیز نمی‌شکند */
        });
    }, { timeout: 2500 });
  }

  init();
})();
