/* POV Labs — data catalogue (standalone, not part of the official site)
   Everything in CATALOGUE is public: anyone can read this file. Keep prices, supplier names,
   device model names and recording locations out of it. Hours are totals across all sources,
   never per source or per device, and they are indicative (see the internal "Data Catalogue v2"). */
(function () {
  'use strict';

  /* Requests go to FORM_ENDPOINT (FormSubmit, a form-to-email service); the address at the end is
     the inbox. Clear it to fall back to opening a pre-filled email to CONTACT_EMAIL. */
  var CONFIG = {
    CONTACT_EMAIL: 'hi@pov-labs.com',
    FORM_ENDPOINT: 'https://formsubmit.co/ajax/hi@novocollective.org'
  };

  var CATALOGUE = {
    stats: [
      ['270,000+ h', 'egocentric video in the library'],
      ['22', 'industries'],
      ['157', 'continuous tasks'],
      ['3', 'countries with capture sites'],
      ['10,000 h', 'a month at full scale, captured to order']
    ],

    // nine setting groups; the industries in each are listed in small type
    settings: [
      { id: 'SET-MAKE', name: 'Manufacturing', items: 'Phone accessories and plastics · electronics and lighting · garments and textiles · footwear, toys and household goods · metal fabrication' },
      { id: 'SET-CRAFT', name: 'Workshops and crafts', items: 'Woodworking and stone carving · paper, knitting and embroidery · print shops and packaging' },
      { id: 'SET-REPAIR', name: 'Repair', items: 'Automotive and body work · phone, appliance and electromechanical · shoe, leather and umbrella' },
      { id: 'SET-RETAIL', name: 'Retail', items: 'Supermarket, convenience and pharmacy · fresh food counters · florists and paint stores' },
      { id: 'SET-FOOD', name: 'Food', items: 'Commercial kitchens · food prep and portioning · street food and bakeries' },
      { id: 'SET-LOG', name: 'Logistics', items: 'Parcel sorting and courier stations · e-commerce picking and packing · last-mile delivery' },
      { id: 'SET-SERVICE', name: 'Services', items: 'Hair and beauty · hotel and office cleaning' },
      { id: 'SET-FIELD', name: 'Field and site work', items: 'Farming and tea picking · construction and fit-out · utilities maintenance' },
      { id: 'SET-HOME', name: 'Household', items: 'Laundry and cleaning · home kitchen' }
    ],

    // four setups only; everything else is a stream or label on top of them
    setups: [
      { id: 'SETUP-STEREO', name: 'Stereo, head-mounted', hours: '140,000+ h', note: '1080p to 1200p per camera, 30 to 60 fps, 112° to 190° field of view' },
      { id: 'SETUP-MONO', name: 'Monocular, head-mounted', hours: '~130,000 h', note: 'Single camera' },
      { id: 'SETUP-WRIST', name: 'Stereo with wrist sensors', hours: '~20,000 h', note: 'Wrist sEMG and IMU, hand joints' },
      { id: 'SETUP-DEPTH', name: 'Depth', hours: 'to order', note: 'LiDAR or RGB-D, with 3D hand joints' }
    ],

    streams: ['IMU up to 1 kHz', '3D hand pose', 'Wrist pose', 'Head trajectory', '60 fps', 'Task segmentation', 'Action labels', 'De-identification'],
    formats: ['HDF5', 'LeRobot v3', 'MCAP', 'Cosmos', 'Your schema'],

    ways: [
      { id: 'WAY-LIB', name: 'From the library', line: 'Existing footage, filtered to your spec.' },
      { id: 'WAY-CUSTOM', name: 'Capture to order', line: 'Your tasks, captured in parallel on 150–200 devices, up to 10,000 h a month. Your devices or ours. Paid pilot first.' },
      // no country names on this page: the client names the region in the form
      { id: 'WAY-REGION', name: 'Capture in your region', line: 'Sites running in 3 countries today. Other countries scoped per project.' }
    ]
  };

  /* ---------------- render ---------------- */
  var picked = {};                 // id -> label
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function addBtn(id, label) {
    return '<button type="button" class="cat-add" data-pick="' + id + '" data-label="' + esc(label) + '" aria-pressed="false"><span class="on">Added</span><span class="off">Add</span></button>';
  }
  function line(id, name, right, sub) {
    return '<li class="menu-item"><div class="menu-row"><b>' + esc(name) + '</b><i aria-hidden="true"></i>' +
      (right ? '<span class="menu-v">' + esc(right) + '</span>' : '') + addBtn(id, name) + '</div>' +
      (sub ? '<span class="menu-sub">' + esc(sub) + '</span>' : '') + '</li>';
  }

  function render() {
    var c = CATALOGUE;
    $('[data-cat-stats]').innerHTML = c.stats.map(function (s) { return '<div><b>' + s[0] + '</b><span>' + s[1] + '</span></div>'; }).join('');
    $('[data-cat-settings]').innerHTML = c.settings.map(function (x) { return line(x.id, x.name, '', x.items); }).join('');
    $('[data-cat-setups]').innerHTML = c.setups.map(function (x) { return line(x.id, x.name, x.hours, x.note); }).join('');
    $('[data-cat-streams]').innerHTML = c.streams.map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('');
    $('[data-cat-formats]').innerHTML = c.formats.map(function (x) { return '<span class="chip">' + esc(x) + '</span>'; }).join('');
    $('[data-cat-ways]').innerHTML = c.ways.map(function (x) { return line(x.id, x.name, '', x.line); }).join('');
  }

  /* ---------------- selection ---------------- */
  function paintPicked() {
    var ids = Object.keys(picked);
    var box = $('[data-cat-picked]');
    box.innerHTML = ids.length
      ? ids.map(function (id) { return '<li><span>' + esc(picked[id]) + '</span><button type="button" data-unpick="' + id + '" aria-label="Remove ' + esc(picked[id]) + '">×</button></li>'; }).join('')
      : '<li class="none">Nothing added yet. Add settings, setups or a way to work from the menu above, or just describe what you need below.</li>';
    document.querySelectorAll('[data-pick]').forEach(function (b) {
      var on = !!picked[b.dataset.pick];
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('is-on', on);
    });
    var n = $('[data-cat-count]');
    if (n) { n.textContent = ids.length ? String(ids.length) : ''; n.hidden = !ids.length; }
  }

  /* ---------------- send ---------------- */
  var FREE_MAIL = /@(gmail|googlemail|yahoo|hotmail|outlook|live|icloud|me|aol|proton|protonmail|qq|163|126|foxmail|sina)\./i;

  function wireForm() {
    var form = document.getElementById('cat-form');
    var status = form.querySelector('.form-status');
    var email = document.getElementById('c-email');
    var hint = $('[data-email-hint]');
    function show(m) { status.textContent = m; status.classList.add('show'); }
    email.addEventListener('input', function () { hint.hidden = !FREE_MAIL.test(email.value); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var d = {};
      new FormData(form).forEach(function (v, k) { d[k] = d[k] ? d[k] + ', ' + v : String(v).trim(); });
      var ids = Object.keys(picked);
      var ref = '';
      try { ref = new URLSearchParams(location.search).get('ref') || ''; } catch (err) {}
      var fields = {
        'Name': d.name || '—',
        'Company': d.company || '—',
        'Role': d.role || '—',
        'Work email': d.email,
        'Added from the menu': ids.length ? ids.map(function (id) { return id + ' · ' + picked[id]; }).join('\n') : '—',
        'What they need': d.task || '—',
        'Hours needed': d.hours || '—',
        'Rights': d.rights || '—',
        'Region for capture': d.region || '—',
        'Timeline': d.timeline || '—',
        'Sample pack': d.samples ? 'Yes, please send' : '—',
        'Link reference': ref || '—'
      };
      var subject = 'Catalogue request · ' + (d.company || d.email);
      if (CONFIG.FORM_ENDPOINT) {
        show('Sending…');
        sendForm(subject, d.email, fields, form.querySelector('[type="submit"]'))
          .then(function () {
            show('Sent. We will reply to ' + d.email + ' with availability, samples and a quote.');
            form.reset(); picked = {}; paintPicked();
          })
          .catch(function () { show('That did not send. Please email ' + CONFIG.CONTACT_EMAIL + ' instead.'); });
        return;
      }
      var body = Object.keys(fields).map(function (k) { return k + ': ' + fields[k]; }).join('\n');
      window.location.href = 'mailto:' + CONFIG.CONTACT_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      show('Your email app should open with the request filled in.');
    });
  }

  function sendForm(subject, replyTo, fields, button) {
    var payload = { _subject: subject, _template: 'table', _captcha: 'false', _replyto: replyTo };
    Object.keys(fields).forEach(function (k) { payload[k] = fields[k]; });
    if (button) button.disabled = true;
    return fetch(CONFIG.FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok || String(j.success) === 'false') throw new Error(j.message || r.status);
        });
      })
      .then(function () { if (button) button.disabled = false; }, function (err) { if (button) button.disabled = false; throw err; });
  }

  /* ---------------- page chrome: theme toggle, header pill, email links ---------------- */
  function chrome() {
    var root = document.documentElement;
    function paint() {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      document.querySelectorAll('[data-theme-toggle]').forEach(function (b) { b.setAttribute('aria-label', 'Switch to ' + next + ' mode'); });
    }
    document.addEventListener('click', function (e) {
      if (!e.target.closest('[data-theme-toggle]')) return;
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('pov-theme', next); } catch (err) {}
      paint();
    });
    paint();
    var head = document.querySelector('[data-head]');
    if (head) {
      var on = false;
      var check = function () { var n = window.scrollY > 60; if (n !== on) { on = n; head.classList.toggle('scrolled', on); } };
      window.addEventListener('scroll', check, { passive: true }); check();
    }
    document.querySelectorAll('[data-email]').forEach(function (el) {
      el.textContent = CONFIG.CONTACT_EMAIL;
      if (el.tagName === 'A') el.href = 'mailto:' + CONFIG.CONTACT_EMAIL;
    });
  }

  function init() {
    chrome(); render(); paintPicked(); wireForm();
    document.addEventListener('click', function (e) {
      var add = e.target.closest('[data-pick]');
      if (add) {
        var id = add.dataset.pick;
        if (picked[id]) delete picked[id]; else picked[id] = add.dataset.label;
        paintPicked(); return;
      }
      var rm = e.target.closest('[data-unpick]');
      if (rm) { delete picked[rm.dataset.unpick]; paintPicked(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
