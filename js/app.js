/* =========================================================
   کوره غرب — منطق سایت
   بدون وابستگی خارجی. با file:// هم کار می‌کند (بدون ES module).
   ========================================================= */
(function () {
  'use strict';

  var MENU = window.MENU, CATS = window.CATEGORIES, AREAS = window.AREAS, CFG = window.CONFIG;
  var STORE_KEY = 'kooreh-gharb-cart-v1';

  /* ---------------- ابزارها ---------------- */
  var FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

  function toFa(v) {
    return String(v).replace(/\d/g, function (d) { return FA[+d]; });
  }
  function money(n) {
    return toFa(String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '٬'));
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function img(id, w, h) {
    return 'https://images.unsplash.com/photo-' + id +
      '?w=' + w + '&h=' + h + '&fit=crop&crop=entropy&q=80&auto=format';
  }
  /* src + srcset + sizes — مرورگر کوچک‌ترین نسخه‌ی کافی را دانلود می‌کند */
  function imgSet(id, w, ratio, sizes, widths) {
    var set = widths.map(function (ww) {
      return img(id, ww, Math.round(ww * ratio)) + ' ' + ww + 'w';
    }).join(', ');
    return 'src="' + img(id, w, Math.round(w * ratio)) + '" srcset="' + set + '" sizes="' + sizes + '"';
  }
  function svg(sym, cls) {
    return '<svg class="' + (cls || '') + '" aria-hidden="true"><use href="#' + sym + '"/></svg>';
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function byId(id) { return MENU.filter(function (i) { return i.id === id; })[0]; }
  function catName(id) { var c = CATS.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }

  /* ---------------- نشان‌ها ---------------- */
  function badgeHTML(item) {
    if (!item.badge) return '';
    var cls = 'badge';
    if (item.veg) cls += ' is-veg';
    else if (item.hot) cls += ' is-hot';
    else if (item.badge === 'لاکچری' || item.badge === 'انتخاب سرآشپز') cls += ' is-gold';
    return '<span class="' + cls + '">' + esc(item.badge) + '</span>';
  }

  /* ---------------- کارت غذا ---------------- */
  function cardHTML(item, eager, idx) {
    return '' +
      '<article class="card reveal" data-cat="' + item.cat + '" style="--i:' + (idx % 9) + '">' +
        '<div class="card-media">' +
          badgeHTML(item) +
          '<img ' + imgSet(item.img, 640, 0.75,
                 '(max-width: 640px) 92vw, (max-width: 1080px) 46vw, 31vw', [400, 640, 900]) +
               ' alt="' + esc(item.alt) + '" width="640" height="480" ' +
               'loading="' + (eager ? 'eager' : 'lazy') + '" decoding="async">' +
        '</div>' +
        '<div class="card-body">' +
          '<h3 class="card-title">' + esc(item.name) + '</h3>' +
          '<p class="card-desc">' + esc(item.desc) + '</p>' +
          (item.tags && item.tags.length
            ? '<div class="card-tags">' + item.tags.map(function (t) {
                return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>'
            : '') +
          '<div class="card-foot">' +
            '<span class="price"><b>' + money(item.price) + '</b><span>تومان</span></span>' +
            '<button class="add-btn" data-add="' + item.id + '">' +
              '<svg aria-hidden="true"><use href="#i-plus"/></svg>' +
              'افزودن' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  /* =========================================================
     رندر بخش‌های ثابت
     ========================================================= */
  function renderCats() {
    $('#catsGrid').innerHTML = CATS.map(function (c) {
      var n = MENU.filter(function (m) { return m.cat === c.id; }).length;
      return '' +
        '<a class="cat-card" href="#menu" data-jump="' + c.id + '">' +
          '<img ' + imgSet(c.img, 420, 1.05,
                 '(max-width: 640px) 46vw, (max-width: 900px) 30vw, 19vw', [260, 420, 620]) +
               ' alt="' + esc(c.name) + '" width="420" height="440" ' +
               'loading="eager" fetchpriority="high" decoding="async">' +
          '<span class="cat-body">' +
            svg(c.icon, 'cat-ico') +
            '<span class="cat-name">' + esc(c.name) + '</span>' +
            '<span class="cat-num">' + toFa(n) + ' مدل</span>' +
          '</span>' +
        '</a>';
    }).join('');
  }

  function renderBest() {
    var best = MENU.filter(function (i) { return i.best; });
    $('#bestRail').innerHTML = best.map(function (i, n) { return cardHTML(i, false, n); }).join('');
  }

  function renderTabs() {
    var all = [{ id: 'all', short: 'همه', icon: 'i-spark', n: MENU.length }].concat(
      CATS.map(function (c) {
        return { id: c.id, short: c.short, icon: c.icon,
                 n: MENU.filter(function (m) { return m.cat === c.id; }).length };
      })
    );
    $('#tabs').innerHTML = all.map(function (t) {
      return '<button class="tab' + (t.id === 'all' ? ' is-active' : '') + '" role="tab" ' +
             'aria-selected="' + (t.id === 'all') + '" data-tab="' + t.id + '">' +
             svg(t.icon, 'tab-ico') + esc(t.short) +
             '<span class="tab-n">(' + toFa(t.n) + ')</span></button>';
    }).join('');
  }

  var currentFilter = 'all';

  function renderMenu(filter) {
    currentFilter = filter || 'all';
    var grid = $('#menuGrid'), html = '', eagerLeft = 3;

    if (currentFilter === 'all') {
      CATS.forEach(function (c) {
        var items = MENU.filter(function (m) { return m.cat === c.id; });
        html += '<h3 class="group-title" id="g-' + c.id + '">' +
                  svg(c.icon, 'group-ico') + esc(c.name) +
                  '<b>' + toFa(items.length) + ' مدل</b>' +
                '</h3>';
        html += items.map(function (i, n) {
          var e = eagerLeft-- > 0; return cardHTML(i, e, n);
        }).join('');
      });
    } else {
      html = MENU.filter(function (m) { return m.cat === currentFilter; })
                 .map(function (i, n) { var e = eagerLeft-- > 0; return cardHTML(i, e, n); }).join('');
    }
    grid.innerHTML = html;

    observeReveals();
    window.dispatchEvent(new Event('kg:layout-changed'));

    $$('.tab').forEach(function (b) {
      var on = b.dataset.tab === currentFilter;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
  }

  function renderAreas() {
    $('#areaChips').innerHTML = AREAS.map(function (a) {
      return '<li class="chip">' + esc(a) + '</li>';
    }).join('');
    $('#footAreas').textContent = AREAS.join(' · ');
    $('#areaNote').innerHTML =
      '<b>هزینه ارسال ' + money(CFG.deliveryFee) + ' تومان</b> — و برای سفارش‌های بالای ' +
      money(CFG.freeDeliveryOver) + ' تومان کاملاً رایگان است.';
  }

  /* =========================================================
     سبد خرید
     ========================================================= */
  var cart = load();

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      /* آیتم‌هایی که دیگر در منو نیستند حذف می‌شوند */
      return raw.filter(function (r) { return r && byId(r.id) && r.qty > 0; })
                .map(function (r) { return { id: r.id, qty: Math.min(20, Math.max(1, +r.qty | 0)) }; });
    } catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (e) {}
  }

  function count() { return cart.reduce(function (s, l) { return s + l.qty; }, 0); }
  function subtotal() {
    return cart.reduce(function (s, l) { return s + byId(l.id).price * l.qty; }, 0);
  }
  function shipping() {
    if (!cart.length) return 0;
    return subtotal() >= CFG.freeDeliveryOver ? 0 : CFG.deliveryFee;
  }
  function total() { return subtotal() + shipping(); }

  /* نقطه‌ای از عکس غذا به‌سمت دکمه‌ی سبد پرواز می‌کند — تأیید بصری فوری */
  function flyToCart(fromEl) {
    if (!fromEl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var card = fromEl.closest('.card');
    var media = card && card.querySelector('.card-media');
    var target = $('#cartOpen');
    if (!media || !target) return;

    var a = media.getBoundingClientRect(), b = target.getBoundingClientRect();

    if (window.__cursorCrumbBurst) {
      window.__cursorCrumbBurst(a.left + a.width / 2, a.top + a.height / 2);
    }

    var dot = document.createElement('span');
    dot.className = 'fly-dot';
    dot.style.insetInlineStart = (a.left + a.width / 2 - 10) + 'px';
    dot.style.insetBlockStart = (a.top + a.height / 2 - 10) + 'px';
    dot.style.left = (a.left + a.width / 2 - 10) + 'px';
    dot.style.top = (a.top + a.height / 2 - 10) + 'px';
    document.body.appendChild(dot);

    requestAnimationFrame(function () {
      dot.style.transform = 'translate(' + (b.left + b.width / 2 - (a.left + a.width / 2)) + 'px,' +
                                           (b.top + b.height / 2 - (a.top + a.height / 2)) + 'px) scale(.25)';
      dot.style.opacity = '.2';
    });
    setTimeout(function () { dot.remove(); }, 700);
  }

  function add(id) {
    var line = cart.filter(function (l) { return l.id === id; })[0];
    if (line) { if (line.qty < 20) line.qty++; }
    else cart.push({ id: id, qty: 1 });
    save(); syncCount(true); renderCart();
    toast(byId(id).name + ' به سبد اضافه شد');
  }
  function setQty(id, delta) {
    var line = cart.filter(function (l) { return l.id === id; })[0];
    if (!line) return;
    line.qty += delta;
    if (line.qty < 1) cart = cart.filter(function (l) { return l.id !== id; });
    else if (line.qty > 20) line.qty = 20;
    save(); syncCount(true); renderCart();
  }
  function remove(id) {
    cart = cart.filter(function (l) { return l.id !== id; });
    save(); syncCount(true); renderCart();
  }

  function syncCount(bump) {
    var n = count(), el = $('#cartCount');
    el.textContent = toFa(n);
    el.classList.toggle('is-on', n > 0);
    $('#drawerN').textContent = n ? '(' + toFa(n) + ' قلم)' : '';
    if (bump && n > 0) {
      el.classList.remove('is-bump');
      void el.offsetWidth;
      el.classList.add('is-bump');
    }
  }

  function renderCart() {
    var body = $('#cartBody'), foot = $('#cartFoot');

    if (!cart.length) {
      body.innerHTML =
        '<div class="empty">' +
          svg('i-basket', 'empty-ico') +
          '<h4>سبدت هنوز خالی است</h4>' +
          '<p>یک پیتزای داغ اینجا خیلی بهتر به نظر می‌رسد. برویم سراغ منو؟</p>' +
          '<button class="btn btn-primary" style="margin-block-start:20px" data-close-go>دیدن منو</button>' +
        '</div>';
      foot.hidden = true;
      return;
    }

    body.innerHTML = cart.map(function (l) {
      var it = byId(l.id);
      return '' +
        '<div class="ci">' +
          '<img class="ci-img" ' + imgSet(it.img, 160, 1, '74px', [160, 320]) +
               ' alt="" width="160" height="160" loading="lazy" decoding="async">' +
          '<div class="ci-main">' +
            '<div class="ci-name">' + esc(it.name) + '</div>' +
            '<div class="ci-unit">' + money(it.price) + ' تومان × ' + toFa(l.qty) + '</div>' +
            '<div class="ci-sum">' + money(it.price * l.qty) + ' تومان</div>' +
          '</div>' +
          '<div class="ci-side">' +
            '<button class="ci-del" data-del="' + it.id + '" aria-label="حذف ' + esc(it.name) + '">' +
              '<svg aria-hidden="true"><use href="#i-trash"/></svg></button>' +
            '<span class="qty">' +
              '<button data-inc="' + it.id + '" aria-label="افزودن یکی">+</button>' +
              '<span>' + toFa(l.qty) + '</span>' +
              '<button data-dec="' + it.id + '" aria-label="کم کردن یکی">−</button>' +
            '</span>' +
          '</div>' +
        '</div>';
    }).join('');

    var sub = subtotal(), ship = shipping(), remain = CFG.freeDeliveryOver - sub;
    var belowMin = sub < CFG.minOrder;

    foot.hidden = false;
    foot.innerHTML =
      (belowMin
        ? '<div class="min-hint">حداقل مبلغ سفارش ' + money(CFG.minOrder) + ' تومان است — ' +
          money(CFG.minOrder - sub) + ' تومان دیگر مانده.</div>'
        : (remain > 0
            ? '<div class="free-hint">' + svg('i-spark') + 'فقط ' + money(remain) + ' تومان تا ارسال رایگان!</div>'
            : '')) +
      '<div class="sum-row"><span>جمع سفارش</span><span>' + money(sub) + ' تومان</span></div>' +
      '<div class="sum-row' + (ship === 0 ? ' is-free' : '') + '"><span>هزینه ارسال</span><span>' +
        (ship === 0 ? 'رایگان' : money(ship) + ' تومان') + '</span></div>' +
      '<div class="sum-total"><span>مبلغ قابل پرداخت</span><b>' + money(sub + ship) + ' تومان</b></div>' +
      '<button class="btn btn-primary btn-block" id="checkoutBtn"' + (belowMin ? ' disabled' : '') + '>' +
        'ثبت سفارش' +
      '</button>';
  }

  /* =========================================================
     پنل‌ها (سبد / منوی موبایل / مودال)
     ========================================================= */
  var lastFocus = null;

  function lockBody(on) { document.body.classList.toggle('is-locked', on); }

  function openDrawer() {
    lastFocus = document.activeElement;
    $('#drawer').classList.add('is-open');
    $('#drawer').setAttribute('aria-hidden', 'false');
    $('#overlay').classList.add('is-open');
    lockBody(true);
    $('#cartClose').focus();
  }
  function closeDrawer() {
    $('#drawer').classList.remove('is-open');
    $('#drawer').setAttribute('aria-hidden', 'true');
    if (!$('#modal').classList.contains('is-open') && !$('#mnav').classList.contains('is-open')) {
      $('#overlay').classList.remove('is-open'); lockBody(false);
    }
    if (lastFocus) lastFocus.focus();
  }
  function openMnav() {
    $('#mnav').classList.add('is-open');
    $('#mnav').setAttribute('aria-hidden', 'false');
    $('#overlay').classList.add('is-open'); lockBody(true);
    $('#mnavClose').focus();
  }
  function closeMnav() {
    $('#mnav').classList.remove('is-open');
    $('#mnav').setAttribute('aria-hidden', 'true');
    if (!$('#drawer').classList.contains('is-open') && !$('#modal').classList.contains('is-open')) {
      $('#overlay').classList.remove('is-open'); lockBody(false);
    }
  }
  function closeModal() {
    $('#modal').classList.remove('is-open');
    $('#modal').setAttribute('aria-hidden', 'true');
    if (!$('#drawer').classList.contains('is-open')) {
      $('#overlay').classList.remove('is-open'); lockBody(false);
    }
  }
  function closeAll() { closeModal(); closeDrawer(); closeMnav(); }

  /* =========================================================
     ثبت سفارش
     ========================================================= */
  function openCheckout() {
    if (!cart.length || subtotal() < CFG.minOrder) return;
    closeDrawer();
    $('#modalTitle').textContent = 'نهایی‌سازی سفارش';
    $('#modalBody').innerHTML = checkoutFormHTML();
    $('#modal').classList.add('is-open');
    $('#modal').setAttribute('aria-hidden', 'false');
    $('#overlay').classList.add('is-open');
    lockBody(true);
    setTimeout(function () { var f = $('#fName'); if (f) f.focus(); }, 120);
  }

  function checkoutFormHTML() {
    var sub = subtotal(), ship = shipping();
    return '' +
      '<div class="order-sum">' +
        '<div class="sum-row"><span>' + toFa(count()) + ' قلم غذا</span><span>' + money(sub) + ' تومان</span></div>' +
        '<div class="sum-row' + (ship === 0 ? ' is-free' : '') + '"><span>ارسال</span><span>' +
          (ship === 0 ? 'رایگان' : money(ship) + ' تومان') + '</span></div>' +
        '<div class="sum-total"><span>قابل پرداخت</span><b>' + money(sub + ship) + ' تومان</b></div>' +
      '</div>' +

      '<form id="orderForm" novalidate>' +
        '<div class="f2">' +
          '<div class="field" id="wName">' +
            '<label for="fName">نام و نام خانوادگی <i>*</i></label>' +
            '<input id="fName" name="name" type="text" autocomplete="name" placeholder="مثلاً نیما حقیقت‌جو">' +
            '<span class="err">نامت را وارد کن تا پیک صدایت کند.</span>' +
          '</div>' +
          '<div class="field" id="wPhone">' +
            '<label for="fPhone">شماره موبایل <i>*</i></label>' +
            '<input id="fPhone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="09121234567">' +
            '<span class="err">شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.</span>' +
          '</div>' +
        '</div>' +

        '<div class="field" id="wArea">' +
          '<label for="fArea">محله <i>*</i></label>' +
          '<select id="fArea" name="area">' +
            '<option value="">محله‌ات را انتخاب کن…</option>' +
            AREAS.map(function (a) { return '<option>' + esc(a) + '</option>'; }).join('') +
          '</select>' +
          '<span class="err">فعلاً فقط همین محله‌های غرب تهران را پوشش می‌دهیم.</span>' +
        '</div>' +

        '<div class="field" id="wAddr">' +
          '<label for="fAddr">آدرس دقیق <i>*</i></label>' +
          '<textarea id="fAddr" name="addr" placeholder="خیابان، کوچه، پلاک، واحد و یک نشانه‌ی کمکی"></textarea>' +
          '<span class="err">آدرس را کامل بنویس (حداقل ۱۰ حرف) تا پیک گم نشود.</span>' +
        '</div>' +

        '<div class="field">' +
          '<label for="fNote">توضیحات سفارش</label>' +
          '<textarea id="fNote" name="note" placeholder="مثلاً: بدون پیاز، سس تند اضافه، زنگ خراب است"></textarea>' +
        '</div>' +

        '<button type="submit" class="btn btn-primary btn-block">' +
          'تأیید نهایی و ثبت سفارش' +
        '</button>' +
        '<p style="margin-block-start:12px;font-size:.82rem;color:var(--text-mute);text-align:center">' +
          'پرداخت به‌صورت نقدی یا کارت‌خوان، هنگام تحویل.' +
        '</p>' +
      '</form>';
  }

  function validate(form) {
    var ok = true;
    function mark(wrap, good) {
      $(wrap).classList.toggle('has-err', !good);
      if (!good) ok = false;
    }
    mark('#wName', form.name.value.trim().length >= 3);
    mark('#wPhone', /^09\d{9}$/.test(form.phone.value.trim().replace(/[۰-۹]/g, function (d) {
      return FA.indexOf(d);
    })));
    mark('#wArea', !!form.area.value);
    mark('#wAddr', form.addr.value.trim().length >= 10);
    return ok;
  }

  function submitOrder(e) {
    e.preventDefault();
    var form = e.target;
    if (!validate(form)) {
      var bad = $('.has-err input, .has-err select, .has-err textarea');
      if (bad) bad.focus();
      return;
    }

    var code = 'KG-' + String(Date.now()).slice(-6);
    var paid = total();
    var area = form.area.value;
    var name = form.name.value.trim();

    /* سفارش فقط در مرورگر ثبت می‌شود — بدون بک‌اند */
    try {
      var log = JSON.parse(localStorage.getItem('kooreh-orders') || '[]');
      log.push({ code: code, at: new Date().toISOString(), total: paid, area: area,
                 items: cart.map(function (l) { return { name: byId(l.id).name, qty: l.qty }; }) });
      localStorage.setItem('kooreh-orders', JSON.stringify(log.slice(-20)));
    } catch (err) {}

    cart = []; save(); syncCount(false); renderCart();

    $('#modalTitle').textContent = 'سفارش ثبت شد';
    $('#modalBody').innerHTML =
      '<div class="done">' +
        '<div class="done-ico"><svg aria-hidden="true"><use href="#i-check"/></svg></div>' +
        '<h3>' + esc(name.split(' ')[0]) + ' جان، سفارشت رفت روی کوره!</h3>' +
        '<p>همکاران ما تا لحظاتی دیگر برای تأیید با تو تماس می‌گیرند.</p>' +
        '<span class="code">' + code + '</span>' +
        '<p class="eta">تحویل به ' + esc(area) + ' — حدود ' + toFa(CFG.deliveryMinutes) + ' دقیقه دیگر</p>' +
        '<p style="margin-block-start:8px">مبلغ قابل پرداخت هنگام تحویل: <b>' + money(paid) + ' تومان</b></p>' +
        '<button class="btn btn-line" style="margin-block-start:24px" data-close-modal>باشه، ممنون</button>' +
      '</div>';
  }

  /* =========================================================
     توست
     ========================================================= */
  var toastTimer;
  function toast(msg) {
    $('#toastMsg').textContent = msg;
    var t = $('#toast');
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2400);
  }

  /* =========================================================
     رویدادها
     ========================================================= */
  function jumpTo(cat) {
    renderMenu(cat);
    var target = $('#menu');
    if (target) {
      var y = target.getBoundingClientRect().top + window.pageYOffset - 20;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;

    var addBtn = t.closest('[data-add]');
    if (addBtn) {
      flyToCart(addBtn);
      // پس‌زمینه به خود سفارش واکنش می‌دهد، نه فقط به اسکرول.
      // (زیر prefers-reduced-motion این تابع اصلاً تعریف نمی‌شود.)
      if (window.__pizzaPulse) window.__pizzaPulse();
      add(addBtn.dataset.add);
      addBtn.classList.add('is-added');
      addBtn.innerHTML = '<svg aria-hidden="true"><use href="#i-check"/></svg>اضافه شد';
      setTimeout(function () {
        addBtn.classList.remove('is-added');
        addBtn.innerHTML = '<svg aria-hidden="true"><use href="#i-plus"/></svg>افزودن';
      }, 1200);
      return;
    }

    var inc = t.closest('[data-inc]'); if (inc) return setQty(inc.dataset.inc, 1);
    var dec = t.closest('[data-dec]'); if (dec) return setQty(dec.dataset.dec, -1);
    var del = t.closest('[data-del]'); if (del) return remove(del.dataset.del);

    var tab = t.closest('[data-tab]'); if (tab) return renderMenu(tab.dataset.tab);

    var jump = t.closest('[data-jump]');
    if (jump) { e.preventDefault(); closeMnav(); return jumpTo(jump.dataset.jump); }

    if (t.closest('#cartOpen')) return openDrawer();
    if (t.closest('#cartClose')) return closeDrawer();
    if (t.closest('#mnavOpen')) return openMnav();
    if (t.closest('#mnavClose')) return closeMnav();
    if (t.closest('#modalClose') || t.closest('[data-close-modal]')) return closeModal();
    if (t.closest('#overlay')) return closeAll();
    if (t.closest('#checkoutBtn')) return openCheckout();
    if (t.closest('[data-close-go]')) { closeDrawer(); return jumpTo('all'); }
    if (t.closest('#footCart')) { e.preventDefault(); return openDrawer(); }

    if (t.closest('#railPrev')) return $('#bestRail').scrollBy({ left: 300, behavior: 'smooth' });
    if (t.closest('#railNext')) return $('#bestRail').scrollBy({ left: -300, behavior: 'smooth' });

    /* بستن منوی موبایل بعد از کلیک روی لینک داخلی */
    if (t.closest('#mnav a[href^="#"]')) closeMnav();
  });

  document.addEventListener('submit', function (e) {
    if (e.target.id === 'orderForm') submitOrder(e);
  });

  document.addEventListener('input', function (e) {
    var f = e.target.closest('.field');
    if (f && f.classList.contains('has-err')) f.classList.remove('has-err');
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAll();
  });

  /* هدر چسبان */
  var header = $('#header');
  var tabsBar = $('.tabs-bar');
  function onScroll() {
    header.classList.toggle('is-stuck', window.scrollY > 40);
    if (tabsBar) {
      var top = tabsBar.getBoundingClientRect().top;
      tabsBar.classList.toggle('is-stuck', top <= header.offsetHeight + 1);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* انیمیشن ورود */
  function observeReveals() {
    var els = $$('.reveal:not(.is-in)');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    /* آستانه صفر: به‌محض اینکه لبه‌ی عنصر وارد کادر شد فعال شود.
       پله‌ای‌شدن با متغیر --i در CSS انجام می‌شود، نه با setTimeout. */
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* =========================================================
     شیدر هیرو — بهبود تدریجی (progressive enhancement)
     ---------------------------------------------------------
     Three.js حدود ۳۶۰KB فشرده است. برای یک سایت سفارش غذا این
     هزینه‌ی کمی نیست، پس فقط وقتی بارگذاری می‌شود که واقعاً بیارزد:
     دسکتاپ، اتصال غیر اقتصادی، دستگاه توانمند، و بدون reduced-motion.
     در هر حالت دیگر عکس ثابت هیرو سر جایش می‌ماند و چیزی از دست نمی‌رود.
     ========================================================= */
  function bootHeroShader() {
    var canvas = $('#heroFx');
    if (!canvas) return;

    var reasons = [];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) reasons.push('reduced-motion');
    if (window.innerWidth < 700) reasons.push('small-viewport');
    if (navigator.connection && navigator.connection.saveData) reasons.push('save-data');
    if (navigator.deviceMemory && navigator.deviceMemory < 4) reasons.push('low-memory');

    var hasGPU = !!navigator.gpu;
    if (!hasGPU) {
      try {
        var c = document.createElement('canvas');
        if (!c.getContext('webgl2')) reasons.push('no-webgl2');
      } catch (e) { reasons.push('no-webgl2'); }
    }

    if (reasons.length) {
      document.documentElement.dataset.heroFx = 'skipped:' + reasons.join(',');
      return;
    }

    var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 1200); };
    idle(function () {
      import('./hero-shader.js')
        .then(function (m) {
          return m.initHeroShader(canvas, {
            onReady: function () { canvas.classList.add('is-live'); }
          });
        })
        .then(function (fx) {
          document.documentElement.dataset.heroFx = 'live:' + fx.backend;
        })
        .catch(function (err) {
          /* هر خطایی: عکس ثابت هیرو دست‌نخورده باقی می‌ماند */
          document.documentElement.dataset.heroFx = 'failed';
          if (window.console) console.warn('[hero-shader]', err && err.message);
        });
    }, { timeout: 2500 });
  }

  /* =========================================================
     شروع
     ========================================================= */
  renderCats();
  renderBest();
  renderTabs();
  renderMenu('all');
  renderAreas();
  renderCart();
  syncCount(false);
  onScroll();
  observeReveals();
  bootHeroShader();
})();
