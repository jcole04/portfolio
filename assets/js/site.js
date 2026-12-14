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
    /* stack-up transition (like the reference reel): the screen shrinks, the next sites
       pile up behind it as cards, then the stack moves forward: the old screen drops out
       and the next card grows into the screen */
    var tilt = mock.querySelector('.s-mock-tilt'), screen = mock.querySelector('.s-mock-screen');
    var layer3 = mock.querySelector('.s-mock-layer--3 img'), layer2 = mock.querySelector('.s-mock-layer--2 img');
    var deck = document.createElement('div');
    deck.className = 's-mock-deck';
    deck.setAttribute('aria-hidden', 'true');
    tilt.insertBefore(deck, screen);
    var poster = function (i) { return 'assets/video/' + sites[i % sites.length].s + '-poster.jpg'; };
    var EASE = 'cubic-bezier(0.7, 0, 0.2, 1)';
    var slot = function (j, lift) {   /* j = 0 front, 1..3 further up and back */
      return 'translate3d(0,' + (21 - j * 21 + (lift || 0)) + '%,' + (-j * 50) + 'px) scale(' + (0.62 - j * 0.04).toFixed(2) + ')';
    };
    var makeCard = function (i) {
      var c = document.createElement('div');
      c.className = 's-deck-card';
      c.innerHTML = '<span class="s-mock-bar"><i></i><i></i><i></i></span><span class="s-mock-view"><img alt="" src="' + poster(i) + '"></span>';
      deck.appendChild(c);
      return c;
    };
    var busy = false;
    var stackUp = function (ni, swap) {
      if (!screen.animate) { swap(); return; }
      busy = true;
      mock.classList.add('is-stacking');
      var cards = [0, 1, 2].map(function (k) { return makeCard(ni + k); });
      var anims = [screen.animate([{ transform: 'none' }, { transform: slot(0) }],
        { duration: 650, easing: EASE, fill: 'forwards' })];
      cards.forEach(function (c, k) {
        var j = k + 1;
        anims.push(c.animate([
          { transform: slot(j, 40), opacity: 0 },
          { transform: slot(j), opacity: 1 }
        ], { duration: 650, delay: 140 + k * 140, easing: EASE, fill: 'both' }));
      });
      setTimeout(function () {
        anims.push(screen.animate([
          { transform: slot(0), opacity: 1 },
          { offset: 0.55, opacity: 0 },
          { transform: 'translate3d(0,120%,60px) scale(0.62)', opacity: 0 }
        ], { duration: 750, easing: EASE, fill: 'forwards' }));
        cards.forEach(function (c, k) {
          var j = k + 1;
          anims.push(c.animate([
            { transform: slot(j), opacity: 1 },
            j === 1 ? { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 } : { transform: slot(j - 1), opacity: 0 }
          ], { duration: 750, easing: EASE, fill: 'forwards' }));
        });
        setTimeout(function () {
          swap();
          /* keep the card on top until the new video has painted a frame, so there's no blank flash */
          var v = vs[front], finished = false;
          var finish = function () {
            if (finished) return;
            finished = true;
            if (layer2) layer2.src = poster(ni + 1);
            if (layer3) layer3.src = poster(ni + 2);
            anims.forEach(function (a) { a.cancel(); });
            deck.innerHTML = '';
            mock.classList.remove('is-stacking');
            busy = false;
          };
          if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(function () { requestAnimationFrame(finish); });
          else v.addEventListener('playing', finish, { once: true });
          setTimeout(finish, 700);
        }, 770);
      }, 1250);
    };
    var next = function () {
      if (busy) return;
      var ni = (cur + 1) % sites.length;
      var a = vs[front], b = vs[1 - front];
      if (!b.src || b.src.indexOf(sites[ni].s + '.mp4') === -1) load(b, ni);
      var go = function () {
        stackUp(ni, function () {
          if (b.currentTime > 0.05) { try { b.currentTime = 0; } catch (e) {} }
          var p = b.play();
          if (p && p.catch) p.catch(function () {});
          b.classList.add('is-on');
          a.classList.remove('is-on');
          a.pause();
          if (urlEl) urlEl.textContent = sites[ni].u;
          cur = ni; front = 1 - front;
          setTimeout(function () { load(a, (cur + 1) % sites.length); }, 300);
        });
      };
      if (b.readyState >= 2) go(); else b.addEventListener('loadeddata', go, { once: true });
    };
    if (!reduce) {
      vs.forEach(function (v) {
        v.muted = true;
        v.addEventListener('ended', function () { if (v === vs[front]) next(); });
      });
      vs[0].removeAttribute('autoplay');   /* so a reloaded video doesn't start playing hidden */
      load(vs[1], 1);
      if (layer2) layer2.src = poster(1);   /* the layers behind preview what's next */
      if (layer3) layer3.src = poster(2);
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

  /* ---------- hero: 3D wave terrain of dots, yellow on the crests, steered by the pointer */
  var hbg = document.querySelector('.s-hero-bg');
  if (hbg && hbg.getContext) {
    var hctx = hbg.getContext('2d'), hsec = hbg.parentElement, hw = 0, hh = 0, hOn = false,
      hpx = 0, hpy = 0, htx = 0, hty = 0, hdpr = Math.min(2, window.devicePixelRatio || 1),
      HC = 56, HR = 34, HS = 46;
    var hsize = function () {
      hw = hsec.clientWidth; hh = hsec.clientHeight;
      hbg.width = hw * hdpr; hbg.height = hh * hdpr;
      hctx.setTransform(hdpr, 0, 0, hdpr, 0, 0);
    };
    var hdraw = function (t) {
      hctx.clearRect(0, 0, hw, hh);
      var s = t * 0.0005;
      hpx += (htx - hpx) * 0.05; hpy += (hty - hpy) * 0.05;
      var cx = hw / 2 - hpx * 80, horizon = hh * 0.4 - hpy * 50, f = Math.max(hw, 700) * 0.7;
      for (var r = HR - 1; r >= 0; r--) {
        var z = 260 + r * HS;
        var sc = f / z;
        var fade = Math.min(1, (sc - 0.35) / 1.6);
        if (fade <= 0) continue;
        for (var c = 0; c < HC; c++) {
          var x = (c - (HC - 1) / 2) * HS;
          var y = Math.sin(x * 0.012 + s * 2) * 26 + Math.cos(z * 0.015 - s * 2.4) * 30;
          var px = cx + x * sc, py = horizon + (170 - y) * sc;
          if (px < -10 || px > hw + 10 || py < -10 || py > hh + 10) continue;
          var crest = y > 42;
          hctx.fillStyle = crest
            ? 'rgba(255,210,63,' + (0.85 * fade).toFixed(3) + ')'   /* --accent */
            : 'rgba(255,255,255,' + (0.32 * fade).toFixed(3) + ')';
          hctx.beginPath();
          hctx.arc(px, py, Math.min(2.6, 0.5 + sc * 0.42) * (crest ? 1.25 : 1), 0, 6.283);
          hctx.fill();
        }
      }
    };
    var hloop = function (t) {
      if (!hOn) return;
      hdraw(t);
      requestAnimationFrame(hloop);
    };
    hsize();
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { hsize(); if (reduce || !hOn) hdraw(0); }).observe(hsec);
    } else {
      window.addEventListener('resize', function () { hsize(); if (reduce) hdraw(0); });
    }
    if (reduce) {
      hdraw(0);
    } else {
      if (fine) {
        hsec.addEventListener('pointermove', function (e) {
          var r = hsec.getBoundingClientRect();
          htx = (e.clientX - r.left) / r.width - 0.5;
          hty = (e.clientY - r.top) / r.height - 0.5;
        });
        hsec.addEventListener('pointerleave', function () { htx = 0; hty = 0; });
      }
      if (hasIO) {
        new IntersectionObserver(function (en) {
          var was = hOn;
          hOn = en[0].isIntersecting;
          if (hOn && !was) requestAnimationFrame(hloop);
        }).observe(hsec);
      } else {
        hOn = true;
        requestAnimationFrame(hloop);
      }
    }
  }

  /* ---------- work section: drifting dot field that swells near the pointer */
  var wbg = document.querySelector('.s-work-bg');
  if (wbg && wbg.getContext) {
    var wctx = wbg.getContext('2d'), wsec = wbg.parentElement, ww = 0, wh = 0, wOn = false, wmx = -999, wmy = -999, wGap = 30;
    var wsize = function () {
      ww = wsec.clientWidth; wh = wsec.clientHeight;
      wbg.width = ww; wbg.height = wh;
    };
    var wdraw = function (t) {
      wctx.clearRect(0, 0, ww, wh);
      var r = wsec.getBoundingClientRect();
      var y0 = Math.max(0, -r.top - wGap), y1 = Math.min(wh, innerHeight - r.top + wGap);
      var s = t * 0.0006;
      for (var y = wGap / 2 + Math.floor(y0 / wGap) * wGap; y < y1; y += wGap) {
        for (var x = wGap / 2; x < ww; x += wGap) {
          var w = Math.sin(x * 0.008 + s) + Math.sin(y * 0.006 - s * 1.3);
          var dx = x - wmx, dy = y - wmy, n = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 180);
          var rad = 0.8 + (w + 2) * 0.3 + n * 2.6;
          wctx.fillStyle = 'rgba(12,12,12,' + (0.1 + (w + 2) * 0.045 + n * 0.45).toFixed(3) + ')';
          wctx.beginPath();
          wctx.arc(x, y, rad, 0, 6.283);
          wctx.fill();
        }
      }
    };
    var wloop = function (t) {
      if (!wOn) return;
      wdraw(t);
      requestAnimationFrame(wloop);
    };
    wsize();
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () { wsize(); if (reduce || !wOn) wdraw(0); }).observe(wsec);
    } else {
      window.addEventListener('resize', function () { wsize(); if (reduce) wdraw(0); });
    }
    if (reduce) {
      wdraw(0);
      window.addEventListener('scroll', function () { wdraw(0); }, { passive: true });
    } else {
      if (fine) {
        wsec.addEventListener('pointermove', function (e) {
          var r = wsec.getBoundingClientRect();
          wmx = e.clientX - r.left; wmy = e.clientY - r.top;
        });
        wsec.addEventListener('pointerleave', function () { wmx = -999; wmy = -999; });
      }
      if (hasIO) {
        new IntersectionObserver(function (en) {
          var was = wOn;
          wOn = en[0].isIntersecting;
          if (wOn && !was) requestAnimationFrame(wloop);
        }).observe(wsec);
      } else {
        wOn = true;
        requestAnimationFrame(wloop);
      }
    }
  }

  /* ---------- featured work slider: drag, arrows, progress, skew on motion */
  var slider = document.querySelector('[data-slider]');
  if (slider) {
    var track = slider.querySelector('.s-work-grid');
    var slides = all('.s-card', track);
    var countB = slider.querySelector('.s-slider-count b');
    var barI = slider.querySelector('.s-slider-progress i');
    var prevB = slider.querySelector('[data-slide-prev]');
    var nextB = slider.querySelector('[data-slide-next]');
    var stepW = function () { return slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth; };
    var lastL = track.scrollLeft, skewT;
    var upd = function () {
      var max = track.scrollWidth - track.clientWidth, l = track.scrollLeft;
      var i = Math.round(l / stepW());
      if (l >= max - 4) i = slides.length - 1;
      i = Math.max(0, Math.min(slides.length - 1, i));
      countB.textContent = (i < 9 ? '0' : '') + (i + 1);
      barI.style.transform = 'scaleX(' + (max > 0 ? Math.max(1 / slides.length, l / max) : 1).toFixed(3) + ')';
      prevB.disabled = l <= 4;
      nextB.disabled = l >= max - 4;
      if (!reduce) {
        var v = Math.max(-5, Math.min(5, (l - lastL) * -0.12));
        track.style.setProperty('--skew', v.toFixed(2) + 'deg');
        clearTimeout(skewT);
        skewT = setTimeout(function () { track.style.setProperty('--skew', '0deg'); }, 120);
      }
      lastL = l;
    };
    track.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    prevB.addEventListener('click', function () { track.scrollBy({ left: -stepW(), behavior: reduce ? 'auto' : 'smooth' }); });
    nextB.addEventListener('click', function () { track.scrollBy({ left: stepW(), behavior: reduce ? 'auto' : 'smooth' }); });
    if (fine) {
      var down = false, moved = false, sx = 0, sl = 0;
      track.addEventListener('dragstart', function (e) { e.preventDefault(); });
      track.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
      });
      window.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - sx;
        if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add('is-drag'); }
        if (moved) track.scrollLeft = sl - dx;
      });
      window.addEventListener('pointerup', function () {
        if (!down) return;
        down = false;
        if (!moved) return;
        var i = Math.round(track.scrollLeft / stepW());
        track.classList.remove('is-drag');
        track.scrollTo({ left: i * stepW(), behavior: reduce ? 'auto' : 'smooth' });
        setTimeout(function () { moved = false; }, 50);
      });
      track.addEventListener('click', function (e) {
        if (moved) { e.preventDefault(); e.stopPropagation(); }
      }, true);
    }
    upd();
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

  /* ---------- free audit form: opens the visitor's email app */
  var audit = document.querySelector('.s-audit-form');
  if (audit) {
    audit.addEventListener('submit', function (e) {
      e.preventDefault();
      var url = audit.elements.url.value.trim(), mail = audit.elements.email.value.trim(),
        st = audit.querySelector('.s-form-status');
      if (!url || !mail) { st.textContent = 'Please add your website and email.'; return; }
      window.location.href = 'mailto:nebril.jorel@gmail.com?subject=' + encodeURIComponent('Free website audit request') +
        '&body=' + encodeURIComponent('Please audit my website: ' + url + '\n\nReply to: ' + mail);
      st.textContent = 'Opening your email app… If nothing happens, email nebril.jorel@gmail.com.';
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
