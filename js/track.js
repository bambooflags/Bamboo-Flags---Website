// GA4 events. track() sends only when the visitor granted analytics and gtag.js
// was requested; anything before that is dropped, not queued. No personal data:
// never addresses, names or form contents; strings capped at 100 characters.
(function () {
  'use strict';

  function granted() {
    var c = window.bfConsent && window.bfConsent.read();
    return !!(c && c.analytics && window.bfGaLoaded && typeof window.gtag === 'function');
  }

  function track(name, params) {
    if (!granted()) return;
    var clean = {};
    Object.keys(params || {}).forEach(function (k) {
      var v = params[k];
      clean[k] = typeof v === 'string' ? v.slice(0, 100) : v;
    });
    window.gtag('event', name, clean);
  }
  window.bfTrack = track;

  function text(el) { return (el.textContent || '').replace(/\s+/g, ' ').trim(); }

  // ── Clicks: one capture-phase listener covers links added later too ──
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var cta = t.closest('[data-track="cta"]');
    if (cta) {
      track('cta_click', {
        cta_label: cta.getAttribute('data-track-label') || text(cta),
        cta_location: cta.getAttribute('data-track-location') || location.pathname
      });
    }

    var sel = t.closest('[data-select]');
    if (sel) {
      track('select_content', {
        content_type: sel.getAttribute('data-select'),
        content_id: sel.getAttribute('data-select-id') || ''
      });
    }

    var flag = t.closest('[data-lang]');
    if (flag && flag.getAttribute('data-lang') !== document.documentElement.lang) {
      track('language_switch', { to_language: flag.getAttribute('data-lang') });
    }

    var a = t.closest('a[href]');
    if (!a) return;
    var url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
    if (url.protocol === 'mailto:') return track('contact_click', { contact_method: 'email' });
    if (url.protocol === 'tel:') return track('contact_click', { contact_method: 'phone' });
    if (/(^|\.)(wa\.me|whatsapp\.com)$/.test(url.hostname)) return track('contact_click', { contact_method: 'whatsapp' });
    if (!/^https?:$/.test(url.protocol) || url.hostname === location.hostname) return;
    track('outbound_click', {
      link_url: url.origin + url.pathname,
      link_domain: url.hostname.replace(/^www\./, ''),
      link_text: text(a),
      page_path: location.pathname
    });
  }, true);

  // ── Video: first play of each <video> ──
  var played = [];
  document.addEventListener('play', function (e) {
    var v = e.target;
    if (!v || v.tagName !== 'VIDEO' || played.indexOf(v) !== -1) return;
    played.push(v);
    var src = v.currentSrc || v.getAttribute('src') || '';
    track('video_play', { video_title: v.getAttribute('aria-label') || v.title || src.split('/').pop() });
  }, true);

  // ── Blog posts: read depth and engaged reads ──
  var article = document.querySelector('[data-article]');
  var body = article && article.querySelector('[data-article-body]');
  if (!article || !body) return;
  var id = article.getAttribute('data-article');
  var thresholds = [25, 50, 75, 100];
  var sent = {};
  var maxPercent = 0;
  var visibleSeconds = 0;
  var engagedSent = false;

  function percentRead() {
    var r = body.getBoundingClientRect();
    if (r.height <= 0) return 0;
    var seen = (window.innerHeight - r.top) / r.height;
    return Math.max(0, Math.min(100, Math.round(seen * 100)));
  }

  function checkEngaged() {
    if (engagedSent || visibleSeconds < 30 || maxPercent < 50) return;
    engagedSent = true;
    track('engaged_read', { content_id: id, seconds: visibleSeconds });
  }

  var queued = false;
  function onScroll() {
    queued = false;
    var p = percentRead();
    if (p > maxPercent) maxPercent = p;
    thresholds.forEach(function (th) {
      if (sent[th] || maxPercent < th) return;
      sent[th] = true;
      track('article_read', { content_id: id, percent: th });
    });
    checkEngaged();
  }
  window.addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  var timer = setInterval(function () {
    if (document.visibilityState !== 'visible') return;
    visibleSeconds++;
    checkEngaged();
    if (engagedSent) clearInterval(timer);
  }, 1000);
})();
