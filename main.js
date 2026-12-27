(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- toast ---------- */
  var toastEl = $('#toast'), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }

  /* ---------- nav: scrolled state, mobile menu, back-to-top ---------- */
  var nav = $('.nav'), toTop = $('.to-top'), burger = $('.burger'), menu = $('#menu');
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('scrolled', y > 10);
    toTop.classList.toggle('show', y > 900);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  function closeMenu() { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu'); }
  burger.addEventListener('click', function () {
    var open = !menu.classList.contains('open');
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* ---------- active nav link ---------- */
  /* active nav link is set per page in the HTML (multi-page site) */

  /* ---------- reveal on scroll ---------- */
  var reveals = $$('.reveal');
  // stagger siblings inside the same parent
  reveals.forEach(function (el) {
    var sibs = $$(':scope > .reveal', el.parentElement);
    var i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', Math.min(i, 6) * 0.07 + 's');
  });
  if ('IntersectionObserver' in window) {
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); revObs.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach(function (el) { revObs.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- spotlight on tiles ---------- */
  $$('.spot').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- service finder (data read from the package lists) ---------- */
  var starter = {}, growthItems = [];
  $$('.dept').forEach(function (d) {
    var dept = d.getAttribute('data-dept');
    var su = $('ul[data-plan="starter"]', d), gu = $('ul[data-plan="growth"]', d);
    if (su) {
      if (su.getAttribute('data-scope') === 'ask') starter['__ask__' + dept] = true;
      $$('li:not(.placeholder):not(.none)', su).forEach(function (li) { starter[li.textContent.trim().toLowerCase()] = dept; });
    }
    if (gu) $$('li', gu).forEach(function (li) { growthItems.push({ name: li.textContent.trim(), dept: dept }); });
  });

  /* department chips: highlight the one in view */
  var dlinks = $$('.dept-nav a');
  if ('IntersectionObserver' in window && dlinks.length) {
    var dObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        dlinks.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + en.target.id;
          a.classList.toggle('active', on);
          if (on && a.scrollIntoView && window.innerWidth < 860) a.parentElement.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' });
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('.dept').forEach(function (d) { dObs.observe(d); });
  }

  var q = $('#q'), results = $('#results'), countEl = $('#q-count'), emptyEl = $('#q-empty');
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function highlight(text, term) {
    if (!term) return esc(text);
    var i = text.toLowerCase().indexOf(term);
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + term.length)) + '</mark>' + esc(text.slice(i + term.length));
  }
  function render() {
    var term = q.value.trim().toLowerCase();
    var list = growthItems.filter(function (it) {
      return !term || it.name.toLowerCase().indexOf(term) > -1 || it.dept.toLowerCase().indexOf(term) > -1;
    });
    results.innerHTML = list.map(function (it, idx) {
      var inStarter = Object.prototype.hasOwnProperty.call(starter, it.name.toLowerCase());
      var cell = inStarter ? '<span class="yes" aria-label="Included">✓</span>'
        : starter['__ask__' + it.dept] ? '<span class="ask">Ask us</span>'
        : '<span class="no-mark" aria-label="Not included">—</span>';
      return '<li style="animation-delay:' + Math.min(idx, 12) * 18 + 'ms"><div>' + highlight(it.name, term) +
        '<small>' + esc(it.dept) + '</small></div>' + cell + '<span class="yes" aria-label="Included">✓</span></li>';
    }).join('');
    countEl.textContent = term ? list.length + ' found' : growthItems.length + ' services';
    emptyEl.hidden = list.length > 0;
  }
  if (q) {
    q.addEventListener('input', render);
    $$('.quick button').forEach(function (b) {
      b.addEventListener('click', function () { q.value = b.getAttribute('data-q'); render(); q.focus(); });
    });
    render();
  }

  /* ---------- contact.html?package=starter|growth pre-selects the package ---------- */
  var pk = (location.search.match(/[?&]package=(starter|growth)/) || [])[1];
  if (pk) {
    var pv = pk === 'starter' ? 'Starter ($500/year)' : 'Growth ($1000/year)';
    var pr = $('input[name="package"][value="' + pv + '"]');
    if (pr) pr.checked = true;
    var pm = $('#f-msg');
    if (pm && !pm.value) pm.value = 'I am interested in the ' + pv + ' package.';
  }

  /* ---------- "Choose" buttons pre-select the package in the form ---------- */
  $$('[data-pick]').forEach(function (a) {
    a.addEventListener('click', function () {
      var v = a.getAttribute('data-pick');
      var r = $('input[name="package"][value="' + v + '"]');
      if (r) r.checked = true;
      var msg = $('#f-msg');
      if (msg && !msg.value) msg.value = 'I am interested in the ' + v + ' package.';
    });
  });

  /* ---------- copy email ---------- */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-copy');
      var done = function () { toast('Email address copied'); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(v).then(done, function () { fallbackCopy(v); done(); });
      } else { fallbackCopy(v); done(); }
    });
  });
  function fallbackCopy(v) {
    var t = document.createElement('textarea'); t.value = v; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(t);
  }

  /* ---------- enquiry form → pre-filled email ---------- */
  var form = $('#enquiry'), note = $('#form-note');
  var rules = {
    name: function (v) { return v.trim().length >= 2 ? '' : 'Please enter your name.'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid email address.'; },
    message: function (v) { return v.trim().length >= 10 ? '' : 'Tell us a little more (at least 10 characters).'; }
  };
  function check(input) {
    var rule = rules[input.name]; if (!rule) return true;
    var msg = rule(input.value), field = input.closest('.field');
    field.classList.toggle('invalid', !!msg);
    $('.err', field).textContent = msg;
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  if (form) Object.keys(rules).forEach(function (n) {
    var el = form.elements[n];
    el.addEventListener('blur', function () { if (el.value) check(el); });
    el.addEventListener('input', function () { if (el.closest('.field').classList.contains('invalid')) check(el); });
  });
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true, first = null;
    Object.keys(rules).forEach(function (n) {
      var el = form.elements[n];
      if (!check(el)) { ok = false; first = first || el; }
    });
    if (!ok) { first.focus(); note.textContent = ''; return; }
    var f = form.elements;
    var pkg = (form.querySelector('input[name="package"]:checked') || {}).value || 'Not sure yet';
    var subject = 'Package enquiry: ' + pkg + (f.business.value.trim() ? ' (' + f.business.value.trim() + ')' : '');
    var body = 'Name: ' + f.name.value.trim() + '\nEmail: ' + f.email.value.trim() +
      (f.business.value.trim() ? '\nBusiness: ' + f.business.value.trim() : '') +
      '\nPackage: ' + pkg + '\n\n' + f.message.value.trim();
    window.location.href = 'mailto:tenebasofttech@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    note.textContent = 'Your email app should open with the message ready. If it doesn\'t, email tenebasofttech@gmail.com directly.';
  });

  /* ---------- statement: words light up with scroll ---------- */
  var st = $('#statement');
  if (st) {
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var sp = document.createElement('span'); sp.className = 'w'; sp.textContent = part; frag.appendChild(sp);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) { wrap(n); }
      });
    })(st);
    var words = $$('.w', st);
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var paint = function () {
      var r = st.getBoundingClientRect(), vh = window.innerHeight;
      var prog = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
      var n = Math.round(prog * words.length);
      words.forEach(function (w, i) { w.classList.toggle('on', i < n); });
    };
    window.addEventListener('scroll', paint, { passive: true });
    window.addEventListener('resize', paint);
    paint();
  }

  /* ---------- hero counters ---------- */
  (function () {
    var nums = $$('[data-count]');
    if (!nums.length || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var el = e.target, end = parseInt(el.getAttribute('data-count'), 10), t0 = null;
        function step(t) {
          if (!t0) t0 = t;
          var p = Math.min((t - t0) / 1100, 1), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(end * eased);
          if (p < 1) requestAnimationFrame(step); else el.textContent = end;
        }
        el.textContent = '0';
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (n) { io.observe(n); });
  })();

  /* ---------- billing toggle ---------- */
  (function () {
    var btns = $$('.bill-toggle button');
    if (!btns.length) return;
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var mode = b.getAttribute('data-bill');
        btns.forEach(function (o) { var on = o === b; o.classList.toggle('on', on); o.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        $$('.price[data-y]').forEach(function (p) {
          p.innerHTML = mode === 'm'
            ? p.getAttribute('data-m') + '<small>/month, billed yearly</small>'
            : p.getAttribute('data-y') + '<small>/year</small>';
        });
      });
    });
  })();

  /* ---------- package recommender quiz ---------- */
  (function () {
    var form = $('#quiz-form');
    if (!form) return;
    var steps = $$('.q', form), cur = 0, total = steps.length;
    var bar = $('#q-bar'), stepTxt = $('#q-step'), back = $('#q-back'), next = $('#q-next');
    var result = $('#q-result'), nav = $('#q-nav'), rName = $('#r-name');
    rName.setAttribute('tabindex', '-1');
    function answered(i) { return !!steps[i].querySelector('input:checked'); }
    function show(i) {
      cur = i;
      steps.forEach(function (s, k) { s.hidden = k !== i; });
      result.hidden = true; nav.hidden = false;
      stepTxt.textContent = 'Question ' + (i + 1) + ' of ' + total;
      bar.style.width = (i / total * 100) + '%';
      back.disabled = i === 0;
      next.disabled = !answered(i);
      next.textContent = i === total - 1 ? 'See my package' : 'Next';
    }
    function finish() {
      var reasons = [];
      form.querySelectorAll('input:checked').forEach(function (p) { if (p.hasAttribute('data-growth')) reasons.push(p.value); });
      var growth = reasons.length > 0;
      steps.forEach(function (s) { s.hidden = true; });
      nav.hidden = true; result.hidden = false;
      bar.style.width = '100%';
      stepTxt.textContent = 'Done';
      rName.textContent = growth ? 'Growth package, $1000 a year' : 'Starter package, $500 a year';
      var why = $('#r-why');
      why.textContent = '';
      if (growth) {
        why.appendChild(document.createTextNode('Some of your answers are only included in Growth:'));
        var ul = document.createElement('ul');
        reasons.forEach(function (r) { var li = document.createElement('li'); li.textContent = r; ul.appendChild(li); });
        why.appendChild(ul);
      } else {
        why.textContent = 'Everything you picked is covered by Starter: design, video ads, research, Facebook, Instagram and TikTok management, Meta and Google Display ads, and web development.';
      }
      var link = $('#r-link');
      link.href = 'contact.html?package=' + (growth ? 'growth' : 'starter');
      link.textContent = 'Ask about ' + (growth ? 'Growth' : 'Starter');
      rName.focus();
    }
    form.addEventListener('change', function () { next.disabled = !answered(cur); });
    next.addEventListener('click', function () {
      if (!answered(cur)) return;
      if (cur < total - 1) { show(cur + 1); var f = steps[cur].querySelector('input'); if (f) f.focus(); } else finish();
    });
    back.addEventListener('click', function () { if (cur > 0) show(cur - 1); });
    $('#q-restart').addEventListener('click', function () { form.reset(); show(0); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    show(0);
  })();

  /* ================= motion layer ================= */
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* scroll progress bar */
  (function () {
    var bar = document.createElement('div');
    bar.className = 'scroll-bar'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    var tick = false;
    function paint() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
      tick = false;
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(paint); } }, { passive: true });
    paint();
  })();

  if (!calm) {
    /* hero headline: words rise one after another */
    (function () {
      var h1 = $('.hero h1');
      if (!h1) return;
      var n = 0;
      (function split(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var frag = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach(function (part) {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              var o = document.createElement('span'); o.className = 'wr';
              var i = document.createElement('span'); i.textContent = part;
              i.style.animationDelay = (0.15 + n++ * 0.07) + 's';
              o.appendChild(i); frag.appendChild(o);
            });
            c.parentNode.replaceChild(frag, c);
          } else if (c.nodeType === 1) { split(c); }
        });
      })(h1);
      h1.classList.remove('reveal'); h1.classList.add('words');
    })();

    /* page entrance hooks */
    document.documentElement.classList.add('motion');
    window.addEventListener('load', function () { document.body.classList.add('loaded'); });
    setTimeout(function () { document.body.classList.add('loaded'); }, 1200);

    /* photo wipe reveal */
    (function () {
      var pics = $$('.aud figure, .work-card, .why-fig, .svc-fig, .contact-photo, .tile-img, .dthumb');
      if (!pics.length || !('IntersectionObserver' in window)) return;
      pics.forEach(function (p) { p.classList.add('wipe'); });
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('wiped'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
      pics.forEach(function (p) { io.observe(p); });
    })();

    /* eyebrow rule grows in */
    (function () {
      var eb = $$('.eyebrow');
      if (!('IntersectionObserver' in window)) return;
      eb.forEach(function (e) { e.classList.add('eb'); });
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.5 });
      eb.forEach(function (e) { io.observe(e); });
    })();

    /* gentle parallax (uses `translate`, so it never fights transform animations) */
    (function () {
      var items = [
        ['.hero-disc', -0.08], ['.hero-chip', -0.16], ['.hero-art .fc2', -0.12], ['.hero-art .fc1', 0.06],
        ['.why-badge', -0.1], ['.ph-art img', -0.07]
      ].reduce(function (acc, it) { $$(it[0]).forEach(function (el) { acc.push([el, it[1]]); }); return acc; }, []);
      if (!items.length) return;
      var tick = false;
      function paint() {
        var vh = window.innerHeight;
        items.forEach(function (it) {
          var r = it[0].getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) return;
          var off = (r.top + r.height / 2 - vh / 2) * it[1];
          it[0].style.translate = '0 ' + off.toFixed(1) + 'px';
        });
        tick = false;
      }
      window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(paint); } }, { passive: true });
      window.addEventListener('resize', paint);
      paint();
    })();

    /* card tilt on pointer (desktop pointers only) */
    (function () {
      if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
      $$('.plan, .quiz, .float-card').forEach(function (card) {
        card.classList.add('tilt');
        card.addEventListener('pointermove', function (e) {
          var r = card.getBoundingClientRect();
          var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          card.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
          card.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
        });
        card.addEventListener('pointerleave', function () { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
      });
    })();

    /* price flip when the billing toggle changes */
    $$('.bill-toggle button').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.price[data-y]').forEach(function (p) { p.classList.remove('flip'); void p.offsetWidth; p.classList.add('flip'); });
      });
    });

    /* soft fade between pages */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
      var href = a.getAttribute('href');
      if (!/^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(href)) return; // whole-page internal links only
      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(function () { window.location.href = href; }, 220);
    });
    window.addEventListener('pageshow', function () { document.body.classList.remove('leaving'); });
  }

  /* ---------- quick enquiry slide-over ---------- */
  (function () {
    var btn = $('.qe-btn'), panel = $('#qe-panel'), scrim = $('.qe-scrim');
    if (!btn || !panel) return;
    var closeBtn = panel.querySelector('.qe-close'), err = panel.querySelector('.qe-err'), lastFocus = null;
    var emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); };
    function open() {
      lastFocus = document.activeElement;
      panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false');
      scrim.hidden = false; requestAnimationFrame(function () { scrim.classList.add('on'); });
      btn.setAttribute('aria-expanded', 'true');
      setTimeout(function () { $('#qe-name').focus(); }, 60);
    }
    function close() {
      panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true');
      scrim.classList.remove('on'); setTimeout(function () { scrim.hidden = true; }, 250);
      btn.setAttribute('aria-expanded', 'false');
      if (lastFocus) lastFocus.focus();
    }
    btn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    scrim.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
    $('#qe-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#qe-name').value.trim(), email = $('#qe-email').value.trim(),
          pkg = $('#qe-pkg').value, msg = $('#qe-msg').value.trim();
      if (!name) { err.textContent = 'Please add your name.'; return; }
      if (!emailOk(email)) { err.textContent = 'Please enter a valid email address.'; return; }
      if (!msg) { err.textContent = 'Please write a short message.'; return; }
      err.textContent = '';
      var body = msg + '\n\nPackage: ' + pkg + '\nName: ' + name + '\nEmail: ' + email;
      window.location.href = 'mailto:tenebasofttech@gmail.com?subject=' + encodeURIComponent('Quick enquiry from ' + name) + '&body=' + encodeURIComponent(body);
      toast('Opening your email app');
    });
  })();
})();
