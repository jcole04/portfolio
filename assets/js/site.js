/* Jorel Nebril — portfolio interactions (vanilla JS, no libraries) */
(function () {
  'use strict';

  var doc = document.documentElement;
  doc.classList.remove('no-js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var hasIO = 'IntersectionObserver' in window;

  function all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  /* ---------- loader (once per visit) */
  var loader = document.querySelector('.s-loader');
  if (loader) {
    var seen = false;
    try { seen = sessionStorage.getItem('jn-loader') === '1'; } catch (e) { /* storage blocked */ }
    if (seen || reduce) {
      loader.remove();
    } else {
      try { sessionStorage.setItem('jn-loader', '1'); } catch (e) { /* ignore */ }
      var hide = function () {
        loader.classList.add('is-done');
        setTimeout(function () { loader.remove(); }, 1200);
      };
      setTimeout(hide, 1100);
    }
  }

  /* ---------- header: hide on scroll down, show on scroll up; mobile menu */
  var header = document.querySelector('.s-header');
  var menuBtn = document.querySelector('.s-menu-btn');
  if (menuBtn && header) {
    menuBtn.addEventListener('click', function () {
      var open = header.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.textContent = open ? 'Close' : 'Menu';
    });
    all('.s-nav a', header).forEach(function (a) {
      a.addEventListener('click', function () {
        header.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.textContent = 'Menu';
      });
    });
  }

  /* active nav link */
  var navLinks = all('.s-nav a[href^="#"]');
  if (hasIO && navLinks.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) {
      var t = document.querySelector(a.getAttribute('href'));
      if (t) spy.observe(t);
    });
  }

  /* ---------- custom cursor */
  var cursor = document.querySelector('.s-cursor');
  if (cursor && fine && !reduce) {
    var label = cursor.querySelector('span');
    var cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX;
      ty = e.clientY;
      cursor.classList.remove('is-hidden');
    });
    document.addEventListener('pointerleave', function () { cursor.classList.add('is-hidden'); });
    (function loop() {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      cursor.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      requestAnimationFrame(loop);
    })();
    all('[data-cursor]').forEach(function (el) {
      el.addEventListener('pointerenter', function () {
        label.textContent = el.getAttribute('data-cursor');
        cursor.classList.add('is-label');
      });
      el.addEventListener('pointerleave', function () { cursor.classList.remove('is-label'); });
    });
    all('a:not([data-cursor]), button').forEach(function (el) {
      el.addEventListener('pointerenter', function () { cursor.classList.add('is-link'); });
      el.addEventListener('pointerleave', function () { cursor.classList.remove('is-link'); });
    });
  } else if (cursor) {
    cursor.remove();
  }

  /* ---------- split text into words that rise in from a mask */
  all('[data-lines]').forEach(function (el) {
    if (reduce) return;
    var text = el.textContent.trim();
    var esc = function (w) { return w.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    el.innerHTML = '<span class="sr-only">' + esc(text) + '</span>' + text.split(/\s+/).map(function (w, i) {
      return '<span class="s-wm" aria-hidden="true"><span style="--li:' + i + '">' + esc(w) + '</span></span>';
    }).join(' ');
    el.classList.add('s-lines');
  });

  /* ---------- reveal on scroll */
  var revealEls = all('[data-r], .s-lines');
  if (hasIO && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- videos play only while on screen */
  var vids = all('video[data-autoplay]');
  vids.forEach(function (v) {
    v.muted = true;
    v.setAttribute('muted', '');
  });
  if (hasIO) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !reduce) {
          var p = v.play();
          if (p && p.catch) p.catch(function () { /* autoplay refused */ });
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.2 });
    vids.forEach(function (v) { vio.observe(v); });
  }


  /* ---------- hero screen mockup: cycles through the site videos */
  var mock = document.querySelector('.s-mock');
  if (mock) {
    var sites = JSON.parse(mock.getAttribute('data-sites'));
    var vs = all('.s-mock-view video', mock);
    var urlEl = mock.querySelector('.s-mock-url');
    var cur = 0, front = 0;
    var load = function (v, i) {
      v.poster = 'assets/video/' + sites[i].s + '-poster.jpg';
      v.src = 'assets/video/' + sites[i].s + '.mp4';
      v.load();
    };
    var next = function () {
      var ni = (cur + 1) % sites.length;
      var a = vs[front], b = vs[1 - front];
      if (!b.src || b.src.indexOf(sites[ni].s + '.mp4') === -1) load(b, ni);
      var go = function () {
        var p = b.play();
        if (p && p.catch) p.catch(function () {});
        b.classList.add('is-on');
        a.classList.remove('is-on');
        urlEl.classList.add('is-swap');
        setTimeout(function () { urlEl.textContent = sites[ni].u; urlEl.classList.remove('is-swap'); }, 300);
        cur = ni; front = 1 - front;
        setTimeout(function () { a.pause(); load(a, (cur + 1) % sites.length); }, 800);
      };
      if (b.readyState >= 2) go(); else b.addEventListener('loadeddata', go, { once: true });
    };
    if (!reduce) {
      vs.forEach(function (v) {
        v.muted = true;
        v.addEventListener('ended', function () { if (v === vs[front]) next(); });
      });
      load(vs[1], 1);
      if (hasIO) {
        new IntersectionObserver(function (en) {
          var v = vs[front];
          if (en[0].isIntersecting) { var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); }
          else v.pause();
        }, { threshold: 0.05 }).observe(mock);
      }
      var first = vs[0].play();
      if (first && first.catch) first.catch(function () {});
      if (fine) {
        mock.addEventListener('pointermove', function (e) {
          var r = mock.getBoundingClientRect();
          mock.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
          mock.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
        });
        mock.addEventListener('pointerleave', function () {
          mock.style.setProperty('--mx', 0);
          mock.style.setProperty('--my', 0);
        });
      }
    } else {
      vs[0].removeAttribute('autoplay');
      vs[0].pause();
    }
  }

  /* ---------- stats count up */
  if (hasIO && !reduce) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target, m = el.textContent.match(/^(\d+)(.*)$/);
        if (!m) return;
        var end = +m[1], suf = m[2], st = null;
        (function step(t) {
          if (!st) st = t;
          var k = Math.min(1, (t - st) / 1600);
          el.textContent = Math.round(end * (1 - Math.pow(1 - k, 4))) + suf;
          if (k < 1) requestAnimationFrame(step);
        })(performance.now());
      });
    }, { threshold: 0.6 });
    all('.s-stat strong').forEach(function (s) { cio.observe(s); });
  }

  /* ---------- reviews */
  var rv = document.querySelector('[data-reviews]');
  if (rv) {
    var data = JSON.parse(rv.getAttribute('data-reviews'));
    var q = rv.querySelector('blockquote'), by = rv.querySelector('.s-quote-by'),
      big = rv.querySelector('.s-quote-panel span'), count = rv.querySelector('.s-quote-count'), idx = 0,
      photo = rv.querySelector('.s-quote-photo'), credit = rv.querySelector('.s-quote-credit');
    data.forEach(function (d) { if (d.p) { var im = new Image(); im.src = d.p; } });   /* warm the cache */
    if (photo) {
      var hidePhoto = function () { photo.style.visibility = 'hidden'; };
      photo.addEventListener('error', hidePhoto);
      photo.addEventListener('load', function () { photo.style.visibility = ''; });
      if (photo.complete && photo.naturalWidth === 0 && photo.currentSrc) hidePhoto();
    }
    if (hasIO) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) rv.classList.add('is-in-view');
      }, { threshold: 0.3 }).observe(rv);
    }
    var show = function (n) {
      idx = (n + data.length) % data.length;
      rv.classList.add('is-swap');
      setTimeout(function () {
        q.textContent = '“' + data[idx].q + '”';
        by.textContent = data[idx].n + ' — ' + data[idx].r;
        big.textContent = data[idx].n.charAt(0);
        count.textContent = (idx + 1) + ' / ' + data.length;
        if (photo && data[idx].p) photo.src = data[idx].p;
        if (credit && data[idx].c) {
          credit.textContent = data[idx].c;
          credit.href = data[idx].cu + '?utm_source=jorel_portfolio&utm_medium=referral';
        }
        rv.classList.remove('is-swap');
      }, reduce ? 0 : 350);
    };
    rv.querySelector('[data-prev]').addEventListener('click', function () { show(idx - 1); });
    rv.querySelector('[data-next]').addEventListener('click', function () { show(idx + 1); });
  }

  /* ---------- live clocks in the footer */
  var clocks = all('[data-tz]');
  function tickClocks() {
    clocks.forEach(function (c) {
      try {
        c.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: c.getAttribute('data-tz') }).format(new Date());
      } catch (e) { c.textContent = ''; }
    });
  }
  if (clocks.length) { tickClocks(); setInterval(tickClocks, 30000); }

  /* ---------- contact form: opens the visitor's email app */
  var form = document.querySelector('.s-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, status = form.querySelector('.s-form-status');
      var name = f.name.value.trim(), email = f.email.value.trim(), msg = f.message.value.trim();
      if (!name || !email || !msg) { status.textContent = 'Please add your name, email and a short message.'; return; }
      var subject = f.subject.value.trim() || 'Website enquiry';
      window.location.href = 'mailto:nebril.jorel@gmail.com?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(msg + '\n\n' + name + '\n' + email);
      status.textContent = 'Opening your email app… If nothing happens, email nebril.jorel@gmail.com.';
    });
  }

  /* ---------- scroll-driven: header, fan collage, band parallax */
  var fan = document.querySelector('.s-fan');
  var band = document.querySelector('.s-band video');
  var lastY = window.scrollY, ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, vh = innerHeight;
    if (header && !header.classList.contains('is-open')) {
      header.classList.toggle('is-up', y > lastY && y > 200);
    }
    lastY = y;
    if (reduce) return;
    if (mock) {
      var k = Math.max(0, Math.min(1, y / (vh * 0.7)));
      mock.style.setProperty('--k', k.toFixed(3));
    }
    if (fan) {
      var r = fan.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.9)));
      fan.style.setProperty('--p', p.toFixed(3));
    }
    if (band) {
      var b = band.parentElement.getBoundingClientRect();
      if (b.bottom > 0 && b.top < vh) {
        var k = (b.top + b.height / 2 - vh / 2) / vh;
        band.style.setProperty('--py', (k * -60).toFixed(1) + 'px');
      }
    }
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
