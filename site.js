(function () {
  var WA = '919727544777';
  var MAIL_TO = 'info@jmd-entp.com', MAIL_CC = 'shah@jmd-entp.com';
  function wa(t) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t); }
  function mail(subject, body) { return 'mailto:' + MAIL_TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body.replace(/\n/g, '\r\n')); }
  var tt; function toast(m) { var el = document.getElementById('toast'); if (!el) return; el.textContent = m; el.hidden = false; clearTimeout(tt); tt = setTimeout(function () { el.hidden = true; }, 3200); }

  // ---- price list (saved in this browser) ----
  function load() { try { return JSON.parse(localStorage.getItem('jmd_list') || '[]'); } catch (e) { return []; } }
  function save(l) { try { localStorage.setItem('jmd_list', JSON.stringify(l)); } catch (e) {} }
  var list = load();
  function has(s) { return list.some(function (x) { return x.s === s; }); }
  function paint() {
    document.querySelectorAll('[data-add]').forEach(function (b) {
      var on = has(b.dataset.add), small = b.dataset.small;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? (small ? 'On your list' : 'On your price list ✓') : (small ? 'Add to list' : 'Add to price list');
      if (small) { b.style.borderColor = on ? '#323c87' : '#dfe2e6'; b.style.background = on ? '#eef2ff' : '#fff'; b.style.color = on ? '#323c87' : '#0b0f14'; }
    });
    var bar = document.getElementById('listbar');
    if (bar) {
      bar.hidden = !list.length;
      document.getElementById('listcount').textContent = list.length + (list.length === 1 ? ' product on your list.' : ' products on your list.');
      document.getElementById('listmail').href = mail('Price list request', 'Hello JMD, please send prices for:\n' + list.map(function (x) { return '- ' + x.n; }).join('\n'));
    }
    var ta = document.querySelector('form textarea');
    if (ta && list.length && !ta.dataset.touched && location.pathname.indexOf('/price-list') === 0) {
      ta.value = 'Products on my list:\n' + list.map(function (x) { return '- ' + x.n; }).join('\n');
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]');
    if (b) {
      var s = b.dataset.add;
      if (has(s)) list = list.filter(function (x) { return x.s !== s; });
      else { list.push({ s: s, n: b.dataset.name }); toast(b.dataset.name + ' added. Get prices from the list bar or the price list page.'); }
      save(list); paint(); return;
    }
    var a = e.target.closest('a');
    if (a && (a.getAttribute('href') || '').charAt(0) === '#' && a.getAttribute('href').length > 1) {
      var el = document.getElementById(a.getAttribute('href').slice(1));
      if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    }
  });
  document.addEventListener('input', function (e) { if (e.target.tagName === 'TEXTAREA') e.target.dataset.touched = '1'; });

  // ---- forms: email to the export desk and WhatsApp, both (client, 4 Dec 2026: many buyers prefer WhatsApp) ----
  function labelOf(el) {
    var l = el.closest('label'); if (!l) return el.name || el.placeholder || 'Field';
    var t = ''; l.childNodes.forEach(function (n) { if (n.nodeType === 3) t += n.textContent; });
    t = t.trim() || (l.querySelector('span') || {}).textContent || 'Field';
    return t.replace(/\(optional\)/i, '').trim();
  }
  document.addEventListener('submit', function (e) {
    var f = e.target; e.preventDefault();
    var lines = [], picks = [], data = {};
    f.querySelectorAll('input, select, textarea').forEach(function (el) {
      if (el.type === 'submit' || el.type === 'button') return;
      if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked) picks.push(labelOf(el)); return; }
      var v = (el.value || '').trim(); if (!v) return;
      var k = labelOf(el); lines.push(k + ': ' + v); data[k] = v;
    });
    if (picks.length) { lines.push('Interested in: ' + picks.join(', ')); data['Interested in'] = picks.join(', '); }
    if (list.length && !f.querySelector('textarea')) { var lt = list.map(function (x) { return x.n; }).join(', '); lines.push('My list: ' + lt); data['My list'] = lt; }
    if (!lines.length) { toast('Please fill in the form first.'); return; }
    // WhatsApp opens straight away (inside the click, so browsers allow it); the email goes in the background.
    var msg = 'Hello JMD, I would like a price list.\n\n' + lines.join('\n') + '\n\nSent from ' + location.pathname;
    window.open(wa(msg), '_blank', 'noopener');
    if (data.Email) data._replyto = data.Email;
    data._subject = 'Price list request from the website';
    data._cc = MAIL_CC; data._template = 'table'; data._captcha = 'false'; data.Page = location.href;
    function failed() { toast('The email did not send, but your request is open in WhatsApp. You can also email info@jmd-entp.com.'); }
    fetch('https://formsubmit.co/ajax/' + MAIL_TO, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) {
        if (!r.ok) { failed(); return; }
        toast('Thank you. Your request was emailed to the export desk and opened in WhatsApp.');
        f.reset(); paint();
      })
      .catch(failed);
  });

  // ---- floating WhatsApp button on brand and category pages (client, 10 Dec 2026: buyers prefer WhatsApp) ----
  // Product pages carry their own WhatsApp button (.wa-inline), so they are skipped.
  if (/^\/(products|brands)\//.test(location.pathname) && !document.querySelector('.wa-inline')) {
    var h1 = document.querySelector('h1'), what = h1 ? h1.textContent.trim() : 'your products';
    var fab = document.createElement('a');
    fab.href = wa('Hello JMD, I would like prices for ' + what + '.\n' + location.href.split('?')[0]);
    fab.target = '_blank'; fab.rel = 'noopener';
    fab.setAttribute('aria-label', 'WhatsApp the export desk');
    fab.textContent = 'WhatsApp us';
    fab.style.cssText = 'position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:55;' +
      'background:#25D366;color:#000;font:500 16px Inter,Arial,sans-serif;padding:14px 20px;border-radius:999px;' +
      'text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.18)';
    document.body.appendChild(fab);
  }

  // ---- products page: search, filters, sort ----
  var grid = document.getElementById('grid');
  if (grid) {
    var cards = [].slice.call(grid.children), q = document.getElementById('q'), sort = document.getElementById('sort');
    var total = cards.length;
    var params = new URLSearchParams(location.search);
    if (params.get('q') && q) q.value = params.get('q');
    ['cat', 'brand'].forEach(function (k) { var v = params.get(k); if (v) document.querySelectorAll('[data-f="' + k + '"]').forEach(function (c) { if (c.value === v) c.checked = true; }); });
    function apply() {
      var sel = { cat: [], brand: [], store: [] };
      document.querySelectorAll('[data-f]:checked').forEach(function (c) { sel[c.dataset.f].push(c.value); });
      var term = (q && q.value || '').toLowerCase().trim(), n = 0;
      cards.forEach(function (c) {
        var ok = (!sel.cat.length || sel.cat.indexOf(c.dataset.cat) > -1) && (!sel.brand.length || sel.brand.indexOf(c.dataset.brand) > -1) &&
          (!sel.store.length || sel.store.indexOf(c.dataset.store) > -1) && (!term || c.dataset.text.indexOf(term) > -1);
        c.hidden = !ok; if (ok) n++;
      });
      document.getElementById('count').textContent = 'Showing ' + n + ' of ' + total + ' products';
      document.getElementById('none').hidden = n > 0;
    }
    function order() {
      var k = sort.value;
      cards.slice().sort(function (a, b) {
        if (k === 'cat') return a.dataset.i - b.dataset.i;
        var x = k === 'brand' ? a.dataset.brand + a.dataset.text : a.dataset.text.replace(a.dataset.brand.toLowerCase(), '');
        var y = k === 'brand' ? b.dataset.brand + b.dataset.text : b.dataset.text.replace(b.dataset.brand.toLowerCase(), '');
        return x.localeCompare(y);
      }).forEach(function (c) { grid.appendChild(c); });
    }
    document.addEventListener('change', function (e) { if (e.target.dataset.f) apply(); if (e.target === sort) order(); });
    if (q) q.addEventListener('input', apply);
    apply();
  }
  paint();
})();
