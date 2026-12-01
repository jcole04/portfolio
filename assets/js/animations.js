/* Animation layer for the portfolio (vanilla JS, no libraries).
   Adds classes to the existing markup, so the layout stays the same and
   everything still shows if this file fails to load. */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var hasIO = 'IntersectionObserver' in window;

  function $all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  /* ---------- scroll progress bar */
  var bar = document.createElement('div');
  bar.className = 'ani-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  /* ---------- hero entrance, shine on name, typed role line */
  var heroText = document.querySelector('.st-hero-text');
  if (heroText && !reduce) {
    heroText.classList.add('ani-hero');
    Array.prototype.forEach.call(heroText.children, function (el, i) {
      el.style.setProperty('--hi', i);
    });
    $all('.fw-stack li', heroText).forEach(function (li, i) {
      li.style.setProperty('--ci', i);
    });
  }
  var name = document.querySelector('.st-hero-text h1 span');
  if (name) name.classList.add('ani-shine');

  var role = document.querySelector('.fw-hero-role');
  if (role && !reduce) {
    var phrases = [
      'Senior Web Developer',
      'WordPress & Elementor Developer',
      'PHP & JavaScript',
      'WooCommerce & Technical SEO'
    ];
    var full = role.textContent.replace(/\s+/g, ' ').trim();
    role.innerHTML = '<span class="sr-only"></span><span class="ani-typed" aria-hidden="true"></span>';
    role.firstChild.textContent = full;
    var typed = role.lastChild;
    var p = 0, c = 0, deleting = false;
    var tick = function () {
      var word = phrases[p];
      if (!deleting) {
        c++;
        typed.textContent = word.slice(0, c);
        if (c === word.length) {
          deleting = true;
          return setTimeout(tick, 1800);
        }
        return setTimeout(tick, 55);
      }
      c--;
      typed.textContent = word.slice(0, c);
      if (c === 0) {
        deleting = false;
        p = (p + 1) % phrases.length;
        return setTimeout(tick, 300);
      }
      setTimeout(tick, 28);
    };
    setTimeout(tick, 900);
  }

  /* ---------- hero: cursor glow + content drifts up as you scroll away */
  var hero = document.querySelector('.st-hero.st-style2');
  if (hero && !reduce) {
    var glow = document.createElement('div');
    glow.className = 'ani-hero-glow';
    hero.insertBefore(glow, hero.firstChild);
    if (fine) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        glow.style.setProperty('--gx', (e.clientX - r.left) + 'px');
        glow.style.setProperty('--gy', (e.clientY - r.top) + 'px');
      });
    }
  }

  /* ---------- headings: split words so they can rise in */
  $all('.fw-h2').forEach(function (h) {
    if (reduce) return;
    var text = h.textContent.trim();
    var esc = function (w) { return w.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    h.innerHTML = '<span class="sr-only">' + esc(text) + '</span>' + text.split(/\s+/).map(function (w, i) {
      return '<span class="ani-w" aria-hidden="true"><span style="--wi:' + i + '">' + esc(w) + '</span></span>';
    }).join(' ');
    h.classList.add('ani-words');
  });

  /* ---------- scroll reveal: selector, direction, stagger group size */
  var groups = [
    ['.fw-eyebrow', 'ani-down', 1],
    ['.fw-lead', '', 1],
    ['#featured .fw-card--lead', 'ani-zoom', 1],
    ['#featured .fw-card:not(.fw-card--lead)', '', 2],
    ['#web .fw-card', '', 3],
    ['#about .st-text-block', 'ani-right', 1],
    ['.fw-stat', 'ani-zoom', 3],
    ['#service .st-iconbox', '', 4],
    ['.fw-stack-card', '', 3],
    ['.fw-also', '', 1],
    ['.st-resume-heading', 'ani-left', 1],
    ['.st-resume-timeline', 'ani-left', 1],
    ['.fw-certs', 'ani-right', 1],
    ['.fw-resume-btn', '', 1],
    ['.fw-design-note', 'ani-zoom', 1],
    ['#contact .st-contact-title', 'ani-left', 1],
    ['#contact .st-contact-form-wrap, #contact .st-contact-text, #contact .st-contact-info-wrap', '', 1],
    ['.fw-back', 'ani-left', 1],
    ['.fw-gallery-item', '', 4],
    ['.fw-cta-dev', '', 1]
  ];

  var revealTargets = [];
  if (!reduce) {
    groups.forEach(function (g) {
      $all(g[0]).forEach(function (el, i) {
        el.classList.add('ani');
        if (g[1]) el.classList.add(g[1]);
        el.style.setProperty('--ani-i', g[2] > 1 ? i % g[2] : 0);
        revealTargets.push(el);
      });
    });
  }

  if (hasIO && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('ani-in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealTargets.forEach(function (el) { io.observe(el); });

    var hio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('ani-words-in');
        hio.unobserve(e.target);
      });
    }, { threshold: 0.4 });
    $all('.ani-words').forEach(function (h) { hio.observe(h); });

    /* tech chips pop in one after another */
    var chipIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('ani-chips-in');
        chipIO.unobserve(e.target);
      });
    }, { threshold: 0.3 });
    $all('.fw-stack-card .fw-tags, .fw-certs .fw-tags').forEach(function (ul) {
      ul.classList.add('ani-chips');
      $all('li', ul).forEach(function (li, i) { li.style.setProperty('--ci', i); });
      chipIO.observe(ul);
    });

    /* stats count up */
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        countIO.unobserve(e.target);
        var el = e.target;
        var m = el.textContent.match(/^(\d+)(.*)$/);
        if (!m) return;
        var end = parseInt(m[1], 10), suffix = m[2], start = null;
        var step = function (t) {
          if (!start) start = t;
          var k = Math.min(1, (t - start) / 1500);
          el.textContent = Math.round(end * (1 - Math.pow(1 - k, 4))) + suffix;
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    $all('.fw-stat strong').forEach(function (s) { countIO.observe(s); });

    /* timeline dots light up as they are reached */
    var dotIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) e.target.classList.add('ani-reached');
      });
    }, { rootMargin: '0px 0px -35% 0px' });
    $all('.st-resume-timeline').forEach(function (t) { dotIO.observe(t); });
  }

  /* ---------- timeline line fills as you scroll */
  var lines = [];
  if (!reduce) {
    $all('.st-resume-timeline-wrap').forEach(function (wrap) {
      var l = document.createElement('span');
      l.className = 'ani-line';
      l.setAttribute('aria-hidden', 'true');
      wrap.appendChild(l);
      lines.push([wrap, l]);
    });
  }

  /* ---------- cursor spotlight + tilt */
  if (fine && !reduce) {
    $all('.fw-card, .fw-stack-card, .st-iconbox.st-style1, .fw-stat, .fw-certs').forEach(function (card) {
      card.classList.add('ani-spot');
      var g = document.createElement('span');
      g.className = 'ani-glow';
      g.setAttribute('aria-hidden', 'true');
      card.appendChild(g);
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    $all('#featured .fw-card:not(.fw-card--lead)').forEach(function (card) {
      card.classList.add('ani-tilt');
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(1100px) rotateX(' + (y * -4) + 'deg) rotateY(' + (x * 4) + 'deg) translateY(-4px)';
      });
      card.addEventListener('pointerleave', function () { card.style.transform = ''; });
    });
  }

  /* ---------- scroll handler */
  var heroInner = hero ? hero.querySelector('.container') : null;
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

    if (heroInner && !reduce) {
      var h = hero.offsetHeight;
      if (y < h) {
        heroInner.style.transform = 'translateY(' + (y * 0.25) + 'px)';
        heroInner.style.opacity = String(Math.max(0, 1 - y / (h * 0.85)));
      }
    }

    var vh = window.innerHeight;
    lines.forEach(function (pair) {
      var r = pair[0].getBoundingClientRect();
      var p = (vh * 0.65 - r.top) / r.height;
      pair[1].style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
    });
  }
  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
