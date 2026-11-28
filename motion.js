/* harhash.site motion — scroll, reveal, parallax, sketch drawing, page curtain */
(function () {
  var d = document, H = d.documentElement;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  H.classList.add('hh-js');

  var css = [
    /* kill the old CSS scroll animations, JS takes over */
    '.hh-js section>*,.hh-js section>img,.hh-js section>video{animation:none!important}',
    'html.hh-js{scroll-behavior:auto!important}',
    'html.lenis,html.lenis body{height:auto}.lenis.lenis-smooth{scroll-behavior:auto!important}.lenis.lenis-stopped{overflow:hidden}',
    /* page curtain */
    'html.hh-js::before,html.hh-js::after{content:"h.";position:fixed;inset:0;z-index:9999;background:#111;color:#E4318F;font:72px/1 "Covered By Your Grace",cursive;display:flex;align-items:center;justify-content:center;pointer-events:none}',
    'html.hh-js::before{animation:hh-up .85s cubic-bezier(.77,0,.18,1) .12s both}',
    'html.hh-js::after{transform:translateY(100%)}',
    'html.hh-leave::after{animation:hh-in-up .5s cubic-bezier(.77,0,.18,1) both}',
    '@keyframes hh-up{to{transform:translateY(-100%)}}',
    '@keyframes hh-in-up{from{transform:translateY(100%)}to{transform:translateY(0)}}',
    /* progress line */
    '#hh-bar{position:fixed;left:0;top:0;height:3px;width:100%;background:#E4318F;transform-origin:0 50%;transform:scaleX(0);z-index:9998;pointer-events:none}',
    /* generic reveal */
    '.hh-r{opacity:0;translate:0 70px;filter:blur(6px);transition:opacity 1s cubic-bezier(.2,.7,.2,1),translate 1.1s cubic-bezier(.2,.7,.2,1),filter 1s ease}',
    '.hh-r.hh-on{opacity:1;translate:0 0;filter:blur(0)}',
    /* image reveal: a wipe, not a fade */
    '.hh-i{clip-path:inset(0 0 100% 0);transition:clip-path 1.25s cubic-bezier(.77,0,.18,1)}',
    '.hh-i.hh-on{clip-path:inset(0 0 0 0)}',
    /* big type: words rise out of a mask */
    '.hh-w{display:inline-block;overflow:hidden;vertical-align:top;padding:.08em .02em .14em;margin:-.08em -.02em -.14em}',
    '.hh-w>span{display:inline-block;translate:0 110%;rotate:4deg;transform-origin:0 100%;transition:translate 1s cubic-bezier(.2,.8,.15,1),rotate 1s cubic-bezier(.2,.8,.15,1)}',
    '.hh-on .hh-w>span{translate:0 0;rotate:0deg}',
    /* handwriting writes itself on */
    '.hh-h{clip-path:inset(-20% 100% -20% 0);transition:clip-path 1.1s cubic-bezier(.6,0,.3,1)}',
    '.hh-h.hh-on{clip-path:inset(-20% -5% -20% 0)}',
    /* sketches draw themselves */
    '.hh-s text{opacity:0;transition:opacity .8s ease}',
    '.hh-s.hh-on text{opacity:1}',
    /* cursor */
    '#hh-cur{position:fixed;left:0;top:0;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#E4318F;border:1.5px solid #E4318F;pointer-events:none;z-index:9997;transition:width .3s cubic-bezier(.2,.7,.2,1),height .3s cubic-bezier(.2,.7,.2,1),margin .3s cubic-bezier(.2,.7,.2,1),background .3s,opacity .25s;opacity:0}',
    '#hh-cur.big{width:56px;height:56px;margin:-28px 0 0 -28px;background:rgba(228,49,143,.12)}'
  ].join('\n');
  var st = d.createElement('style'); st.textContent = css; d.head.appendChild(st);

  function ready(fn) { d.readyState === 'loading' ? d.addEventListener('DOMContentLoaded', fn) : fn(); }

  ready(function () {
    var B = d.body, vh = innerHeight;
    var root = d.querySelector('body > div') || B;
    var hand = function (el) { return /Covered/.test(getComputedStyle(el).fontFamily); };

    /* ---------- progress line ---------- */
    var bar = d.createElement('div'); bar.id = 'hh-bar'; B.appendChild(bar);

    /* ---------- what to animate ---------- */
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target, list = t._via || [t];
        if (!t._via || t._hh) t.classList.add('hh-on');
        list.forEach(function (x) { x.classList.add('hh-on'); if (x._draw) x._draw(); });
        if (t._draw) t._draw();
        io.unobserve(t);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    function watch(el, cls, delay) {
      if (el._hh) return; el._hh = 1;
      if (cls) el.classList.add(cls);
      if (delay) el.style.transitionDelay = delay + 'ms';
      if (cls === 'hh-i' || cls === 'hh-h') {
        // clip-path hides the element from IntersectionObserver, so watch its parent instead
        var pr = el.parentElement; pr._via = pr._via || []; pr._via.push(el); io.observe(pr);
      } else io.observe(el);
    }

    // 1) big type split into words
    var big = [];
    root.querySelectorAll('h1,p,span,a>span>span').forEach(function (el) {
      if (el.closest('svg,[data-hh-skip],[class*="glitch"],[class*="tick"],[class*="marq"],[style*="animation"]') || hand(el) || el.querySelector('img,svg,div,p,ol,ul')) return;
      var fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 40 || !el.textContent.trim()) return;
      if (big.some(function (b) { return b.contains(el); })) return;
      big.push(el);
    });
    big.forEach(function (el) {
      var walker = d.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n, i = 0;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(function (t) {
        var frag = d.createDocumentFragment();
        t.textContent.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(d.createTextNode(w)); return; }
          var o = d.createElement('span'), inn = d.createElement('span');
          o.className = 'hh-w'; inn.textContent = w; inn.style.transitionDelay = Math.min(i++ * 45, 900) + 'ms';
          o.appendChild(inn); frag.appendChild(o);
        });
        t.parentNode.replaceChild(frag, t);
      });
      el._hh = 1; io.observe(el);
    });

    // 2) handwriting notes
    root.querySelectorAll('p,span,a').forEach(function (el) {
      if (el._hh || el.closest('svg') || !hand(el) || !el.textContent.trim()) return;
      if (el.parentElement && el.parentElement.closest('[class~="hh-h"]')) return;
      if (el.getBoundingClientRect().width > 0 && el.textContent.length < 120) watch(el, 'hh-h', 250);
    });

    // 3) sketches draw themselves
    root.querySelectorAll('svg[data-sk], svg[role="img"]').forEach(function (s) {
      if (s.viewBox.baseVal.width < 300) return;
      var paths = [].slice.call(s.querySelectorAll('path')).filter(function (p) { return !p.getAttribute('stroke-dasharray') && p.getAttribute('stroke') !== 'none'; });
      paths.forEach(function (p) {
        var L = 0; try { L = p.getTotalLength(); } catch (e) {}
        if (!L) return;
        p.style.strokeDasharray = L + ' ' + L; p.style.strokeDashoffset = L; p._L = L;
      });
      s.querySelectorAll('path[stroke="none"]').forEach(function (p) { p.style.opacity = 0; p.style.transition = 'opacity 1s ease 1.2s'; });
      s.classList.add('hh-s');
      s._draw = function () {
        var k = 0;
        paths.forEach(function (p) {
          if (!p._L) return;
          var dur = Math.min(1400, 300 + p._L * 1.2);
          p.style.transition = 'stroke-dashoffset ' + dur + 'ms cubic-bezier(.6,0,.25,1) ' + Math.min(k++ * 7, 1800) + 'ms';
          p.style.strokeDashoffset = 0;
        });
        s.querySelectorAll('path[stroke="none"]').forEach(function (p) { p.style.opacity = ''; });
        s.querySelectorAll('text').forEach(function (t, i) { t.style.transitionDelay = (500 + i * 60) + 'ms'; });
      };
      s._hh = 1; io.observe(s);
    });

    // 4) images wipe in
    var imgs = [].slice.call(root.querySelectorAll('img')).filter(function (im) { return !im.closest('header') && im.getBoundingClientRect().width > 120; });
    imgs.forEach(function (im, i) { watch(im, 'hh-i', (i % 3) * 90); });

    // 5) everything else in a section rises, staggered
    root.querySelectorAll('section, body > div > a, footer').forEach(function (sec) {
      var kids = sec.tagName === 'SECTION' ? sec.children : [sec];
      [].forEach.call(kids, function (c, i) {
        if (c._hh || c.tagName === 'IMG' || c.tagName === 'VIDEO') return;
        watch(c, 'hh-r', Math.min(i, 5) * 90);
      });
    });
    // grid/list children get their own stagger
    root.querySelectorAll('ol>li, ul>li, dl>div, section [style*="grid-template-columns"]>div, section [style*="grid-template-columns"]>figure').forEach(function (el, i) {
      if (el._hh) return;
      var idx = [].indexOf.call(el.parentNode.children, el);
      watch(el, 'hh-r', 120 + Math.min(idx, 8) * 70);
    });

    /* ---------- parallax on scroll ---------- */
    var hero = d.querySelector('section');
    var heroImgs = hero ? [].slice.call(hero.querySelectorAll('img')) : [];
    if (heroImgs.length) hero.style.overflow = 'hidden';
    var para = imgs.filter(function (im) { return heroImgs.indexOf(im) < 0 && !im.closest('a[aria-label]') && !im.closest('.strip'); });
    para.forEach(function (im, i) { im._f = [0.05, 0.09, 0.065][i % 3]; });

    var lastY = -1, lastSweep = 0;
    function sweep(now) {
      // safety net: anything already on screen (or at the very bottom) that the observer missed
      if (now - lastSweep < 400) return; lastSweep = now;
      var atEnd = scrollY >= H.scrollHeight - innerHeight - 4;
      d.querySelectorAll('.hh-r:not(.hh-on),.hh-i:not(.hh-on),.hh-h:not(.hh-on),.hh-s:not(.hh-on)').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (atEnd || (r.top < innerHeight * 0.95 && r.bottom > 0)) { el.classList.add('hh-on'); if (el._draw) el._draw(); }
      });
      big.forEach(function (el) { if (!el.classList.contains('hh-on') && (atEnd || el.getBoundingClientRect().top < innerHeight * 0.95)) el.classList.add('hh-on'); });
    }
    function frame(now) {
      sweep(now || 0);
      var y = scrollY;
      if (y !== lastY) {
        lastY = y;
        var max = H.scrollHeight - vh;
        bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
        heroImgs.forEach(function (im) { if (y < vh * 1.2) im.style.translate = '0 ' + (y * 0.22).toFixed(1) + 'px'; });
        for (var i = 0; i < para.length; i++) {
          var im = para[i], r = im.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) continue;
          var c = (r.top + r.height / 2 - vh / 2);
          im.style.translate = '0 ' + (-c * im._f).toFixed(1) + 'px';
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    addEventListener('resize', function () { vh = innerHeight; lastY = -1; });

    /* ---------- smooth, weighted scrolling (desktop wheel only) ---------- */
    d.querySelectorAll('[style*="overflow-x:auto"],.strip').forEach(function (el) { el.setAttribute('data-lenis-prevent', ''); });
    var sc = d.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js';
    sc.onload = function () {
      try {
        var lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
        (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
        d.querySelectorAll('a[href^="#"]').forEach(function (a) {
          a.addEventListener('click', function (e) {
            var t = d.querySelector(a.getAttribute('href'));
            if (t) { e.preventDefault(); lenis.scrollTo(t, { duration: 1.4 }); }
          });
        });
      } catch (e) {}
    };
    d.head.appendChild(sc);

    /* ---------- page curtain on internal links ---------- */
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      var href = a.getAttribute('href');
      if (a.target || a.hasAttribute('download') || /^(#|mailto:|tel:|https?:)/.test(href) || /\.pdf$/i.test(href)) return;
      e.preventDefault();
      H.classList.add('hh-leave');
      setTimeout(function () { location.href = a.href; }, 480);
    });
    addEventListener('pageshow', function (e) { if (e.persisted) H.classList.remove('hh-leave'); });

    /* ---------- cursor (mouse only) ---------- */
    if (matchMedia('(pointer:fine)').matches) {
      var cur = d.createElement('div'); cur.id = 'hh-cur'; B.appendChild(cur);
      addEventListener('mousemove', function (e) {
        cur.style.opacity = 1; cur.style.translate = e.clientX + 'px ' + e.clientY + 'px';
        cur.classList.toggle('big', !!(e.target.closest && e.target.closest('a,button')));
      }, { passive: true });
      d.addEventListener('mouseleave', function () { cur.style.opacity = 0; });
    }
  });
})();
