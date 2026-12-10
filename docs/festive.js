/*! AXIEL Festive · pacificconnect.co.za · 2026-12-10 · bespoke design
 *  A seasonal card from Pacific Connect: deep navy, a giant Georgia italic greeting (Season's greetings / Happy holidays), the red thread drawing across and tying a bow, slow large snowflakes. At New Year the thread writes the year, with red and blue ribbon bursts.
 *  1–23 Dec greetings → 24–26 Dec Happy holidays → 27–31 Dec countdown → midnight → 1–7 Jan Happy New Year → off.
 *  Preview: ?festive=festive|christmas|countdown|midnight|newyear (or off). */
(function () {
  'use strict';
  if (window.__axielFestive) return;
  window.__axielFestive = true;

  var S = document.currentScript;
  function A(k, d) { var v = S && S.getAttribute('data-' + k); return v == null || v === '' ? d : v; }
  var BASE = (S && S.src ? S.src.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') : '/') + 'festive/';

  var HOUR = 36e5, TZ = parseFloat(A('tz', '2'));
  var C = { name: A('name', ''), hours: A('hours', ''), fx: A('effects', 'on') !== 'off', start: +A('start', '1'), end: +A('end', '7') };
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- clock (SAST) + preview ---------- */
  function sast(t) { return new Date(t + TZ * HOUR); }
  function at(y, mo, d, h, mi, s) { return Date.UTC(y, mo, d, h || 0, mi || 0, s || 0) - TZ * HOUR; }
  var offset = 0, preview = null;
  try { preview = new URLSearchParams(location.search).get('festive'); } catch (e) {}
  if (preview === 'off') return;
  if (preview) {
    var n0 = sast(Date.now());
    var by = n0.getUTCMonth() === 0 ? n0.getUTCFullYear() - 1 : n0.getUTCFullYear();
    var fake = {
      festive: at(by, 11, 10, 12), christmas: at(by, 11, 25, 10), countdown: at(by, 11, 29, 15, 30),
      midnight: at(by + 1, 0, 1) - 8000, newyear: at(by + 1, 0, 1, 0, 0, 2), reopen: at(by + 1, 0, 6, 10)
    }[preview];
    if (fake) offset = fake - Date.now(); else preview = null;
  }
  function now() { return Date.now() + offset; }
  function today() { var d = sast(now()); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }

  function phaseAt(t) {
    var d = sast(t), m = d.getUTCMonth() + 1, day = d.getUTCDate(), y = d.getUTCFullYear();
    if (m === 12 && day >= C.start && day <= 23) return { id: 'festive', year: y };
    if (m === 12 && day >= 24 && day <= 26) return { id: 'christmas', year: y };
    if (m === 12 && day >= 27) return { id: 'countdown', year: y + 1 };
    if (m === 1 && day <= C.end) return { id: 'newyear', year: y };
    return null;
  }
  var first = phaseAt(now());
  if (!first) return; // out of season: zero footprint

  function get(st, k) { try { return window[st].getItem(k); } catch (e) { return null; } }
  function put(st, k, v) { try { window[st].setItem(k, v); } catch (e) {} }
  function pad(x) { return (x < 10 ? '0' : '') + x; }
  function mk(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function left(p) {
    var s = Math.floor(Math.max(0, at(p.year, 0, 1) - now()) / 1000);
    return { t: s, d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
  }
  /* holiday hours: "a; b | c" -> [{k,v}] with optional "Label: value" */
  function hoursList() {
    return C.hours ? C.hours.split(/\s*[;|]\s*/).filter(Boolean).map(function (x) {
      var i = x.indexOf(':'); return i > 0 && i < 30 && !/^\d/.test(x) ? { k: x.slice(0, i).trim(), v: x.slice(i + 1).trim() } : { k: '', v: x.trim() };
    }) : [];
  }

  /* ---------- stored-locally assets: fonts + images ship in /festive/ next to festive.js ---------- */
  var fontsP = [];
  function asset(f) { return BASE + f; }
  function font(fam, file, desc) {
    try { var f = new FontFace(fam, 'url(' + asset(file) + ') format("woff2")', desc || {}); document.fonts.add(f); fontsP.push(f.load().catch(function () {})); } catch (e) {}
  }
  function fontsReady() { return Promise.all(fontsP); }

  /* ---------- canvas layers that live inside the stage and pause when it is off-screen ---------- */
  var host, root, D, K, cur = null, vis = true;
  function layer(box, z) {
    var cv = mk('canvas'); cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:' + (z || 1);
    box.appendChild(cv);
    var ctx = cv.getContext('2d'), o = { cv: cv, ctx: ctx, W: 0, H: 0, dpr: 1, on: true };
    function size() {
      var r = box.getBoundingClientRect(); o.dpr = Math.min(2, window.devicePixelRatio || 1);
      o.W = Math.max(1, r.width); o.H = Math.max(1, r.height);
      cv.width = Math.round(o.W * o.dpr); cv.height = Math.round(o.H * o.dpr); ctx.setTransform(o.dpr, 0, 0, o.dpr, 0, 0);
      if (o.onsize) o.onsize();
    }
    size();
    var ro = window.ResizeObserver ? new ResizeObserver(size) : null; if (ro) ro.observe(box); else addEventListener('resize', size);
    o.size = size;
    o.kill = function () { o.on = false; if (ro) ro.disconnect(); else removeEventListener('resize', size); cv.remove(); };
    o.loop = function (fn) {
      var t0 = performance.now(), last = t0;
      function f(t) {
        if (!o.on) return;
        var dt = Math.min(0.05, (t - last) / 1000); last = t;
        if (vis && fn(dt, t - t0) === false) return o.kill();
        requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    };
    return o;
  }

  function headerH(sel) { var h = sel && document.querySelector(sel); return h ? h.getBoundingClientRect().height : 0; }
  function next() {
    var y = host.getBoundingClientRect().bottom + window.pageYOffset - (D.under ? D.under() : 0);
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
  }

  /* the festive scene REPLACES the site's own hero for the season (no double hero, Saeed 12-10) */
  var swapped = null;
  function replaceHero(h, sel) {
    var hero = document.querySelector(sel);
    if (!hero || !hero.parentNode) return false;
    hero.parentNode.insertBefore(h, hero);
    swapped = { el: hero, disp: hero.style.display, id: hero.id };
    hero.style.display = 'none';
    if (hero.id) { hero.removeAttribute('id'); h.id = swapped.id; }
    return true;
  }
  function restoreHero() {
    if (!swapped) return;
    swapped.el.style.display = swapped.disp;
    if (swapped.id) { host.removeAttribute('id'); swapped.el.id = swapped.id; }
    swapped = null;
  }

  function apply(p, fromCountdown) {
    cur = p;
    if (!p) { restoreHero(); host.remove(); return false; }
    host.setAttribute('data-phase', p.id);
    D.show(p);
    if (C.fx && !reduce && p.id === 'newyear' && (fromCountdown || preview || !get('sessionStorage', 'axf-fw' + p.year))) {
      put('sessionStorage', 'axf-fw' + p.year, '1'); D.burst(p);
    }
    return true;
  }

  function start() {
    host = mk('section');
    host.setAttribute('data-axiel-festive', '');
    host.style.cssText = 'display:block;padding:0;margin:0;border:0;min-height:0;max-width:none;width:auto;background:none';
    host.setAttribute('aria-label', A('label', 'Season’s greetings'));
    root = host.attachShadow({ mode: 'open' });
    K = { C: C, A: A, root: root, host: host, mk: mk, esc: esc, pad: pad, left: left, now: now, today: today,
      reduce: reduce, preview: preview, asset: asset, font: font, fontsReady: fontsReady, layer: layer,
      headerH: headerH, next: next, hoursList: hoursList, get: get, put: put, replaceHero: replaceHero };
    D = DESIGN(K);
    var st = mk('style');
    st.textContent = ':host{all:initial;display:block;position:relative;contain:paint;-webkit-text-size-adjust:100%}*{box-sizing:border-box}' + D.css;
    root.appendChild(st);
    D.place(host);
    D.mount(root);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(host);
    apply(first);
    if (location.hash.length > 1) {
      var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (t) setTimeout(function () { t.scrollIntoView(); }, 80);
    }
    var iv = setInterval(function () {
      var p = phaseAt(now()), k = p ? p.id + p.year : '', ck = cur ? cur.id + cur.year : '';
      if (k !== ck) { if (!apply(p, cur && cur.id === 'countdown')) clearInterval(iv); }
      else if (D.tick) D.tick(cur);
    }, 1000);
  }

  /* ===== Pacific Connect: a Christmas card. Navy, Georgia italic, the red thread ties a bow ===== */
  function DESIGN(K) {
    var SERIF = 'Georgia,"Times New Roman",serif', SANS = 'Arial,Helvetica,sans-serif';
    var stage, els = {}, snow, built = '';

    /* one continuous thread: enters left, loops into a bow at centre, leaves right */
    var THREAD = 'M-20 120 C 180 60, 330 190, 520 128 S 640 40, 700 100 C 640 40, 560 20, 585 85 C 605 140, 690 120, 700 100 C 710 120, 795 140, 815 85 C 840 20, 760 40, 700 100 C 760 40, 820 120, 880 128 S 1200 60, 1420 120';
    var TAILS = 'M700 100 C 692 132, 672 160, 656 186 M700 100 C 710 132, 730 158, 748 182';

    var css = [
      '.st{position:relative;min-height:max(620px,100svh);overflow:hidden;color:#fff;font-family:' + SANS + ';',
      ' background:radial-gradient(ellipse 80% 70% at 50% 40%,#103262 0%,#0c2548 45%,#081c3a 100%)}',
      '.st:before{content:"";position:absolute;inset:18px;border:1px solid rgba(255,255,255,.14);pointer-events:none;z-index:3}',
      '.st:after{content:"";position:absolute;inset:26px;border:1px solid rgba(229,27,35,.35);pointer-events:none;z-index:3}',
      '.thr{position:absolute;z-index:2;left:0;right:0;top:110px;width:100%;height:auto;overflow:visible}',
      '.thr path{fill:none;stroke:#e51b23;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}',
      '.thr .a{stroke-dasharray:3000;stroke-dashoffset:3000;animation:draw 3.2s cubic-bezier(.45,.05,.25,1) .3s forwards}',
      '.thr .b{stroke-dasharray:400;stroke-dashoffset:400;animation:draw 1s ease-out 3.3s forwards}',
      '@keyframes draw{to{stroke-dashoffset:0}}',
      '.wrap{position:relative;z-index:4;min-height:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:318px 32px 110px}',
      '.eb{font:700 12px/1 ' + SANS + ';letter-spacing:.34em;text-transform:uppercase;color:#ff676c}',
      '.h{margin:18px 0 0;font:italic 400 clamp(60px,8.4vw,148px)/.98 ' + SERIF + ';letter-spacing:-.02em;color:#fff;text-shadow:0 10px 40px rgba(0,0,0,.35);animation:rise 1.4s cubic-bezier(.2,.7,.2,1) .2s both}',
      '.h em{font-style:normal;color:#ffd2d3}',
      '@keyframes rise{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}',
      '.p{max-width:620px;margin:26px 0 0;font:400 clamp(17px,1.5vw,21px)/1.6 ' + SERIF + ';color:rgba(255,255,255,.86);animation:rise 1.4s .6s both}',
      '.sig{margin-top:26px;font:900 15px/1 ' + SANS + ';letter-spacing:.22em;text-transform:uppercase;color:#fff;animation:rise 1.4s .9s both}',
      '.sig span{color:#e51b23}',
      '.hrs{margin-top:22px;padding:12px 22px;border-top:1px solid rgba(255,255,255,.22);border-bottom:1px solid rgba(255,255,255,.22);font:400 15px/1.7 ' + SERIF + ';color:rgba(255,255,255,.9);animation:rise 1.4s .75s both}.hrs:empty{display:none}',
      '.hrs i{display:block;margin-bottom:4px;font:700 10px/1 ' + SANS + ';font-style:normal;letter-spacing:.28em;text-transform:uppercase;color:#ff676c}',
      '.cd{display:flex;gap:28px;margin-top:30px}.cd[hidden]{display:none}.cd div{text-align:center}',
      '.cd b{display:block;font:italic 400 clamp(40px,4.4vw,68px)/1 ' + SERIF + ';color:#fff;font-variant-numeric:tabular-nums}',
      '.cd i{display:block;margin-top:8px;font:700 10px/1 ' + SANS + ';font-style:normal;letter-spacing:.28em;color:#ff676c}',
      '.yr{display:none;width:min(560px,80vw);height:auto;margin-top:-6px;overflow:visible}',
      '.yr text{font:italic 400 200px ' + SERIF + ';fill:rgba(255,255,255,0);stroke:#e51b23;stroke-width:2.4;stroke-dasharray:1400;stroke-dashoffset:1400;animation:draw 3.4s ease-in-out .4s forwards,fillin 1.6s 3.4s forwards}',
      '@keyframes fillin{to{fill:#e51b23}}',
      '[data-ny] .yr{display:block}',
      '.acts{display:flex;align-items:center;gap:30px;margin-top:34px;animation:rise 1.4s 1.1s both}',
      '.go{display:inline-flex;align-items:center;justify-content:space-between;gap:55px;padding:18px 19px;background:#fff;color:#0c2548;text-decoration:none;font:900 12px/1 ' + SANS + ';text-transform:uppercase;letter-spacing:.08em;transition:background .15s,color .15s}',
      '.go b{font-size:20px;font-weight:400}.go:hover{background:#e51b23;color:#fff}',
      '.rt{color:#fff;text-decoration:none;font:700 12px/1 ' + SANS + ';letter-spacing:.18em;text-transform:uppercase;padding-bottom:6px;border-bottom:1px solid #e51b23}.rt:hover{color:#ff676c}',
      '.go:focus-visible,.rt:focus-visible{outline:2px solid #ff676c;outline-offset:4px}',
      '@media (max-width:760px){.st:before{inset:10px}.st:after{inset:16px}.thr{top:118px;left:-40%;width:180%}',
      ' .eb{letter-spacing:.26em}.st{min-height:0}.wrap{padding:236px 26px 64px}.h{font-size:clamp(52px,15vw,76px)}.p{font-size:17px}.cd{gap:16px}.cd b{font-size:38px}.acts{flex-direction:column;gap:22px;width:100%;max-width:320px}.go{width:100%;gap:20px}}',
      '@media (prefers-reduced-motion:reduce){.thr .a,.thr .b{animation:none;stroke-dashoffset:0}.h,.p,.sig,.acts{animation:none}.yr text{animation:none;stroke-dashoffset:0;fill:#e51b23}}'
    ].join('');

    function place(h) {
      var m = document.querySelector('body > main') || document.querySelector('main');
      if (K.replaceHero(h, 'main .hero')) {} else if (m) m.parentNode.insertBefore(h, m); else document.body.insertBefore(h, document.body.firstChild);
    }

    function mount(r) {
      stage = K.mk('div', 'st');
      stage.innerHTML = '' +
        '<svg class="thr" viewBox="0 0 1400 260" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path class="a" d="' + THREAD + '"/><path class="b" d="' + TAILS + '"/></svg>' +
        '<div class="wrap"><div class="eb"></div><h2 class="h"></h2><svg class="yr" viewBox="0 0 560 190" aria-hidden="true"><text x="280" y="165" text-anchor="middle"></text></svg><p class="p"></p><div class="cd" hidden></div><div class="hrs"></div><div class="sig">Pacific <span>Connect</span></div>' +
        '<div class="acts"><a class="go" href="contact.php?subject=Request%20for%20a%20confidential%20assessment"><span>Begin with an email</span><b aria-hidden="true">&gt;</b></a><a class="rt" href="#services">Explore the routes</a></div></div>';
      r.appendChild(stage);
      ['eb', 'h', 'p', 'cd', 'yr'].forEach(function (k) { els[k] = stage.querySelector('.' + k); });
      snow = K.layer(stage, 1); runSnow();
    }

    function show(p) {
      var key = p.id + p.year; if (key === built) return; built = key;
      var y = String(p.year), ny = p.id === 'newyear';
      var C = {
        festive: ['The festive season', 'Season’s<br>greetings,', 'With thanks for the trust you placed in us this year. Wishing you a calm, unhurried festive season.'],
        christmas: ['The holiday season', 'Happy<br>holidays,', 'With thanks for the trust you placed in us this year. Wishing you and yours a peaceful holiday season.'],
        countdown: ['Counting down to ' + y, 'Make room<br>for <em>' + y + '.</em>', 'A clearer next step is almost here. Thank you for this year.'],
        newyear: ['A new year', 'Happy New Year,', 'Wishing you a clear, considered ' + y + '. We look forward to the year ahead with you.']
      }[p.id];
      els.eb.textContent = C[0]; els.h.innerHTML = C[1]; els.p.textContent = C[2];
      els.cd.hidden = p.id !== 'countdown';
      var hl = K.hoursList(); stage.querySelector('.hrs').innerHTML = hl.length && p.id !== 'newyear' ? '<i>Holiday hours</i>' + hl.map(function (x) { return (x.k ? K.esc(x.k) + ': ' : '') + K.esc(x.v); }).join('<br>') : '';
      if (p.id === 'countdown') els.cd.innerHTML = ['Days', 'Hours', 'Minutes', 'Seconds'].map(function (l) { return '<div><b>00</b><i>' + l.toUpperCase() + '</i></div>'; }).join('');
      if (ny) { stage.setAttribute('data-ny', ''); els.yr.querySelector('text').textContent = y; } else stage.removeAttribute('data-ny');
      tick(p);
    }
    function tick(p) {
      if (p.id !== 'countdown') return;
      var l = K.left(p), v = [l.d, l.h, l.m, l.s], b = els.cd.querySelectorAll('b');
      for (var i = 0; i < 4; i++) b[i].textContent = K.pad(v[i]);
    }

    /* slow, large, soft snow: six-armed flakes */
    function runSnow() {
      var P = [];
      function f(y) { var z = Math.random(); return { x: Math.random() * snow.W, y: y, z: z, r: 3 + z * 9, v: 10 + z * 26, ph: Math.random() * 7, rot: Math.random() * 6, vr: (Math.random() - .5) * .6 }; }
      function seed() { P = []; var n = Math.round(snow.W * snow.H / 26000); for (var i = 0; i < n; i++) P.push(f(Math.random() * snow.H)); }
      seed(); snow.onsize = seed;
      snow.loop(function (dt, t) {
        var c = snow.ctx; c.clearRect(0, 0, snow.W, snow.H); c.lineCap = 'round';
        P.forEach(function (p, i) {
          if (!K.reduce) { p.y += p.v * dt; p.x += Math.sin(t / 2200 + p.ph) * 10 * dt; p.rot += p.vr * dt; if (p.y > snow.H + 14) P[i] = f(-14); }
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.strokeStyle = 'rgba(255,255,255,' + (.2 + p.z * .45) + ')'; c.lineWidth = .8 + p.z;
          for (var k = 0; k < 6; k++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -p.r); c.moveTo(0, -p.r * .55); c.lineTo(-p.r * .25, -p.r * .75); c.moveTo(0, -p.r * .55); c.lineTo(p.r * .25, -p.r * .75); c.stroke(); }
          c.restore();
        });
        if (K.reduce) return false;
      });
    }

    /* New Year: red and blue ribbon bursts */
    function burst() {
      var L = K.layer(stage, 5), P = [], el = 0;
      [[.25, .32], [.75, .3], [.5, .2], [.15, .55], [.85, .55]].forEach(function (q, j) {
        setTimeout(function () {
          for (var i = 0; i < 26; i++) { var a = Math.random() * 6.283, v = 120 + Math.random() * 260; P.push({ x: L.W * q[0], y: L.H * q[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c: i % 3 ? '#e51b23' : (i % 2 ? '#5b8fd8' : '#ffffff'), ph: Math.random() * 7, len: 14 + Math.random() * 18, w: 4 + Math.random() * 4 }); }
        }, j * 380);
      });
      L.loop(function (dt, t) {
        el += dt; var c = L.ctx; c.clearRect(0, 0, L.W, L.H);
        P.forEach(function (p) {
          p.vy += 90 * dt; p.vx *= .97; p.vy *= .97; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt * .32; if (p.l <= 0) return;
          c.save(); c.globalAlpha = Math.min(1, p.l * 1.5); c.translate(p.x, p.y); c.rotate(Math.atan2(p.vy, p.vx));
          c.strokeStyle = p.c; c.lineWidth = p.w * (.5 + .5 * Math.abs(Math.sin(t / 200 + p.ph))); c.lineCap = 'round';
          c.beginPath(); c.moveTo(-p.len, 0); c.bezierCurveTo(-p.len * .5, -6 * Math.sin(t / 150 + p.ph), -p.len * .3, 6, 0, 0); c.stroke(); c.restore();
        });
        P = P.filter(function (p) { return p.l > 0; });
        if (el > 2.5 && !P.length) return false;
      });
    }

    return { css: css, place: place, mount: mount, show: show, tick: tick, burst: burst, under: function () { return 0; } };
  }


  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
