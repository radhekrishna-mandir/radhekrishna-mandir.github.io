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

  /* ---- service worker ---- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();
