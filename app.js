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
     A hidden YouTube player (official embed, never visible) is created on page load and
     starts playing muted, so the stream is already buffering before anyone taps.
     The first gesture on the page unmutes it. रोकें mutes instead of pausing, so the
     stream keeps running and the sound comes back with no wait. */
  var audioBtn = document.getElementById('naamAudio');
  var audioBox = document.getElementById('naamPlayer');
  if (audioBtn && audioBox) {
    var YT_ID = 'PZW5hLuAi9Y';
    var frame = null;
    var soundWanted = false;   /* the visitor wants to hear it */
    var soundApplied = false;  /* unmute already sent for this activation */
    var userStarted = false;
    var userPaused = false;    /* pressed रोकें: muted, but still playing */
    var playing = false;
    var resumeTries = 0;
    var lastNudge = 0;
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

    /* never let the stream stop: a running (muted) stream is what makes the sound instant */
    var nudge = function (force) {
      if (!frame) return;
      var now = Date.now();
      if (!force && now - lastNudge < 400) return;
      lastNudge = now;
      send('playVideo');
    };
    /* a browser can pause a stream that had no tap of its own: keep asking until it plays */
    var resume = function () {
      if (!frame || playing || resumeTries > 12) return;
      resumeTries++;
      send('playVideo');
      if (soundWanted) { send('setVolume', [100]); send('unMute'); }
      setTimeout(resume, 500);
    };

    var applySound = function () {
      if (!soundWanted || soundApplied) return;
      soundApplied = true;
      send('setVolume', [100]);
      send('unMute');
    };

    var build = function () {
      if (frame) return;
      frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + YT_ID +
        '?enablejsapi=1&autoplay=1&mute=1&controls=0&rel=0&playsinline=1&modestbranding=1';
      frame.title = 'राधा नाम पुकार';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.setAttribute('allowfullscreen', '');
      frame.addEventListener('load', function () {
        /* handshake: the player then reports its state back to this page */
        var beat = setInterval(function () {
          try {
            frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'naam', channel: 'widget' }), '*');
          } catch (e) {}
        }, 200);
        setTimeout(function () { clearInterval(beat); }, 20000);
        send('mute');
        nudge(true);
      });
      audioBox.appendChild(frame);
    };

    window.addEventListener('message', function (e) {
      if (String(e.origin).indexOf('youtube') === -1) return;
      var data;
      try { data = JSON.parse(e.data); } catch (err) { return; }
      if (!data || !data.info) return;
      var state = data.info.playerState;
      playing = (state === 1);
      if (playing) {
        resumeTries = 0;
        if (soundWanted) applySound();   /* a queued unmute lands the moment playback is live */
      } else if (state === 2 || state === 0) {
        resume();                        /* paused or ended by the browser: start it again */
      } else if (state === 3 || state === 5) {
        nudge();                         /* cued or buffering: keep asking, rate limited */
      }
    });

    /* ask for the sound, and make sure it lands even if the player is still loading */
    var startSound = function () {
      userStarted = true;
      userPaused = false;
      soundWanted = true;
      soundApplied = false;
      build();
      setBtn(true);
      if (playing) applySound(); else nudge(true);
      /* repeat the unmute briefly: players can drop the first command while loading */
      [0, 350, 800, 1500, 2500].forEach(function (d) {
        setTimeout(function () { send('setVolume', [100]); send('unMute'); }, d);
      });
      resumeTries = 0;
      setTimeout(resume, 300);
    };

    /* रोकें: silence the stream, never stop it */
    var muteSound = function () {
      userPaused = true;
      soundWanted = false;
      soundApplied = false;
      send('setVolume', [0]);
      send('mute');
      setBtn(false);
      nudge(true);
    };

    audioBtn.addEventListener('click', function () {
      if (soundWanted) muteSound(); else startSound();
    });

    /* first gesture anywhere on the page starts the naam, once */
    var onFirstGesture = function (e) {
      document.removeEventListener('pointerdown', onFirstGesture, true);
      document.removeEventListener('keydown', onFirstGesture, true);
      document.removeEventListener('scroll', onFirstGesture, true);
      if (audioBtn.contains(e.target)) return;   /* the button's own click handles that tap */
      if (userPaused || soundWanted) return;
      startSound();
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
