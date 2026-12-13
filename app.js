/* ठाकुर श्री राधा कृष्ण मंदिर, सोनाडीह नं. 1, बलिया (उ.प्र.)
   Shared behaviour for every page. No dependencies. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- mobile nav ---- */
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('siteNav');
  if (toggle && nav) {
    var setNav = function (open) {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', function () {
      setNav(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setNav(false);
    });
    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('open')) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      setNav(false);
    });
  }

  /* ---- sticky header shadow + bottom action bar ---- */
  var head = document.getElementById('siteHead');
  var bar = document.getElementById('bar');
  var onScroll = function () {
    var y = window.scrollY || window.pageYOffset || 0;
    if (head) head.classList.toggle('stuck', y > 6);
    if (bar) bar.classList.toggle('show', y > 340);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- reveal on scroll ---- */
  var items = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    for (var i = 0; i < items.length; i++) items[i].classList.add('in');
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    for (var j = 0; j < items.length; j++) io.observe(items[j]);
    /* safety net: nothing stays invisible */
    setTimeout(function () {
      for (var k = 0; k < items.length; k++) items[k].classList.add('in');
    }, 2200);
  }

  /* ---- call sheet ---- */
  var sheet = document.getElementById('sheet');
  var callBtn = document.getElementById('callBtn');
  var sheetClose = document.getElementById('sheetClose');
  if (sheet && callBtn) {
    var openSheet = function () { sheet.hidden = false; };
    var closeSheet = function () { sheet.hidden = true; };
    callBtn.addEventListener('click', openSheet);
    if (sheetClose) sheetClose.addEventListener('click', closeSheet);
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
  }

  /* ---- photo lightbox ---- */
  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lbImg');
  var lbClose = document.getElementById('lbClose');
  if (lb && lbImg) {
    var closeLb = function () { lb.hidden = true; lbImg.removeAttribute('src'); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-full]'), function (btn) {
      btn.addEventListener('click', function () {
        lbImg.src = btn.getAttribute('data-full');
        lbImg.alt = btn.getAttribute('data-alt') || '';
        lb.hidden = false;
      });
    });
    lb.addEventListener('click', function (e) { if (e.target !== lbImg) closeLb(); });
    if (lbClose) lbClose.addEventListener('click', closeLb);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) closeLb(); });
  }

  /* ---- राधा नाम audio ----
     The player is built as soon as the page loads (muted-invisible, bottom corner),
     so a tap starts the naam straight away instead of waiting for YouTube.
     Playback also begins by itself on the visitor's first gesture on the page.
     It never starts before a gesture, and never restarts after the visitor stops it. */
  var audioBtn = document.getElementById('naamAudio');
  var audioBox = document.getElementById('naamPlayer');
  if (audioBtn && audioBox) {
    var YT_ID = 'PZW5hLuAi9Y';
    var frame = null;
    var wantPlay = false;
    var userPaused = false;
    var userStarted = false;   /* nothing is audible, and the button stays idle, until a real gesture */
    var prebuffered = false;   /* the stream is running muted, so unmuting is instant */
    var prebufferTries = 0;
    var label = audioBtn.querySelector('.naam-audio-label');
    var icon = audioBtn.querySelector('.naam-audio-ico');

    var setBtn = function (on) {
      audioBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (label) label.textContent = on ? 'रोकें' : 'राधा नाम सुनें';
      if (icon) icon.textContent = on ? '\u23F8' : '\uD83D\uDD0A';
    };
    var send = function (func, args) {
      if (!frame) return;
      try {
        frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
      } catch (e) {}
    };
    var prebuffer = function () {
      /* the player ignores commands until it is ready, so keep asking while it loads */
      if (prebuffered || userStarted || prebufferTries > 24) return;
      prebufferTries++;
      send('mute');
      send('playVideo');
    };
    var build = function () {
      if (frame) return;
      frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + YT_ID +
        '?enablejsapi=1&autoplay=0&rel=0&playsinline=1&modestbranding=1';
      frame.title = 'राधा नाम पुकार';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.setAttribute('allowfullscreen', '');
      frame.addEventListener('load', function () {
        /* handshake: the player then reports its state back to this page */
        var beat = setInterval(function () {
          try {
            frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'naam', channel: 'widget' }), '*');
          } catch (e) {}
        }, 250);
        setTimeout(function () { clearInterval(beat); }, 12000);
        prebuffer();
      });
      audioBox.appendChild(frame);
    };

    window.addEventListener('message', function (e) {
      if (String(e.origin).indexOf('youtube') === -1) return;
      var data;
      try { data = JSON.parse(e.data); } catch (err) { return; }
      if (!data || !data.info) return;
      var state = data.info.playerState;
      if (!userStarted) {                      /* muted pre-buffer: not the visitor's playback */
        if (state === 1) prebuffered = true;
        else prebuffer();
        return;
      }
      if (state === 1) {                       /* playing */
        prebuffered = true;
        setBtn(true);
      } else if (state === 2 || state === 0) { /* paused / ended */
        setBtn(false);
      } else if (wantPlay) {                   /* cued, unstarted or buffering: ask again */
        send('playVideo');
      }
    });

    var start = function () {
      userStarted = true;
      wantPlay = true;
      build();
      send('unMute');
      send('setVolume', [100]);
      send('playVideo');
      setBtn(true);
    };

    audioBtn.addEventListener('click', function () {
      if (userStarted && audioBtn.getAttribute('aria-pressed') === 'true') {
        userPaused = true;
        wantPlay = false;
        send('pauseVideo');
        setBtn(false);
      } else {
        userPaused = false;
        start();
      }
    });

    /* first gesture anywhere on the page starts the naam, once */
    var onFirstGesture = function (e) {
      document.removeEventListener('pointerdown', onFirstGesture, true);
      document.removeEventListener('keydown', onFirstGesture, true);
      document.removeEventListener('scroll', onFirstGesture, true);
      if (audioBtn.contains(e.target)) return;   /* the button's own click handles that tap */
      if (userPaused) return;
      start();
    };
    document.addEventListener('pointerdown', onFirstGesture, true);
    document.addEventListener('keydown', onFirstGesture, true);
    document.addEventListener('scroll', onFirstGesture, true);

    build();   /* preload now: the first tap must not wait for YouTube */
  }

  /* ---- service worker ---- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
