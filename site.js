// Small behaviours for the website: the hero's menu bar demo, sparklines and the comparison finder.
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // A repeatable random walk, so every visit draws the same charts.
  var seeded = function (seed) {
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  };
  var walk = function (seed, n, drift) {
    var rnd = seeded(seed), v = 0, out = [];
    for (var i = 0; i < n; i++) { v += (rnd() - 0.5 + drift) * 1.6; out.push(v); }
    return out;
  };
  var path = function (pts, w, h) {
    var min = Math.min.apply(null, pts), max = Math.max.apply(null, pts), span = max - min || 1;
    return pts.map(function (p, i) {
      return (i ? 'L' : 'M') + (i * w / (pts.length - 1)).toFixed(1) + ' ' + (h - 2 - (p - min) / span * (h - 4)).toFixed(1);
    }).join(' ');
  };

  // ---- sparklines: <svg data-spark="seed,drift"> ------------------------------------------
  document.querySelectorAll('svg[data-spark]').forEach(function (svg) {
    var a = svg.getAttribute('data-spark').split(',');
    var big = svg.hasAttribute('data-big');
    var w = big ? 320 : 56, h = big ? 92 : 22;
    var pts = walk(+a[0], big ? 90 : 40, +a[1]);
    var up = pts[pts.length - 1] >= pts[0];
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.setAttribute('preserveAspectRatio', 'none');
    var color = svg.getAttribute('data-color') || (up ? '#5fdc86' : '#ff7a6e');
    var d = path(pts, w, h);
    svg.innerHTML = (big ? '<path d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + ' Z" fill="' + color + '" opacity=".14"/>' : '') +
      '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + (big ? 1.8 : 1.4) + '" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>';
  });

  // ---- hero demo ---------------------------------------------------------------------------
  // Prices tick, each change flashes, and the "updated" readout counts up between refreshes and
  // drops back to 0s when new prices arrive. The point: you can always see how fresh it is.
  var demo = document.querySelector('[data-demo]');
  if (demo && !reduce) {
    var fmt = function (v, d) { return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
    var tickers = Array.prototype.map.call(demo.querySelectorAll('[data-tk]'), function (el) {
      var a = el.getAttribute('data-tk').split(',');
      return { el: el, price: +a[0], prev: +a[1], dec: +a[2], step: +a[3], sym: el.getAttribute('data-sym') };
    });
    var rows = demo.querySelectorAll('[data-row]');
    var ages = demo.querySelectorAll('[data-age]');
    var age = 4;
    var rnd = seeded(42);
    var paint = function (t) {
      var ch = (t.price - t.prev) / t.prev * 100;
      var cls = ch >= 0 ? 'up' : 'down';
      var px = t.el.querySelector('.px'), pc = t.el.querySelector('.pc');
      if (px) px.textContent = fmt(t.price, t.dec);
      if (pc) { pc.textContent = (ch >= 0 ? '+' : '') + ch.toFixed(2) + '%'; pc.className = 'pc ' + cls; }
      rows.forEach(function (r) {
        if (r.getAttribute('data-row') !== t.sym) return;
        r.querySelector('.wl-px').textContent = fmt(t.price, t.dec);
        var b = r.querySelector('.wl-ch');
        b.textContent = (ch >= 0 ? '+' : '') + ch.toFixed(2) + '%'; b.className = 'wl-ch ' + cls;
      });
    };
    var refresh = function () {
      tickers.forEach(function (t) {
        var move = Math.round((rnd() - 0.48) * 4) * t.step;
        if (!move) return;
        t.price = Math.max(t.step, t.price + move);
        paint(t);
        t.el.classList.remove('flash-up', 'flash-down');
        void t.el.offsetWidth;
        t.el.classList.add(move > 0 ? 'flash-up' : 'flash-down');
        setTimeout(function () { t.el.classList.remove('flash-up', 'flash-down'); }, 380);
      });
      age = 0;
    };
    setInterval(function () {
      age++;
      if (age >= 5 + Math.floor(rnd() * 3)) refresh();
      ages.forEach(function (a) { a.textContent = age + 's'; });
    }, 1000);
  }

  // ---- comparison finder -------------------------------------------------------------------
  var finder = document.querySelector('[data-finder]');
  if (finder) {
    var input = finder.querySelector('input');
    var clear = finder.querySelector('button');
    var items = document.querySelectorAll('.vs-list a');
    var empty = document.querySelector('.vs-empty');
    var filter = function () {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      items.forEach(function (a) {
        var hit = !q || a.textContent.toLowerCase().indexOf(q) !== -1;
        a.hidden = !hit;
        if (hit) shown++;
      });
      if (empty) empty.style.display = shown ? 'none' : 'block';
    };
    input.addEventListener('input', filter);
    clear.addEventListener('click', function () { input.value = ''; filter(); input.focus(); });
  }
})();
