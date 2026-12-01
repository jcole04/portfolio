/* Jorel Nebril — portfolio interactions (vanilla JS, no libraries) */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.remove('no-js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- nav: scrolled state, mobile menu, active link, progress, back-to-top */
  var nav = document.querySelector('.m-nav');
  var burger = document.querySelector('.m-burger');
  var progress = document.querySelector('.m-progress');
  var toTop = document.querySelector('.m-top');

  function onScroll() {
    var y = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (nav) nav.classList.toggle('is-scrolled', y > 20);
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    if (toTop) toTop.classList.toggle('is-shown', y > 700);
    updateTimeline();
  }

  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.innerHTML = open ? '<i class="fas fa-times"></i>' : '<i class="fas fa-bars"></i>';
    });
    nav.querySelectorAll('.m-nav-links a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open');
        burger.setAttribute('aria-expanded', 'false');
        burger.innerHTML = '<i class="fas fa-bars"></i>';
      });
    });
  }

  var links = Array.prototype.slice.call(document.querySelectorAll('.m-nav-links a[href^="#"]'));
  var sections = links
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          links.forEach(function (a) {
            a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id);
          });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- reveal on scroll (with stagger via --d) */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* timeline dots light up as they come into view */
  var jobs = document.querySelectorAll('.m-job');
  if ('IntersectionObserver' in window) {
    var jobIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) e.target.classList.add('is-in');
      });
    }, { rootMargin: '0px 0px -35% 0px' });
    jobs.forEach(function (j) { jobIO.observe(j); });
  }

  /* ---------- timeline fill follows scroll */
  var timeline = document.querySelector('.m-timeline');
  function updateTimeline() {
    if (!timeline) return;
    var r = timeline.getBoundingClientRect();
    var vh = window.innerHeight;
    var p = (vh * 0.65 - r.top) / r.height;
    timeline.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
  }

  /* ---------- animated counters */
  var counters = document.querySelectorAll('[data-count]');
  function runCounter(el) {
    var end = parseInt(el.getAttribute('data-count'), 10);
    if (reduce) { el.textContent = end; return; }
    var start = null;
    var dur = 1600;
    function step(t) {
      if (!start) start = t;
      var k = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - k, 4);
      el.textContent = Math.round(end * eased);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window && !reduce) {
    counters.forEach(function (c) { c.textContent = '0'; });
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          runCounter(e.target);
          cio.unobserve(e.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  /* ---------- rotating words in the hero headline */
  var rot = document.querySelector('.m-rotator');
  if (rot) {
    var words = rot.querySelectorAll('span');
    var i = 0;
    words[0].classList.add('is-on');
    if (!reduce && words.length > 1) {
      setInterval(function () {
        var cur = words[i];
        cur.classList.remove('is-on');
        cur.classList.add('is-out');
        i = (i + 1) % words.length;
        var next = words[i];
        next.classList.remove('is-out');
        next.classList.add('is-on');
        setTimeout(function () { cur.classList.remove('is-out'); }, 700);
      }, 2400);
    }
  }

  /* ---------- spotlight cards + hero glow follow the pointer */
  var fine = window.matchMedia('(pointer: fine)').matches;
  if (fine && !reduce) {
    document.querySelectorAll('.m-spot').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });

    var hero = document.querySelector('.m-hero');
    var spot = document.querySelector('.m-spotlight');
    var floats = document.querySelectorAll('.m-float');
    var photo = document.querySelector('.m-hero-photo');
    if (hero) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        if (spot) {
          spot.style.setProperty('--mx', (e.clientX - r.left) + 'px');
          spot.style.setProperty('--my', (e.clientY - r.top) + 'px');
        }
        floats.forEach(function (f, idx) {
          var depth = (idx + 1) * 8;
          f.style.transform = 'translate3d(' + (x * depth) + 'px,' + (y * depth) + 'px,0)';
        });
        if (photo) photo.style.transform = 'translateX(-50%) translate3d(' + (x * -10) + 'px,' + (y * -6) + 'px,0)';
      });
    }

    /* subtle tilt on work cards */
    document.querySelectorAll('[data-tilt]').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(1200px) rotateX(' + (y * -3) + 'deg) rotateY(' + (x * 3) + 'deg) translateY(-6px)';
      });
      card.addEventListener('pointerleave', function () {
        card.style.transform = '';
      });
    });
  }

  /* ---------- contact form: opens the visitor's email app (static hosting) */
  var form = document.querySelector('.m-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      var name = f.name.value.trim();
      var email = f.email.value.trim();
      var subject = f.subject.value.trim() || 'Website enquiry';
      var msg = f.message.value.trim();
      var status = form.querySelector('.m-form-status');
      if (!name || !email || !msg) {
        status.textContent = 'Please add your name, email and a short message.';
        return;
      }
      var body = msg + '\n\n' + name + '\n' + email;
      window.location.href = 'mailto:nebril.jorel@gmail.com?subject=' +
        encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status.textContent = 'Opening your email app…';
    });
  }

  /* ---------- footer year */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
