/* POV Labs — site script
   Theme toggle, plotter figures (SVG), hero trajectory animation, forms. */
(function () {
  'use strict';

  /* ---------------- config ----------------
     Both forms are sent straight to the team's inbox through FormSubmit (formsubmit.co), a
     form-to-email service: the address at the end of FORM_ENDPOINT is where submissions land.
     Clear FORM_ENDPOINT to fall back to opening a pre-filled email to CONTACT_EMAIL instead.
     CONTACT_EMAIL is the public address shown on the page and in error messages. */
  var CONFIG = {
    CONTACT_EMAIL: 'hi@pov-labs.com',
    FORM_ENDPOINT: 'https://formsubmit.co/ajax/hi@novocollective.org'
  };

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------------- theme ---------------- */
  var root = document.documentElement;
  function currentTheme() {
    return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }
  function paintToggle() {
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      var next = currentTheme() === 'dark' ? 'Light' : 'Dark';
      var label = btn.querySelector('[data-label]');
      if (label) label.textContent = next + ' mode';
      btn.setAttribute('aria-label', 'Switch to ' + next.toLowerCase() + ' mode');
    });
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-theme-toggle]');
    if (!btn) return;
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('pov-theme', next); } catch (err) {}
    paintToggle();
  });
  paintToggle();

  /* ---------------- hand keypoints (21, MediaPipe order) ----------------
     Drawn with the wrist at (0,0), fingers pointing up. Synthetic, not captured. */
  var HAND = [
    [0, 0],
    [-35, -25], [-65, -50], [-88, -78], [-105, -102],
    [-30, -100], [-40, -145], [-46, -175], [-50, -200],
    [0, -108], [-2, -160], [-3, -194], [-4, -222],
    [28, -100], [34, -148], [38, -178], [41, -202],
    [52, -84], [66, -120], [74, -144], [80, -164]
  ];
  var BONES = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]
  ];

  function handMarkup(opts) {
    opts = opts || {};
    var s = opts.scale || 1;
    var r = opts.r || 2.6;
    var out = '';
    // palm outline, very soft
    out += '<path class="d-soft" d="M' + p(0) + ' L' + p(1) + ' L' + p(5) + ' L' + p(9) + ' L' + p(13) + ' L' + p(17) + ' Z" />';
    BONES.forEach(function (b) {
      out += '<line class="d-bone" x1="' + HAND[b[0]][0] * s + '" y1="' + HAND[b[0]][1] * s + '" x2="' + HAND[b[1]][0] * s + '" y2="' + HAND[b[1]][1] * s + '" />';
    });
    HAND.forEach(function (k, i) {
      var tip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
      out += '<circle class="' + (i === 0 || tip ? 'd-kp-fill' : 'd-kp') + '" cx="' + k[0] * s + '" cy="' + k[1] * s + '" r="' + (i === 0 ? r * 1.4 : r) + '" />';
    });
    return out;
    function p(i) { return (HAND[i][0] * s) + ',' + (HAND[i][1] * s); }
  }

  function regMarks(w, h, inset) {
    var o = '';
    [[inset, inset], [w - inset, inset], [inset, h - inset], [w - inset, h - inset]].forEach(function (c) {
      o += '<g class="d-soft" style="opacity:.9"><circle cx="' + c[0] + '" cy="' + c[1] + '" r="4.5" /><line x1="' + (c[0] - 9) + '" y1="' + c[1] + '" x2="' + (c[0] + 9) + '" y2="' + c[1] + '" /><line x1="' + c[0] + '" y1="' + (c[1] - 9) + '" x2="' + c[0] + '" y2="' + (c[1] + 9) + '" /></g>';
    });
    return o;
  }

  function gridLines(w, h, step) {
    var o = '<g class="d-grid">';
    for (var x = step; x < w; x += step) o += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + h + '" />';
    for (var y = step; y < h; y += step) o += '<line x1="0" y1="' + y + '" x2="' + w + '" y2="' + y + '" />';
    return o + '</g>';
  }

  function dimH(x1, x2, y, label) {
    var o = '<g>';
    o += '<line class="d-soft" style="opacity:1" x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y + '" />';
    o += '<line class="d-soft" style="opacity:1" x1="' + x1 + '" y1="' + (y - 5) + '" x2="' + x1 + '" y2="' + (y + 5) + '" />';
    o += '<line class="d-soft" style="opacity:1" x1="' + x2 + '" y1="' + (y - 5) + '" x2="' + x2 + '" y2="' + (y + 5) + '" />';
    var mx = (x1 + x2) / 2;
    o += '<rect class="d-fill-paper" x="' + (mx - label.length * 3.4 - 5) + '" y="' + (y - 7) + '" width="' + (label.length * 6.8 + 10) + '" height="14" />';
    o += '<text class="t-mono" x="' + mx + '" y="' + (y + 3.5) + '" text-anchor="middle">' + label + '</text>';
    return o + '</g>';
  }

  function axes(x, y) {
    return '<g><line class="d-ink" x1="' + x + '" y1="' + y + '" x2="' + (x + 26) + '" y2="' + y + '" /><line class="d-ink" x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y - 26) + '" />' +
      '<path class="d-ink" d="M' + (x + 22) + ',' + (y - 3) + ' L' + (x + 26) + ',' + y + ' L' + (x + 22) + ',' + (y + 3) + '" />' +
      '<path class="d-ink" d="M' + (x - 3) + ',' + (y - 22) + ' L' + x + ',' + (y - 26) + ' L' + (x + 3) + ',' + (y - 22) + '" />' +
      '<text class="t-mono" x="' + (x + 30) + '" y="' + (y + 3) + '">x</text><text class="t-mono" x="' + (x - 3) + '" y="' + (y - 30) + '">y</text></g>';
  }

  /* ---------------- hero plate ---------------- */
  function buildPlate(svg) {
    var W = 480, H = 540;
    var END = { x: 300, y: 404 };
    svg.setAttribute('viewBox', '0 48 ' + W + ' ' + (H - 48));
    var m = '';
    m += gridLines(W, H, 40);
    m += regMarks(W, H, 18);
    // header strip
    m += '<line class="d-ink" x1="0" y1="44" x2="' + W + '" y2="44" />';
    m += '<text class="t-mono-ink" x="40" y="27">CAM 0 · HEAD RGB</text>';
    m += '<text class="t-mono" x="' + (W - 40) + '" y="27" text-anchor="end">FRAME <tspan data-ro="frame">0000</tspan></text>';
    // workpiece: a flat panel on the bench, with fold line
    m += '<g><path class="d-ink" d="M140,146 L428,138 L436,298 L150,308 Z" />';
    m += '<path class="d-soft" style="stroke-dasharray:4 4;opacity:.9" d="M146,226 L432,218" />';
    m += '<text class="t-mono" x="140" y="134">PANEL A · FOLD 1</text></g>';
    m += dimH(140, 428, 112, '145 mm');
    // trajectory
    m += '<path id="traj-ghost" class="d-blue-dash" style="opacity:.35" d="M150,474 C186,468 214,458 236,444 S280,414 300,404" />';
    m += '<path id="traj" class="d-blue" d="M150,474 C186,468 214,458 236,444 S280,414 300,404" />';
    m += '<g id="traj-ticks"></g>';
    // hand
    m += '<g id="hand-pos" transform="translate(' + END.x + ',' + END.y + ')"><g id="hand-rot">' + handMarkup({ scale: 1, r: 3 }) + '</g>';
    m += '<circle class="d-blue" r="11" /><line class="d-blue" x1="-18" y1="0" x2="-12" y2="0" /><line class="d-blue" x1="12" y1="0" x2="18" y2="0" /><line class="d-blue" x1="0" y1="12" x2="0" y2="18" />';
    m += '<text class="t-blue" x="22" y="20">wrist t=<tspan data-ro="t2">2.4</tspan>s</text></g>';
    // readout
    m += '<line class="d-ink" x1="0" y1="' + (H - 44) + '" x2="' + W + '" y2="' + (H - 44) + '" />';
    m += axes(40, H - 62);
    m += '<text class="t-mono" x="40" y="' + (H - 18) + '">WRIST</text>';
    m += '<text class="t-blue" x="96" y="' + (H - 18) + '">x <tspan data-ro="x">128.4</tspan>  y <tspan data-ro="y">51.0</tspan>  z <tspan data-ro="z">41.7</tspan> mm</text>';
    m += '<text class="t-mono" x="' + (W - 40) + '" y="' + (H - 18) + '" text-anchor="end">t=<tspan data-ro="t">2.40</tspan>s</text>';
    svg.innerHTML = m;

    var traj = svg.querySelector('#traj');
    var L = traj.getTotalLength();
    traj.style.strokeDasharray = L;
    var ticks = svg.querySelector('#traj-ticks');
    var tickMarkup = '';
    [[0, 't=0.0s'], [0.5, 't=1.2s']].forEach(function (tk) {
      var pt = traj.getPointAtLength(tk[0] * L);
      tickMarkup += '<g data-tick="' + tk[0] + '"><circle class="d-kp" cx="' + pt.x + '" cy="' + pt.y + '" r="3" /><text class="t-blue" x="' + (pt.x - 4) + '" y="' + (pt.y + 18) + '">' + tk[1] + '</text></g>';
    });
    ticks.innerHTML = tickMarkup;

    var handPos = svg.querySelector('#hand-pos');
    var handRot = svg.querySelector('#hand-rot');
    var ro = {};
    svg.querySelectorAll('[data-ro]').forEach(function (el) { ro[el.dataset.ro] = el; });
    var tickEls = svg.querySelectorAll('[data-tick]');
    var frameExt = document.querySelector('[data-frame]');

    function render(p) {
      var pt = traj.getPointAtLength(p * L);
      traj.style.strokeDashoffset = L * (1 - p);
      handPos.setAttribute('transform', 'translate(' + pt.x.toFixed(2) + ',' + pt.y.toFixed(2) + ')');
      handRot.setAttribute('transform', 'rotate(' + (-14 * (1 - p)).toFixed(2) + ') scale(' + (0.86 + 0.14 * p).toFixed(3) + ')');
      var t = 2.4 * p;
      ro.t.textContent = t.toFixed(2);
      ro.t2.textContent = t.toFixed(1);
      ro.frame.textContent = String(Math.round(t * 30)).padStart(4, '0');
      if (frameExt) frameExt.textContent = ro.frame.textContent;
      ro.x.textContent = ((pt.x - 150) * 0.5 + 84).toFixed(1);
      ro.y.textContent = ((474 - pt.y) * 0.5 + 36).toFixed(1);
      ro.z.textContent = (41.7 + Math.sin(p * Math.PI) * 18).toFixed(1);
      tickEls.forEach(function (el) { el.style.opacity = p >= parseFloat(el.dataset.tick) ? 1 : 0; });
    }

    if (reduced || typeof gsap === 'undefined') { render(1); return; }

    var state = { p: 0 };
    render(0);
    var tl = gsap.timeline({ repeat: -1, repeatDelay: 0.2, delay: 0.6 });
    tl.to(state, { p: 1, duration: 2.4, ease: 'power2.inOut', onUpdate: function () { render(state.p); } })
      .to({}, { duration: 2.8 })
      .to([traj, ticks, handPos], { opacity: 0, duration: 0.45, ease: 'power1.in' })
      .add(function () { state.p = 0; render(0); })
      .to([traj, ticks, handPos], { opacity: 1, duration: 0.35 });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { en.isIntersecting ? tl.resume() : tl.pause(); });
      }).observe(svg);
    }
  }

  /* ---------------- small figures ---------------- */
  var FIGS = {};

  // home: egocentric line card
  FIGS.ego = function () {
    var W = 400, H = 250, m = gridLines(W, H, 25);
    // stereo pair + wrist view frames
    m += '<g><rect class="d-ink" x="24" y="24" width="96" height="60" /><rect class="d-ink" x="128" y="24" width="96" height="60" />';
    m += '<text class="t-mono" x="28" y="98">L · STEREO</text><text class="t-mono" x="132" y="98">R · STEREO</text>';
    m += '<g transform="translate(72,74) scale(.2)">' + handMarkup({ r: 9 }) + '</g><g transform="translate(168,74) scale(.2)">' + handMarkup({ r: 9 }) + '</g></g>';
    m += '<g><rect class="d-ink" x="24" y="120" width="96" height="60" /><text class="t-mono" x="28" y="194">WRIST VIEW</text>';
    m += '<path class="d-soft" style="opacity:1" d="M40,170 L60,140 L92,138 L104,166" /><circle class="d-kp-fill" cx="60" cy="140" r="2" /><circle class="d-kp-fill" cx="92" cy="138" r="2" /></g>';
    // IMU trace
    m += '<g><rect class="d-ink" x="128" y="120" width="96" height="60" /><text class="t-mono" x="132" y="194">IMU · 3 AXIS</text>';
    m += '<path class="d-blue" d="M132,150 C140,138 146,162 154,150 S168,132 176,150 S190,168 198,150 S212,140 220,150" />';
    m += '<path class="d-soft" style="opacity:.9" d="M132,160 C142,156 150,166 160,160 S176,152 186,160 S206,166 220,158" /></g>';
    // main hand
    m += '<g transform="translate(316,228) scale(.82)">' + handMarkup({ r: 3.4 }) + '</g>';
    m += '<path class="d-blue-dash" d="M248,238 C270,236 290,236 316,228" />';
    m += '<text class="t-blue" x="252" y="22">hand pose · 21 kp</text>';
    return [W, H, m];
  };

  // home: company & expert line card
  FIGS.doc = function () {
    var W = 400, H = 250, m = gridLines(W, H, 25);
    // document sheet
    m += '<rect class="d-fill-paper" x="24" y="20" width="200" height="212" /><rect class="d-ink" x="24" y="20" width="200" height="212" />';
    m += '<text class="t-mono-ink" x="36" y="40">MEMO · REF ████-0412</text><line class="d-soft" style="opacity:1" x1="36" y1="48" x2="212" y2="48" />';
    var rows = [['FROM', 64, 92], ['TO', 82, 70], ['DEPT', 100, 54], ['RE', 118, 110]];
    rows.forEach(function (r) {
      m += '<text class="t-mono" x="36" y="' + (r[1] + 4) + '">' + r[0] + '</text><rect class="d-fill-ink" x="84" y="' + (r[1] - 4) + '" width="' + r[2] + '" height="9" />';
    });
    [140, 154, 168, 182, 196, 210].forEach(function (y, i) {
      var w = [170, 150, 176, 120, 164, 90][i];
      m += '<line class="d-soft" style="opacity:1" x1="36" y1="' + y + '" x2="' + (36 + w) + '" y2="' + y + '" />';
      if (i === 1 || i === 4) m += '<rect class="d-fill-ink" x="' + (36 + w * 0.42) + '" y="' + (y - 4) + '" width="' + (w * 0.3) + '" height="8" />';
    });
    // file tree
    var tx = 250, ty = 40;
    var tree = ['/archive', '├─ comms/', '│  └─ threads.jsonl', '├─ docs/', '│  └─ sops/', '├─ workflows/', '└─ RECORD.md'];
    tree.forEach(function (l, i) {
      m += '<text class="' + (i === 6 ? 't-blue' : 't-mono') + '" x="' + tx + '" y="' + (ty + i * 18) + '" xml:space="preserve">' + l + '</text>';
    });
    m += '<line class="d-blue-dash" x1="224" y1="118" x2="246" y2="118" />';
    m += '<text class="t-mono" x="250" y="190">consented</text>';
    m += '<text class="t-mono" x="250" y="206">de-identified</text>';
    m += '<text class="t-blue" x="250" y="222">redacted 6 / 14</text>';
    return [W, H, m];
  };

  // process rail step figures
  FIGS.spec = function () {
    var W = 240, H = 180, m = gridLines(W, H, 20);
    m += '<rect class="d-fill-paper" x="30" y="18" width="180" height="146" /><rect class="d-ink" x="30" y="18" width="180" height="146" />';
    m += '<text class="t-mono-ink" x="40" y="36">SPEC · REV A</text><line class="d-ink" x1="30" y1="44" x2="210" y2="44" />';
    ['TASK', 'SETTING', 'SENSORS', 'LABELS', 'FORMAT'].forEach(function (k, i) {
      var y = 64 + i * 21;
      m += '<text class="t-mono" x="40" y="' + y + '">' + k + '</text><line class="d-soft" style="opacity:1" x1="104" y1="' + (y + 2) + '" x2="196" y2="' + (y + 2) + '" />';
      if (i < 4) m += '<path class="d-blue" d="M184,' + (y - 5) + ' l4,4 l8,-8" />';
    });
    return [W, H, m];
  };
  FIGS.source = function () {
    var W = 240, H = 180, m = gridLines(W, H, 20);
    [40, 90, 140].forEach(function (y, i) {
      m += '<rect class="d-fill-paper" x="22" y="' + (y - 14) + '" width="56" height="28" /><rect class="d-ink" x="22" y="' + (y - 14) + '" width="56" height="28" />';
      m += '<text class="t-mono-ink" x="50" y="' + (y + 3.5) + '" text-anchor="middle">SRC ' + (i + 1) + '</text>';
      m += '<path class="d-blue" d="M78,' + y + ' C120,' + y + ' 120,90 156,90" />';
    });
    m += '<rect class="d-fill-paper" x="156" y="66" width="64" height="48" /><rect class="d-ink" x="156" y="66" width="64" height="48" />';
    m += '<text class="t-mono-ink" x="188" y="87" text-anchor="middle">1 SPEC</text><text class="t-mono" x="188" y="101" text-anchor="middle">1 BAR</text>';
    return [W, H, m];
  };
  FIGS.pilot = function () {
    var W = 240, H = 180, m = gridLines(W, H, 20);
    for (var i = 0; i < 6; i++) {
      var x = 28 + (i % 3) * 64, y = 26 + Math.floor(i / 3) * 70;
      m += '<rect class="d-fill-paper" x="' + x + '" y="' + y + '" width="52" height="40" /><rect class="d-ink" x="' + x + '" y="' + y + '" width="52" height="40" />';
      m += '<text class="t-mono" x="' + x + '" y="' + (y + 54) + '">clip_0' + (i + 1) + '</text>';
      if (i === 4) m += '<path class="d-ink" d="M' + (x + 20) + ',' + (y + 14) + ' l12,12 M' + (x + 32) + ',' + (y + 14) + ' l-12,12" />';
      else m += '<path class="d-blue" d="M' + (x + 18) + ',' + (y + 21) + ' l6,6 l12,-12" />';
    }
    return [W, H, m];
  };
  FIGS.scale = function () {
    var W = 240, H = 180, m = gridLines(W, H, 20);
    m += '<line class="d-ink" x1="28" y1="150" x2="216" y2="150" /><line class="d-ink" x1="28" y1="150" x2="28" y2="20" />';
    [1, 2, 4, 7, 10].forEach(function (n, i) {
      var x = 44 + i * 34;
      for (var k = 0; k < n; k++) {
        m += '<rect class="' + (k === n - 1 ? 'd-blue' : 'd-ink') + '" x="' + x + '" y="' + (138 - k * 11) + '" width="22" height="8" />';
      }
    });
    m += '<text class="t-mono" x="32" y="168">accepted data →</text>';
    return [W, H, m];
  };

  // environment figures (egocentric page)
  function envBase(objects, hand, traj, code, note) {
    var W = 320, H = 240, m = gridLines(W, H, 20);
    m += regMarks(W, H, 12);
    m += objects;
    m += '<path class="d-blue-dash" d="' + traj + '" />';
    m += '<g transform="translate(' + hand[0] + ',' + hand[1] + ') rotate(' + hand[2] + ') scale(' + hand[3] + ')">' + handMarkup({ r: 3.6 }) + '</g>';
    return [W, H, m];
  }
  FIGS.garment = function () {
    var o = '<path class="d-ink" d="M70,70 L250,62 L262,180 L80,190 Z" /><path class="d-soft" style="stroke-dasharray:4 4;opacity:1" d="M74,128 L256,120" />';
    o += '<path class="d-soft" style="opacity:1" d="M160,66 L170,186" />';
    return envBase(o, [212, 206, -20, 0.62], 'M120,226 C160,222 190,214 212,206', 'ENV-01', 'wrist t=1.8s');
  };
  FIGS.assembly = function () {
    var o = '<rect class="d-ink" x="60" y="64" width="200" height="120" />';
    [[84, 88], [236, 88], [84, 160], [236, 160]].forEach(function (c) { o += '<circle class="d-ink" cx="' + c[0] + '" cy="' + c[1] + '" r="6" /><circle class="d-soft" style="opacity:1" cx="' + c[0] + '" cy="' + c[1] + '" r="2" />'; });
    o += '<rect class="d-soft" style="opacity:1" x="120" y="96" width="80" height="56" />';
    return envBase(o, [236, 214, 18, 0.6], 'M290,226 C270,222 250,218 236,214', 'ENV-02', 'index tip t=0.9s');
  };
  FIGS.warehouse = function () {
    var o = '<line class="d-ink" x1="40" y1="180" x2="280" y2="180" />';
    o += '<rect class="d-ink" x="60" y="110" width="70" height="70" /><rect class="d-ink" x="136" y="130" width="56" height="50" /><rect class="d-ink" x="198" y="96" width="64" height="84" />';
    o += '<path class="d-soft" style="opacity:1" d="M60,110 L130,180 M130,110 L60,180" />';
    o += '<path class="d-soft" style="opacity:1;stroke-dasharray:3 3" d="M164,130 L164,180" />';
    return envBase(o, [170, 214, -8, 0.58], 'M60,226 C100,224 140,220 170,214', 'ENV-03', 'grasp t=2.1s');
  };
  FIGS.food = function () {
    var o = '<rect class="d-ink" x="50" y="70" width="220" height="120" rx="10" />';
    o += '<ellipse class="d-ink" cx="150" cy="130" rx="60" ry="26" />';
    [118, 134, 150, 166].forEach(function (x) { o += '<line class="d-soft" style="opacity:1" x1="' + x + '" y1="108" x2="' + x + '" y2="152" />'; });
    o += '<line class="d-ink" x1="210" y1="96" x2="262" y2="80" />';
    return envBase(o, [222, 212, 22, 0.56], 'M290,230 C270,224 244,216 222,212', 'ENV-04', 'cut t=0.6s');
  };
  FIGS.repair = function () {
    var o = '<rect class="d-ink" x="56" y="74" width="140" height="100" /><rect class="d-ink" x="150" y="58" width="124" height="96" />';
    [[66, 84], [186, 84], [66, 164], [186, 164]].forEach(function (c) { o += '<circle class="d-ink" cx="' + c[0] + '" cy="' + c[1] + '" r="3.5" /><line class="d-soft" style="opacity:1" x1="' + (c[0] - 2.5) + '" y1="' + c[1] + '" x2="' + (c[0] + 2.5) + '" y2="' + c[1] + '" />'; });
    o += '<path class="d-soft" style="opacity:1;stroke-dasharray:3 3" d="M196,74 L274,58" />';
    return envBase(o, [132, 214, -14, 0.58], 'M40,226 C80,224 110,220 132,214', 'ENV-05', 'thumb t=3.2s');
  };
  FIGS.retail = function () {
    var o = '<line class="d-ink" x1="36" y1="100" x2="284" y2="100" /><line class="d-ink" x1="36" y1="176" x2="284" y2="176" />';
    [50, 82, 114, 146, 178, 210, 242].forEach(function (x, i) { o += '<rect class="d-ink" x="' + x + '" y="' + (i === 3 ? 62 : 56) + '" width="26" height="' + (i === 3 ? 38 : 44) + '" />'; });
    [56, 96, 136, 216, 256].forEach(function (x) { o += '<rect class="d-soft" style="opacity:1" x="' + x + '" y="140" width="30" height="36" />'; });
    return envBase(o, [176, 214, 6, 0.56], 'M120,232 C140,226 160,220 176,214', 'ENV-06', 'place t=1.4s');
  };

  // statement: a hand study, keypoints only, with its wrist path (decoration, no readouts)
  FIGS.study = function () {
    var W = 420, H = 460, m = regMarks(W, H, 14);
    m += '<path class="d-soft" style="stroke-dasharray:2 6" d="M40,420 L380,420" />';
    m += '<path class="d-blue-dash draw-loop" d="M70,404 C120,396 160,380 190,350 S236,300 250,318" />';
    m += '<g transform="translate(250,318) rotate(-12) scale(1.18)">' + handMarkup({ r: 3.2 }) + '</g>';
    m += '<circle class="d-blue ring-pulse" cx="250" cy="318" r="14" />';
    return [W, H, m];
  };

  // production: task list -> sites -> parallel capture -> review -> record
  FIGS.pipeline = function (vertical, custom) {
    var o = '', W, H, nodes, P;
    var labels = custom || ['Task list', 'Sites', 'Parallel capture', 'Review', 'Record'];
    if (!vertical) {
      W = 1200; H = 250;
      nodes = [[70, 120], [320, 120], [600, 120], [880, 120], [1130, 120]];
      P = 'M70,120 L320,120 C380,120 400,60 460,60 L740,60 C800,60 820,120 880,120 L1130,120';
      o += '<path class="d-draw pl-path" pathLength="1" d="' + P + '" />';
      o += '<path class="d-draw pl-path" pathLength="1" d="M320,120 L880,120" />';
      o += '<path class="d-draw pl-path" pathLength="1" d="M320,120 C380,120 400,180 460,180 L740,180 C800,180 820,120 880,120" />';
      [60, 120, 180].forEach(function (y, k) {
        for (var x = 476 + k * 6; x < 730; x += 18) o += '<line class="d-tick" x1="' + x + '" y1="' + (y - 5) + '" x2="' + x + '" y2="' + (y + 5) + '" />';
      });
      nodes.forEach(function (n, i) {
        if (i === 2) return;
        o += '<circle class="pl-node" cx="' + n[0] + '" cy="' + n[1] + '" r="7" /><circle class="d-soft" style="opacity:1" cx="' + n[0] + '" cy="' + n[1] + '" r="15" />';
      });
      nodes.forEach(function (n, i) {
        o += '<text class="pl-label" x="' + n[0] + '" y="' + (i === 2 ? 228 : 162) + '" text-anchor="middle">' + labels[i] + '</text>';
      });
      o += regMarks(W, H, 12);
    } else {
      W = 360; H = 640;
      o += '<path class="d-draw pl-path" pathLength="1" d="M60,40 L60,170 C60,220 40,230 40,260 L40,400 C40,430 60,440 60,480 L60,600" />';
      o += '<path class="d-draw pl-path" pathLength="1" d="M60,170 L60,480" />';
      o += '<path class="d-draw pl-path" pathLength="1" d="M60,170 C60,220 80,230 80,260 L80,400 C80,430 60,440 60,480" />';
      [40, 60, 80].forEach(function (x, k) {
        for (var y = 270 + k * 5; y < 395; y += 16) o += '<line class="d-tick" x1="' + (x - 4) + '" y1="' + y + '" x2="' + (x + 4) + '" y2="' + y + '" />';
      });
      [[60, 40, 0], [60, 170, 1], [60, 330, 2], [60, 480, 3], [60, 600, 4]].forEach(function (n) {
        if (n[2] !== 2) o += '<circle class="pl-node" cx="' + n[0] + '" cy="' + n[1] + '" r="6" /><circle class="d-soft" style="opacity:1" cx="' + n[0] + '" cy="' + n[1] + '" r="13" />';
        o += '<text class="pl-label" x="' + (n[2] === 2 ? 108 : 92) + '" y="' + (n[1] + 5) + '">' + labels[n[2]] + '</text>';
      });
    }
    return [W, H, o];
  };
  FIGS['pipeline-v'] = function () { return FIGS.pipeline(true); };
  // records page: the same drawing with its own stage names
  var RECORD_STAGES = ['Inventory', 'Offer', 'Transfer', 'De-identify', 'License'];
  FIGS.flow = function () { return FIGS.pipeline(false, RECORD_STAGES); };
  FIGS['flow-v'] = function () { return FIGS.pipeline(true, RECORD_STAGES); };
  // de-identification page: the same drawing again, with its own stage names
  var DEID_STAGES = ['Scope', 'Install', 'De-identify', 'Check', 'Deliver'];
  FIGS.deid = function () { return FIGS.pipeline(false, DEID_STAGES); };
  FIGS['deid-v'] = function () { return FIGS.pipeline(true, DEID_STAGES); };
  // de-identification page: the memo again, with labelled stand-ins where the records page has blank bars
  FIGS.memo = function () {
    var W = 400, H = 250, m = gridLines(W, H, 25), n = 0;
    function tok(x, y, label) {
      var w = label.length * 5.4 + 8;
      n++;
      m += '<rect class="d-fill-paper" x="' + x + '" y="' + (y - 8) + '" width="' + w + '" height="12" /><rect class="d-fill-ink" x="' + x + '" y="' + (y - 8) + '" width="' + w + '" height="12" />';
      m += '<text class="t-mono-paper" x="' + (x + 4) + '" y="' + (y + 1) + '">' + label + '</text>';
      return w;
    }
    m += '<rect class="d-fill-paper" x="24" y="20" width="200" height="212" /><rect class="d-ink" x="24" y="20" width="200" height="212" />';
    m += '<text class="t-mono-ink" x="36" y="40">MEMO · REF</text><line class="d-soft" style="opacity:1" x1="36" y1="50" x2="212" y2="50" />';
    tok(104, 39, '[ID_1]');
    [['FROM', 68, ['[PERSON_1]', '[EMAIL_1]']], ['TO', 86, ['[PERSON_2]', '[EMAIL_2]']], ['DEPT', 104, ['[COMPANY_1]']], ['RE', 122, ['[ACCOUNT_1]']]].forEach(function (r) {
      m += '<text class="t-mono" x="36" y="' + (r[1] + 1) + '">' + r[0] + '</text>';
      var x = 84;
      r[2].forEach(function (label) { x += tok(x, r[1], label) + 4; });
    });
    [144, 158, 172, 186, 200, 214].forEach(function (y, i) {
      var w = [170, 150, 176, 120, 164, 90][i];
      m += '<line class="d-soft" style="opacity:1" x1="36" y1="' + y + '" x2="' + (36 + w) + '" y2="' + y + '" />';
      if (i === 1) tok(92, y + 2, '[PHONE_1]');
      if (i === 4) tok(70, y + 2, '[ADDRESS_1]');
    });
    ['/archive', '├─ comms/', '│  └─ threads.jsonl', '├─ docs/', '│  └─ sops/', '├─ workflows/', '└─ RECORD.md'].forEach(function (l, i) {
      m += '<text class="' + (i === 6 ? 't-blue' : 't-mono') + '" x="250" y="' + (40 + i * 18) + '" xml:space="preserve">' + l + '</text>';
    });
    m += '<line class="d-blue-dash" x1="224" y1="118" x2="246" y2="118" />';
    m += '<text class="t-mono" x="250" y="190">consented</text>';
    m += '<text class="t-mono" x="250" y="206">de-identified</text>';
    m += '<text class="t-blue" x="250" y="222">replaced ' + n + ' / ' + n + '</text>';
    return [W, H, m];
  };

  function drawFigures() {
    document.querySelectorAll('[data-fig]').forEach(function (host) {
      var fn = FIGS[host.dataset.fig];
      if (!fn) return;
      var r = fn();
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 ' + r[0] + ' ' + r[1]);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = r[2];
      host.appendChild(svg);
    });
    var plate = document.querySelector('[data-plate]');
    if (plate) buildPlate(plate);
    // pen-plotter draw when a drawing scrolls into view
    var draws = document.querySelectorAll('[data-draw]');
    if (!('IntersectionObserver' in window) || reduced) { draws.forEach(function (d) { d.classList.add('drawn'); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('drawn'); io.unobserve(e.target); } });
    }, { threshold: 0.35 });
    draws.forEach(function (d) { io.observe(d); });
  }

  /* ---------------- forms ---------------- */
  function wireForms() {
    var params = new URLSearchParams(location.search);
    var task = params.get('task');
    if (task) {
      var radio = document.querySelector('input[name="task"][value="' + task.replace(/"/g, '') + '"]');
      if (radio) radio.checked = true;
    }

    var hero = document.getElementById('hero-request');
    if (hero) {
      hero.addEventListener('submit', function (e) {
        e.preventDefault();
        var txt = hero.querySelector('input').value.trim();
        var target = document.getElementById('b-detail');
        if (target && txt) { target.value = txt; target.dispatchEvent(new Event('input', { bubbles: true })); }
        var build = document.getElementById('build');
        if (build) build.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        setTimeout(function () { var c = document.getElementById('b-detail'); if (c) c.focus({ preventScroll: true }); }, reduced ? 0 : 800);
      });
    }

    mailForm(document.getElementById('supply-form'), {
      organisation: 'Organisation', role: 'Role', email: 'Email', supply_type: 'What they have', description: 'Description'
    }, function (d) { return 'Supply with us' + (d.organisation ? ' · ' + d.organisation : ''); });

    mailForm(document.getElementById('deid-form'), {
      organisation: 'Organisation', role: 'Role', email: 'Email', buyer_type: 'They are', location: 'Where the records sit', description: 'Dataset'
    }, function (d) { return 'De-identification' + (d.organisation ? ' · ' + d.organisation : ''); });
  }

  /* Post one submission to FORM_ENDPOINT. `fields` is an ordered label -> value map; it becomes the
     rows of the email. Resolves when the service accepts it, rejects otherwise. */
  function sendForm(subject, replyTo, fields, button) {
    var payload = { _subject: subject, _template: 'table', _captcha: 'false' };
    if (replyTo) payload._replyto = replyTo;
    Object.keys(fields).forEach(function (k) { payload[k] = fields[k]; });
    if (button) button.disabled = true;
    function done() { if (button) button.disabled = false; }
    return fetch(CONFIG.FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok || String(j.success) === 'false') throw new Error(j.message || r.status);
        });
      })
      .then(function () { done(); }, function (err) { done(); throw err; });
  }

  function mailForm(form, labels, subjectOf) {
    if (!form) return;
    var status = form.querySelector('.form-status');
    function show(msg) { status.textContent = msg; status.classList.add('show'); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var data = { form: form.id };
      new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
      if (CONFIG.FORM_ENDPOINT) {
        var fields = {};
        Object.keys(labels).forEach(function (k) { fields[labels[k]] = data[k] || '—'; });
        show('Sending…');
        sendForm(subjectOf(data), data.email, fields, form.querySelector('[type="submit"]'))
          .then(function () { show('Sent. We will be in touch.'); form.reset(); })
          .catch(function () { show('That did not send. Email ' + CONFIG.CONTACT_EMAIL + ' instead.'); });
        return;
      }
      var body = Object.keys(labels).map(function (k) { return labels[k] + ': ' + (data[k] || '—'); }).join('\n');
      window.location.href = 'mailto:' + CONFIG.CONTACT_EMAIL + '?subject=' + encodeURIComponent(subjectOf(data)) + '&body=' + encodeURIComponent(body);
      show('Your email app should open with this filled in. If it does not, write to ' + CONFIG.CONTACT_EMAIL + '.');
    });
  }

  function fillEmail() {
    document.querySelectorAll('[data-email]').forEach(function (el) {
      if (!el.dataset.subject) el.textContent = CONFIG.CONTACT_EMAIL;
      if (el.tagName === 'A') el.href = 'mailto:' + CONFIG.CONTACT_EMAIL + (el.dataset.subject ? '?subject=' + encodeURIComponent(el.dataset.subject) : '');
    });
  }


  /* ---------------- point cloud (hero background) ---------------- */
  function pointCloud(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var N = window.innerWidth < 700 ? 110 : 220;
    var pts = [];
    for (var i = 0; i < N; i++) {
      // a wide, shallow slab of points, denser toward the horizon
      var y = Math.pow(Math.random(), 0.6);
      pts.push({ x: (Math.random() * 2 - 1) * 1.6, y: y * 1.2 - 0.35, z: (Math.random() * 2 - 1), b: Math.random() < 0.12 });
    }
    var w = 0, h = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    var mx = 0, my = 0, tx = 0, ty = 0, rot = 0, running = true;
    function size() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function colors() {
      var cs = getComputedStyle(root);
      return { ink: cs.getPropertyValue('--ink').trim() || '#E8E7E1', glow: cs.getPropertyValue('--glow').trim() || '79,107,255' };
    }
    var col = colors();
    function draw() {
      ctx.clearRect(0, 0, w, h);
      tx += (mx - tx) * 0.04; ty += (my - ty) * 0.04;
      var c = Math.cos(rot), s = Math.sin(rot);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var x = p.x * c - p.z * s, z = p.x * s + p.z * c;
        var depth = 1 / (2.4 - z);            // 0.29 .. 0.71
        var px = w / 2 + (x + tx * 0.08 * z) * w * 0.55 * depth;
        var py = h * 0.62 + (p.y + ty * 0.05 * z) * h * 0.9 * depth - h * 0.2;
        if (px < -4 || px > w + 4 || py < -4 || py > h + 4) continue;
        var a = Math.max(0, Math.min(1, (depth - 0.28) * 2.2));
        var r = p.b ? 1.6 : 1.1;
        if (p.b) {
          ctx.fillStyle = 'rgba(' + col.glow + ',' + (0.35 + a * 0.6) + ')';
        } else {
          ctx.globalAlpha = 0.12 + a * 0.45;
          ctx.fillStyle = col.ink;
        }
        ctx.fillRect(px - r / 2, py - r / 2, r, r);
        ctx.globalAlpha = 1;
      }
    }
    function loop() {
      if (!running) return;
      rot += 0.0009;
      draw();
      requestAnimationFrame(loop);
    }
    size();
    window.addEventListener('resize', size);
    window.addEventListener('pointermove', function (e) { mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5; }, { passive: true });
    new MutationObserver(function () { col = colors(); if (reduced) draw(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if (reduced) { draw(); return; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis && !running) { running = true; loop(); }
        if (!vis) running = false;
      }).observe(canvas);
    }
    loop();
  }

  /* ---------------- hero intro ---------------- */
  var introDone = false;
  function heroIntro() {
    if (introDone) return;
    introDone = true;
    var title = document.querySelector('.hero-title');
    var fades = document.querySelectorAll('.hero-fade');
    var eyebrow = document.querySelector('[data-hero-scramble]');
    function fireScramble(n) {
      if (!eyebrow) return;
      if (eyebrow.scrambleTrigger) eyebrow.scrambleTrigger();
      else if ((n || 0) < 40) setTimeout(function () { fireScramble((n || 0) + 1); }, 50);
    }
    if (reduced || typeof gsap === 'undefined') {
      if (title) title.style.opacity = 1;
      document.querySelectorAll('[data-intro-split]').forEach(function (el) { el.style.opacity = 1; });
      fades.forEach(function (f) { f.style.opacity = 1; });
      fireScramble();
      return;
    }
    fireScramble();
    if (title) {
      var lines = title.querySelectorAll('.line-inner');
      gsap.set(title, { opacity: 1 });
      gsap.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09, delay: 0.05 });
    }
    // headlines already on screen at load (the reveal-on-scroll component never fires for those)
    document.querySelectorAll('[data-intro-split]').forEach(function (el) {
      if (typeof SplitText === 'undefined') { el.style.opacity = 1; return; }
      document.fonts.ready.then(function () {
        SplitText.create(el, {
          type: 'lines', mask: 'lines', autoSplit: true,
          onSplit: function (inst) {
            gsap.set(el, { opacity: 1 });
            return gsap.fromTo(inst.lines, { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09 });
          }
        });
      });
    });
    gsap.fromTo(fades, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.08, delay: 0.25, clearProps: 'transform' });
  }

  /* ---------------- request builder: picks -> draft pilot scope ---------------- */
  var SCOPE_FIELDS = ['task', 'environment', 'hardware', 'count', 'parallel', 'rights', 'size', 'timeline'];
  var SCOPE_LABELS = { task: 'Task', environment: 'Environment', hardware: 'Capture hardware', count: 'Tasks or environments', parallel: 'Parallel capture matters', rights: 'Rights', size: 'Pilot size', timeline: 'Timeline' };
  function builder() {
    var form = document.getElementById('build-form');
    if (!form) return;
    var scope = document.querySelector('.scope');
    var status = scope.querySelector('.form-status');
    function read() {
      var d = {};
      new FormData(form).forEach(function (v, k) { d[k] = String(v).trim(); });
      return d;
    }
    function render() {
      var d = read();
      SCOPE_FIELDS.forEach(function (k) {
        var el = scope.querySelector('[data-scope="' + k + '"]');
        if (!el) return;
        var v = d[k] || '';
        if (k === 'task' && d.detail) v = v + ': ' + d.detail;
        el.textContent = v || 'To agree';
        el.classList.toggle('tbd', !v);
      });
      var co = scope.querySelector('[data-scope-co]');
      if (co) co.textContent = d.company || 'Your company';
    }
    function text() {
      var d = read();
      var lines = ['Draft pilot scope' + (d.company ? ' · ' + d.company : ''), ''];
      SCOPE_FIELDS.forEach(function (k) {
        var v = d[k] || 'To agree';
        if (k === 'task' && d.detail) v = v + ': ' + d.detail;
        lines.push(SCOPE_LABELS[k] + ': ' + v);
      });
      lines.push('', 'Email: ' + (d.email || '—'));
      return lines.join('\n');
    }
    function show(msg) { status.textContent = msg; status.classList.add('show'); }
    form.addEventListener('input', render);
    form.addEventListener('change', render);
    render();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var d = read();
      if (CONFIG.FORM_ENDPOINT) {
        var fields = { Company: d.company || '—', Email: d.email || '—' };
        SCOPE_FIELDS.forEach(function (k) {
          var v = d[k] || 'To agree';
          if (k === 'task' && d.detail) v = v + ': ' + d.detail;
          fields[SCOPE_LABELS[k]] = v;
        });
        show('Sending…');
        sendForm('Pilot scope' + (d.company ? ' · ' + d.company : ''), d.email, fields, document.querySelector('button[form="build-form"]'))
          .then(function () { show('Sent. We will reply with what can be sourced.'); })
          .catch(function () { show('That did not send. Email ' + CONFIG.CONTACT_EMAIL + ' instead.'); });
        return;
      }
      var subject = 'Pilot scope' + (d.company ? ' · ' + d.company : '');
      window.location.href = 'mailto:' + CONFIG.CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text());
      show('Your email app should open with the scope filled in. If it does not, write to ' + CONFIG.CONTACT_EMAIL + '.');
    });
    var copy = document.querySelector('[data-copy-scope]');
    if (copy) copy.addEventListener('click', function () {
      var t = text();
      var done = function () { show('Scope copied.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(done, function () { fallback(t); });
      } else fallback(t);
      function fallback(v) {
        var ta = document.createElement('textarea'); ta.value = v; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (err) { show('Copy did not work. Select the scope and copy it by hand.'); }
        ta.remove();
      }
    });
  }

  /* ---------------- the horizon: rises as you scroll (gradient reveal) ---------------- */
  function horizons() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll('.hero, .page-hero').forEach(function (sec) {
      var h = sec.querySelector('.horizon');
      if (!h) return;
      var start = sec.classList.contains('page-hero') ? -0.18 : -0.2;
      gsap.set(h, { xPercent: -50, x: 0, y: function () { return window.innerHeight * start; } });
      if (reduced) return;
      gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom top', scrub: 0.4, invalidateOnRefresh: true } })
        .to(h, { y: function () { return window.innerHeight * (start - 0.42); }, scale: 1.06, ease: 'none' }, 0)
        .to(sec.querySelector('.hero-inner, .page-hero .wrap'), { y: -80, opacity: 0.25, ease: 'none' }, 0)
        .to(sec.querySelector('.horizon-haze'), { opacity: 1.6, ease: 'none' }, 0);
    });
    document.querySelectorAll('.horizon-top').forEach(function (sec) {
      var h = sec.querySelector('.horizon');
      if (!h) return;
      gsap.set(h, { xPercent: -50, x: 0, y: function () { return window.innerHeight * 0.45; } });
      if (reduced) { gsap.set(h, { y: 150 }); return; }
      gsap.to(h, {
        y: 150, ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 15%', scrub: 0.4, invalidateOnRefresh: true }
      });
    });
  }

  /* ---------------- card pointer glow ---------------- */
  function cardGlow() {
    document.querySelectorAll('.line-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      });
    });
  }

  /* if the animation library never arrives, show the text anyway */
  setTimeout(function () {
    if (typeof SplitText === 'undefined') root.classList.add('anm-fallback');
  }, 2500);

  function header() {
    var h = document.querySelector('[data-head]');
    if (!h) return;
    var on = false;
    function check() {
      var next = window.scrollY > 60;
      if (next !== on) { on = next; h.classList.toggle('scrolled', on); }
    }
    window.addEventListener('scroll', check, { passive: true });
    check();
  }

  /* ---------------- three boxes: pixel fill on hover ----------------
     A canvas of square cells behind each box. On hover the cells switch on in a
     ragged sweep from left to right, in four opacity steps; on leave they clear
     the same way, a little faster. Mouse only: touch keeps the plain CSS fill. */
  function pixelFill() {
    /* With a mouse the fill follows hover. On touch screens there is no hover, so the fill follows
       scroll instead: whichever box sits under the middle of the screen is the lit one. */
    var hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var CELL = 22, IN = 560, OUT = 440, STEPS = 4;
    var scrolled = [];
    document.querySelectorAll('.way').forEach(function (card) {
      var cv = document.createElement('canvas');
      cv.className = 'way-px';
      cv.setAttribute('aria-hidden', 'true');
      card.insertBefore(cv, card.firstChild);
      card.classList.add('px-on');
      var arrow = card.querySelector('.way-go i');
      if (arrow) arrow.innerHTML = '<b>↗</b><b>↗</b>';
      var ctx = cv.getContext('2d');
      var cells = [], cols = 0, rows = 0, w = 0, h = 0, raf = 0, lit = false, fill = '#CF5A22';

      function layout() {
        var r = card.getBoundingClientRect();
        var d = Math.min(2, window.devicePixelRatio || 1);
        w = r.width; h = r.height;
        var pw = Math.max(1, Math.round(w * d)), ph = Math.max(1, Math.round(h * d));
        if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
        ctx.setTransform(d, 0, 0, d, 0, 0);
        var nc = Math.ceil(w / CELL), nr = Math.ceil(h / CELL);
        if (nc === cols && nr === rows) return;
        cols = nc; rows = nr; cells = [];
        for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) cells.push({ x: x, y: y, level: 0, from: 0, to: 0, t0: 0, dur: 1, rand: Math.random() });
      }

      function paint(now) {
        raf = 0;
        var busy = false;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = fill;
        for (var k = 0; k < cells.length; k++) {
          var c = cells[k];
          var p = (now - c.t0) / c.dur;
          if (p < 1) busy = true;
          p = p < 0 ? 0 : p > 1 ? 1 : p;
          c.level = c.from + (c.to - c.from) * p;
          var a = Math.round(c.level * STEPS) / STEPS;
          if (a > 0) { ctx.globalAlpha = a; ctx.fillRect(c.x * CELL, c.y * CELL, CELL + 0.5, CELL + 0.5); }
        }
        ctx.globalAlpha = 1;
        if (busy) raf = requestAnimationFrame(paint);
      }

      function set(next) {
        if (next === lit && (cells.length || !next)) return;
        lit = next;
        if (!hover) card.classList.toggle('is-lit', lit);
        layout();
        fill = getComputedStyle(card).getPropertyValue('--butter').trim() || fill;
        var now = performance.now();
        var total = lit ? IN : OUT;
        var each = reduced ? 160 : total * 0.38;
        var spread = reduced ? 0 : total - each;
        cells.forEach(function (c) {
          var col = cols > 1 ? c.x / (cols - 1) : 0;
          c.from = c.level; c.to = lit ? 1 : 0; c.dur = each;
          c.t0 = now + spread * (col * 0.78 + c.rand * 0.22);
        });
        if (!raf) raf = requestAnimationFrame(paint);
      }

      if (hover) {
        card.addEventListener('pointerenter', function () { set(true); });
        card.addEventListener('pointerleave', function () { set(card.matches(':focus-visible')); });
        card.addEventListener('focus', function () { if (card.matches(':focus-visible')) set(true); });
        card.addEventListener('blur', function () { set(card.matches(':hover')); });
      } else {
        scrolled.push({ card: card, set: set });
      }
      window.addEventListener('resize', function () { if (cells.length) { layout(); if (!raf) raf = requestAnimationFrame(paint); } });
    });

    if (hover || !scrolled.length) return;
    /* Boxes that share a top edge are one row. A row lights one box at a time, left to right, while
       it crosses the middle of the screen; stacked in a single column that is simply the box under
       the middle. */
    var tick = 0;
    function pick() {
      tick = 0;
      var line = window.innerHeight * 0.5;
      var rows = [];
      scrolled.forEach(function (t) {
        var r = t.card.getBoundingClientRect();
        var last = rows[rows.length - 1];
        if (!last || last.parent !== t.card.parentNode || Math.abs(last.top - r.top) > 2) {
          last = { parent: t.card.parentNode, top: r.top, bottom: r.bottom, items: [] };
          rows.push(last);
        }
        last.bottom = Math.max(last.bottom, r.bottom);
        last.items.push(t);
      });
      rows.forEach(function (row) {
        var p = (line - row.top) / Math.max(1, row.bottom - row.top);
        var on = p >= 0 && p < 1 ? Math.min(row.items.length - 1, Math.floor(p * row.items.length)) : -1;
        row.items.forEach(function (t, i) { t.set(i === on); });
      });
    }
    function queue() { if (!tick) tick = requestAnimationFrame(pick); }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    queue();
  }

  /* ---------------- home hero: pixel cascade tied to scroll ----------------
     A grid of square tiles behind the headline. A few are lit in the bottom-right
     corner on load; as the page scrolls, the lit area spreads up and to the left
     with a ragged edge, each tile stepping through four opacity levels. */
  function heroPixels() {
    var cv = document.querySelector('canvas.hero-px');
    if (!cv) return;
    var hero = cv.parentNode;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var STEPS = 4, BASE = 0.16, EDGE = 0.14;
    var cells = [], cols = 0, rows = 0, w = 0, h = 0, cell = 40, raf = 0;
    var fill = '#CF5A22', intro = reduced ? 1 : 0, t0 = 0;

    function layout() {
      var d = Math.min(2, window.devicePixelRatio || 1);
      w = hero.clientWidth; h = hero.clientHeight;
      cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(h * d));
      ctx.setTransform(d, 0, 0, d, 0, 0);
      cell = w < 700 ? 28 : 40;
      var nc = Math.ceil(w / cell), nr = Math.ceil(h / cell);
      if (nc !== cols || nr !== rows) {
        cols = nc; rows = nr; cells = [];
        for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
          var dist = ((cols - 1 - x) / cols + (rows - 1 - y) / rows) / 2;   // 0 at bottom right, 1 at top left
          cells.push({ x: x, y: y, dist: dist, at: dist * 0.8 + Math.random() * 0.2 });
        }
      }
      fill = getComputedStyle(root).getPropertyValue('--butter').trim() || fill;
    }

    function paint() {
      raf = 0;
      var scrolled = Math.max(0, Math.min(1, window.scrollY / (h * 0.85 || 1)));
      var p = (BASE + (1 - BASE) * scrolled) * intro;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = fill;
      // tiles hang from the bottom right corner of the hero
      var ox = w - cols * cell, oy = h - rows * cell;
      for (var k = 0; k < cells.length; k++) {
        var c = cells[k];
        var v = (p - c.at) / EDGE;
        if (v <= 0) continue;
        if (v > 1) v = 1;
        var a = Math.ceil(v * STEPS) / STEPS * (1 - 0.55 * c.dist);
        ctx.globalAlpha = a;
        ctx.fillRect(ox + c.x * cell, oy + c.y * cell, cell - 1, cell - 1);
      }
      ctx.globalAlpha = 1;
      if (intro < 1) {
        intro = Math.min(1, (performance.now() - t0) / 1100);
        raf = requestAnimationFrame(paint);
      }
    }
    function ask() { if (!raf) raf = requestAnimationFrame(paint); }

    layout();
    t0 = performance.now() + 250;
    if (!reduced) intro = 0.0001;
    ask();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', function () { layout(); ask(); });
    new MutationObserver(function () { layout(); ask(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }

  /* ---------------- coverage globe ----------------
     A dotted globe centred on Asia. Land is a set of coarse hand-drawn coastline
     polygons (lon, lat), sampled into dots; it is a drawing, not a survey map.
     The view eases toward each city in turn; the list beside it picks one. */
  function globe() {
    var cv = document.querySelector('canvas[data-globe]');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var LAND = [
      [35,31,35,28,39,21,43,13,45,12.7,52,16.5,58,20,59.8,22.5,56.5,26.3,51.5,24.5,50,29.5,48.5,30,51,28,56.5,27,61.5,25.2,66.5,25,68.5,23.5,70.3,20.8,72.6,21.5,72.8,19,74.5,13.5,76.3,9.5,77.5,8.1,79.5,10.3,80.3,13.2,82.3,16.6,86.5,20.2,88.5,21.8,91.8,22.3,92.5,20.5,94.3,16.2,95.5,15.8,97.6,16.5,98.2,13,98.5,8.3,100.3,6,101.3,2.8,103.5,1.4,104.2,2.2,103.4,4.5,102.2,6.2,100.9,7.5,99.9,9.3,100,13.3,100.9,13.4,102.3,12.2,104.8,10.5,104.9,8.7,106.8,10.4,109.2,12,109.2,15,107.1,17.3,105.8,19.3,106.8,20.8,108.3,21.6,110.4,21.4,110.2,20.3,111,21.5,114.2,22.3,117,23.5,119.5,25.5,121.9,29.5,121.8,31,120.3,33.5,119.3,35,122.5,37,120.5,37.8,118,38.3,119,39.2,121.5,40.7,121.2,38.8,124.3,39.9,125.4,37.7,126.3,34.6,128.8,35,129.4,37,127.6,39.6,129.7,41.5,131.9,43.2,135.5,45,140.3,48.8,140.5,53,135.5,54.7,143,59.3,152,59,156.5,61.5,160,60.5,163.5,62,156.3,57,156.7,51,162,56,163.3,58,170,60,179,62.5,180,65,180,69,170,70,160,69.6,140,72.5,128,72,113,74,105,77.5,100,76,80,73.5,70,73,68,68.5,55,68.5,44,66.5,40,64.5,35,65,30,70,25,70,25,35,35,36,36,36],
      [32,31,34,27,37,21,39,15,43,11.5,51,11.8,47,4,40.5,-3,39,-8,40.5,-15,35,-24,32,-29,27,-34,25,-34,25,31],
      [130.2,31.3,131.5,31.4,132,33,134.2,33.3,135.8,33.5,136.9,34.6,138.8,34.7,140,35.2,140.9,35.8,141,38.3,142,39.6,141.4,41.4,140,40.6,139.7,38.5,137.3,37,136.7,36.3,135.9,35.6,133.2,35.5,131,34.4,129.8,33.2],
      [140.2,41.8,141.5,42.5,143.3,42,145.5,43.3,144.3,44,141.9,45.5,141.4,43.3,140.2,42.8],
      [142,46,143.5,46.8,143.2,49.5,144.5,49,143,53.5,142.2,54,142,51],
      [120.1,23,120.9,22,121.9,24.9,121.5,25.3,120.6,24.4],
      [108.7,19.2,109.5,18.2,110.5,18.8,111,19.9,109.6,20],
      [120.3,16,120.6,18.5,122.2,18.5,122.2,16.3,121.7,14.2,124.1,13,123.9,12.7,121.7,13.7,120.6,14.2,119.9,15.5],
      [122,7,123.5,7.5,125.4,5.6,126.5,7,126.2,9.3,125.5,9.8,125.5,11.3,124.8,12.5,123.5,11.5,122.5,11.6,122,10.5,123,9.2,122,8],
      [109,1.5,109.3,-0.5,110.2,-2.9,111.7,-3.4,114.5,-3.9,116.2,-3.5,117.5,0.5,118,2.5,117.7,4.2,119,5.2,117.2,7,116,6.2,113.5,4.2,111.3,2.4,111,1.6],
      [95.3,5.6,97.5,5.2,100.3,2.6,103.6,-1,104.5,-2.3,106,-3.2,105.8,-5.8,104.3,-5.7,102,-3.7,100.3,-1.2,98.7,1.7,96.5,3.7],
      [105.2,-6.8,106.5,-6,108.6,-6.7,110.9,-6.4,112.7,-6.9,114.4,-7.7,114.4,-8.6,111,-8.3,108,-7.8,106.4,-7.4],
      [119.4,-5.5,120.4,-5.4,120.4,-2.8,121.5,-4.5,122.9,-4.3,121.5,-1.9,123.3,-0.9,121.4,-0.9,120.2,0.3,123.8,0.9,125,1.6,120.9,1.3,119.8,0.5,119.5,-2.5],
      [131,-0.8,134,-0.8,135.5,-3.3,138,-1.7,141,-2.6,145,-4.3,147.8,-6,147.5,-7.7,150.5,-10.4,147,-9.5,144,-7.7,142.5,-9.2,139,-8,137.8,-5.3,135,-4.4,133,-4,132.3,-2.7,133.7,-2.3],
      [116,-8.4,119,-8.4,123,-8.3,124.5,-9.2,127,-8.4,125,-9.9,119,-9.6,116,-8.9],
      [114,-22,113.5,-26,115.5,-34.3,118,-35,123.5,-34,129,-31.6,131.5,-31.5,135.5,-34.8,138,-33,140,-37.8,146.3,-39,150,-37.3,153,-31,153.2,-26,149,-21,146.3,-19,145.3,-15,142.5,-10.8,141.6,-13,141,-17.3,139,-17.4,135.5,-15,136.7,-12.2,132.5,-11.5,130,-13.2,129,-15,125.5,-14.2,122.2,-17.8,119,-20],
      [79.8,8,80.2,9.7,81.8,7.5,81.2,6.3,80.1,6]
    ];
    var CITIES = [['Tokyo', 139.69, 35.68], ['Shenzhen', 114.06, 22.54], ['Shanghai', 121.47, 31.23], ['Ho Chi Minh City', 106.63, 10.82], ['Singapore', 103.82, 1.35], ['Jakarta', 106.85, -6.21]];
    var HOME = [116, 14], RAD = Math.PI / 180;

    function inside(lon, lat, poly) {
      var hit = false;
      for (var i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
        var xi = poly[i], yi = poly[i + 1], xj = poly[j], yj = poly[j + 1];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) hit = !hit;
      }
      return hit;
    }
    var dots = [];
    for (var lat = -44; lat <= 78; lat += 1.8) {
      var step = 1.8 / Math.max(0.22, Math.cos(lat * RAD));
      for (var lon = 20; lon <= 180; lon += step) {
        for (var q = 0; q < LAND.length; q++) if (inside(lon, lat, LAND[q])) { dots.push(lon, lat); break; }
      }
    }

    var w = 0, R = 0, dpr = 1, raf = 0, seen = false;
    var active = 0, auto = !reduced, last = 0;
    var cur = [HOME[0], HOME[1]];
    var col = {};
    var btns = document.querySelectorAll('[data-city]');
    var count = document.querySelector('[data-globe-n]');

    function colors() {
      var cs = getComputedStyle(root);
      col.ink = cs.getPropertyValue('--ink').trim() || '#E8E7E1';
      col.dim = cs.getPropertyValue('--graphite').trim() || '#8C8F94';
      col.hot = cs.getPropertyValue('--draw').trim() || '#FF5A1F';
      col.bg = cs.getPropertyValue('--bg').trim() || '#0A0B0D';
    }
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth;
      cv.width = Math.max(1, Math.round(w * dpr)); cv.height = cv.width;
      R = w / 2 - 6;
    }
    // orthographic projection about the current centre; returns [x, y, depth]
    function proj(lon, lat) {
      var dl = (lon - cur[0]) * RAD, p = lat * RAD, p0 = cur[1] * RAD;
      var cp = Math.cos(p), x = cp * Math.sin(dl), z = cp * Math.cos(dl), y = Math.sin(p);
      var y2 = y * Math.cos(p0) - z * Math.sin(p0), z2 = y * Math.sin(p0) + z * Math.cos(p0);
      return [w / 2 + R * x, w / 2 - R * y2, z2];
    }
    function line(pts) {
      var open = false;
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) {
        var s = proj(pts[i][0], pts[i][1]);
        if (s[2] <= 0) { open = false; continue; }
        if (open) ctx.lineTo(s[0], s[1]); else { ctx.moveTo(s[0], s[1]); open = true; }
      }
      ctx.stroke();
    }
    function pick(i) {
      active = i;
      btns.forEach(function (b) { b.classList.toggle('on', +b.dataset.city === i); });
      if (count) count.textContent = String(i + 1).padStart(2, '0');
    }

    function frame(now) {
      raf = 0;
      if (auto && now - last > 3200) { last = now; pick((active + 1) % CITIES.length); }
      var c = CITIES[active];
      var tx = HOME[0] + (c[1] - HOME[0]) * 0.55, ty = HOME[1] + (c[2] - HOME[1]) * 0.55;
      cur[0] += (tx - cur[0]) * (reduced ? 1 : 0.05);
      cur[1] += (ty - cur[1]) * (reduced ? 1 : 0.05);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, w);
      // sphere
      ctx.lineWidth = 1; ctx.strokeStyle = col.dim; ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(w / 2, w / 2, R, 0, Math.PI * 2); ctx.stroke();
      // graticule
      ctx.globalAlpha = 0.16;
      var k, pts;
      for (var m = 0; m < 360; m += 30) { pts = []; for (k = -90; k <= 90; k += 4) pts.push([m, k]); line(pts); }
      for (var pl = -60; pl <= 60; pl += 30) { pts = []; for (k = 0; k <= 360; k += 4) pts.push([k, pl]); line(pts); }
      // land
      ctx.fillStyle = col.ink;
      var r = Math.max(1, w / 520);
      for (var i = 0; i < dots.length; i += 2) {
        var s = proj(dots[i], dots[i + 1]);
        if (s[2] <= 0.02) continue;
        ctx.globalAlpha = 0.12 + 0.5 * s[2];
        ctx.fillRect(s[0] - r, s[1] - r, r * 2, r * 2);
      }
      // cities
      var pulse = reduced ? 0.5 : (now % 1800) / 1800;
      for (var n = 0; n < CITIES.length; n++) {
        var cs = proj(CITIES[n][1], CITIES[n][2]);
        if (cs[2] <= 0) continue;
        var on = n === active;
        if (on) {
          ctx.globalAlpha = 1 - pulse; ctx.strokeStyle = col.hot; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(cs[0], cs[1], 8 + pulse * 18, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = col.bg; ctx.beginPath(); ctx.arc(cs[0], cs[1], on ? 8 : 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col.hot; ctx.beginPath(); ctx.arc(cs[0], cs[1], on ? 6 : 3.5, 0, Math.PI * 2); ctx.fill();
        if (on) {
          ctx.font = '500 13px "JetBrains Mono", ui-monospace, monospace';
          var label = CITIES[n][0], tw = ctx.measureText(label).width;
          ctx.fillStyle = col.bg; ctx.globalAlpha = 0.85; ctx.fillRect(cs[0] + 14, cs[1] - 11, tw + 12, 22);
          ctx.globalAlpha = 1; ctx.fillStyle = col.ink; ctx.textBaseline = 'middle'; ctx.fillText(label, cs[0] + 20, cs[1] + 1);
        }
      }
      ctx.globalAlpha = 1;
      if (seen && !reduced) raf = requestAnimationFrame(frame);
    }
    function ask() { if (!raf) raf = requestAnimationFrame(frame); }

    btns.forEach(function (b) {
      b.addEventListener('click', function () { auto = false; pick(+b.dataset.city); ask(); });
    });
    colors(); size(); pick(0);
    window.addEventListener('resize', function () { size(); ask(); });
    new MutationObserver(function () { colors(); ask(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { seen = en[0].isIntersecting; if (seen) { last = performance.now(); ask(); } }).observe(cv);
    } else { seen = true; ask(); }
  }

  /* ---------------- sample clip: video, 21-point hands, 3D view and movement tracks ----------------
     The clip (assets/media/carrots.mp4) and its hand data (assets/media/carrots.json) are an open
     reference sample from Humanola (CC BY 4.0), fetched only when the viewer nears the screen.
     Skeletons and the 3D view are drawn from the published keypoints, frame by frame. */
  var HAND_BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];
  var HAND_COL = { l: '#3F8FE8', r: '#E5544B' };

  function clipViewer() {
    var video = document.querySelector('video[data-clip]');
    var ui = document.querySelector('[data-clip-ui]');
    if (!video || !ui) return;
    var skel = document.querySelector('[data-clip-skel]');
    var view3d = document.querySelector('[data-clip-3d]');
    var playBtn = ui.querySelector('[data-clip-play]');
    var timeEl = ui.querySelector('[data-clip-time]');
    var head = ui.querySelector('[data-clip-head]');
    var hit = ui.querySelector('[data-clip-seek]');
    var rates = ui.querySelectorAll('[data-rate]');
    var D = null, dur = 0, raf = 0, asked = false, wanted = true;
    var yaw = -0.6, pitch = 0.5, dragging = false, lastX = 0, lastY = 0;

    function mmss(t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
    function frameAt() { return Math.max(0, Math.min(D.frames - 1, Math.floor((video.currentTime || 0) * D.fps))); }

    function fit(cv) {
      var r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      return dpr;
    }

    // 21 points per hand, drawn on the video
    function drawSkel(f) {
      if (!skel) return;
      fit(skel);
      var g = skel.getContext('2d'), sx = skel.width / D.w, sy = skel.height / D.h;
      g.clearRect(0, 0, skel.width, skel.height);
      ['l', 'r'].forEach(function (h) {
        var k = D.k2[h][f];
        if (!k) return;
        g.strokeStyle = HAND_COL[h]; g.lineWidth = 2 * sx; g.lineCap = 'round';
        g.beginPath();
        HAND_BONES.forEach(function (b) { g.moveTo(k[2 * b[0]] * sx, k[2 * b[0] + 1] * sy); g.lineTo(k[2 * b[1]] * sx, k[2 * b[1] + 1] * sy); });
        g.stroke();
        for (var j = 0; j < 21; j++) {
          g.beginPath(); g.arc(k[2 * j] * sx, k[2 * j + 1] * sy, (j === 0 ? 3.4 : 2.4) * sx, 0, Math.PI * 2);
          g.fillStyle = j === 0 ? '#fff' : HAND_COL[h]; g.fill();
        }
      });
    }

    // the same hands in 3D (world frame, millimetres, up is -y), with recent wrist paths
    function draw3d(f) {
      if (!view3d) return;
      var dpr = fit(view3d), g = view3d.getContext('2d'), W = view3d.width, H = view3d.height;
      g.clearRect(0, 0, W, H);
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var scale = Math.min(W, H) / 400;
      function P(x, y, z) {
        var X = x * cy - z * sy, Z = x * sy + z * cy;          // turn about the vertical
        var Y = -y;                                             // world up is -y
        var Y2 = Y * cp + Z * sp;                               // seen from above: farther points sit higher
        return [W / 2 + X * scale, H * 0.56 - Y2 * scale];
      }
      // floor grid under the hands
      var floor = 140;
      g.strokeStyle = 'rgba(140,143,148,.28)'; g.lineWidth = dpr;
      g.beginPath();
      for (var i = -240; i <= 240; i += 60) {
        var a = P(i, floor, -240), b = P(i, floor, 240); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
        a = P(-240, floor, i); b = P(240, floor, i); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]);
      }
      g.stroke();
      // axes: x red, y green, z blue (from the floor's corner)
      [[[60, 0, 0], '#E5544B', 'x'], [[0, -60, 0], '#4CAF7D', 'y'], [[0, 0, 60], '#3F8FE8', 'z']].forEach(function (ax) {
        var o = P(-240, floor, -240), e = P(-240 + ax[0][0], floor + ax[0][1], -240 + ax[0][2]);
        g.strokeStyle = ax[1]; g.lineWidth = 1.5 * dpr; g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(e[0], e[1]); g.stroke();
        g.fillStyle = ax[1]; g.font = (10 * dpr) + 'px JetBrains Mono, monospace'; g.fillText(ax[2], e[0] + 3 * dpr, e[1]);
      });
      ['l', 'r'].forEach(function (h) {
        // wrist path over the last second and a half
        g.strokeStyle = HAND_COL[h]; g.globalAlpha = 0.45; g.lineWidth = 1.2 * dpr; g.beginPath();
        var started = false;
        for (var t = Math.max(0, f - 45); t <= f; t++) {
          var kk = D.k3[h][t];
          if (!kk) { started = false; continue; }
          var p = P(kk[0], kk[1], kk[2]);
          if (started) g.lineTo(p[0], p[1]); else { g.moveTo(p[0], p[1]); started = true; }
        }
        g.stroke(); g.globalAlpha = 1;
        var k = D.k3[h][f];
        if (!k) return;
        var pts = [];
        for (var j = 0; j < 21; j++) pts.push(P(k[3 * j], k[3 * j + 1], k[3 * j + 2]));
        g.strokeStyle = HAND_COL[h]; g.lineWidth = 2 * dpr; g.lineCap = 'round'; g.beginPath();
        HAND_BONES.forEach(function (b) { g.moveTo(pts[b[0]][0], pts[b[0]][1]); g.lineTo(pts[b[1]][0], pts[b[1]][1]); });
        g.stroke();
        pts.forEach(function (p, j) { g.beginPath(); g.arc(p[0], p[1], (j === 0 ? 3.2 : 2) * dpr, 0, Math.PI * 2); g.fillStyle = j === 0 ? '#fff' : HAND_COL[h]; g.fill(); });
      });
    }

    function paint() {
      if (!D) return;
      var f = frameAt();
      drawSkel(f); draw3d(f);
      var t = video.currentTime || 0;
      if (dur) head.style.left = Math.min(100, t / dur * 100) + '%';
      timeEl.textContent = mmss(t) + ' / ' + mmss(dur);
    }
    function tick() { raf = 0; paint(); if (!video.paused) raf = requestAnimationFrame(tick); }
    function label() { playBtn.textContent = video.paused ? 'Play' : 'Pause'; }

    function build(d) {
      D = d; dur = d.dur;
      // start the 3D view from behind the wearer: left hand on the left, as in the video
      var dx = 0, dz = 0;
      for (var q = 0; q < d.frames; q++) { var L = d.k3.l[q], R = d.k3.r[q]; if (L && R) { dx += R[0] - L[0]; dz += R[2] - L[2]; } }
      yaw = Math.atan2(-dz, dx) - 0.35;
      ['left', 'right'].forEach(function (k) {
        var track = ui.querySelector('[data-track="' + k + '"]');
        d[k].forEach(function (s) {
          var el = document.createElement('i');
          el.className = 'tl-seg ' + (k === 'left' ? 'c-l' : 'c-r');
          el.style.left = (s[0] / dur * 100) + '%';
          el.style.width = Math.max(0.3, (s[1] - s[0]) / dur * 100) + '%';
          el.style.opacity = (0.4 + 0.6 * s[2]).toFixed(2);
          track.appendChild(el);
        });
      });
      var n = d.motion.length, path = '';
      for (var i = 0; i < n; i++) { var a = Math.max(1, d.motion[i] * 0.46); path += 'M' + (i + 0.5) + ' ' + (50 - a).toFixed(1) + 'V' + (50 + a).toFixed(1); }
      ui.querySelector('[data-track="motion"]').innerHTML = '<svg viewBox="0 0 ' + n + ' 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + path + '" stroke="#6B6E73" stroke-width="0.8" fill="none"/></svg>';
      video.src = video.dataset.clip;
      video.addEventListener('play', function () { label(); if (!raf) raf = requestAnimationFrame(tick); });
      video.addEventListener('pause', function () { label(); paint(); });
      video.addEventListener('seeked', paint);
      video.addEventListener('loadeddata', paint);
      window.addEventListener('resize', paint);
      if (wanted && !reduced) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
      label(); paint();
    }

    if (view3d) {
      view3d.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; lastY = e.clientY; view3d.setPointerCapture(e.pointerId); });
      view3d.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        yaw += (e.clientX - lastX) * 0.01; pitch = Math.max(-0.2, Math.min(1.4, pitch + (e.clientY - lastY) * 0.01));
        lastX = e.clientX; lastY = e.clientY; paint();
      });
      view3d.addEventListener('pointerup', function () { dragging = false; });
      view3d.addEventListener('pointercancel', function () { dragging = false; });
    }

    function seek(e) {
      if (!dur) return;
      var r = hit.getBoundingClientRect();
      video.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * dur;
      paint();
    }
    hit.addEventListener('pointerdown', function (e) { hit.setPointerCapture(e.pointerId); seek(e); });
    hit.addEventListener('pointermove', function (e) { if (e.buttons) seek(e); });
    playBtn.addEventListener('click', function () {
      if (!video.src) return;
      if (video.paused) { wanted = true; video.play(); } else { wanted = false; video.pause(); }
    });
    rates.forEach(function (b) {
      b.addEventListener('click', function () {
        video.playbackRate = parseFloat(b.dataset.rate);
        rates.forEach(function (o) { o.classList.toggle('on', o === b); });
      });
    });

    function fetchClip() {
      if (asked) return;
      asked = true;
      fetch(video.dataset.clipData).then(function (r) { return r.json(); }).then(build).catch(function () {});
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        var vis = en[0].isIntersecting;
        if (vis) fetchClip();
        if (!video.src) return;
        if (vis && wanted && !reduced) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }
        if (!vis) video.pause();
      }, { rootMargin: '300px' }).observe(video);
    } else fetchClip();
  }

  /* ---------------- de-identification page: the sample record ----------------
     Each identifier in the thread holds its stand-in as its text and its raw value in data-raw.
     With the script on, the record arrives raw and is de-identified once as it scrolls into view;
     after that the two buttons switch it by hand. */
  function deidSample() {
    var host = document.querySelector('[data-di-sample]');
    if (!host) return;
    var ids = [].slice.call(host.querySelectorAll('.di-id'));
    var radios = [].slice.call(document.querySelectorAll('input[name="di_view"]'));
    var GLYPHS = '█▓▒░/_#0123456789ABCDEF';
    var timers = [];
    ids.forEach(function (el) { el.dataset.clean = el.textContent; });
    function stop() {
      timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
      timers = [];
      ids.forEach(function (el) { el.classList.remove('is-busy'); });
    }
    function show(state, animate) {
      stop();
      host.dataset.state = state;
      radios.forEach(function (r) { r.checked = r.value === state; });
      ids.forEach(function (el, i) {
        var target = state === 'raw' ? el.dataset.raw : el.dataset.clean;
        if (!animate || reduced) { el.textContent = target; return; }
        el.classList.add('is-busy');
        timers.push(setTimeout(function () {
          var n = 0;
          var iv = setInterval(function () {
            if (++n > 7) { clearInterval(iv); el.textContent = target; el.classList.remove('is-busy'); return; }
            var s = '';
            for (var k = 0; k < target.length; k++) s += GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
            el.textContent = s;
          }, 45);
          timers.push(iv);
        }, i * 35));
      });
    }
    radios.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) show(r.value, true); }); });
    if (reduced || !('IntersectionObserver' in window)) return;
    show('raw', false);
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      timers.push(setTimeout(function () { show('clean', true); }, 900));
    }, { threshold: 0.5 });
    io.observe(host);
  }

  function init() {
    header();
    drawFigures(); wireForms(); fillEmail(); cardGlow(); paintToggle(); pixelFill(); heroPixels(); globe(); clipViewer(); deidSample();
    var c = document.querySelector('canvas.points');
    if (c) pointCloud(c);
    horizons();
    heroIntro();
    builder();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
