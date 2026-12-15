// Cookie consent banner: Accept all / Reject non-essential / Manage preferences.
// The stored choice and the GA loader live in the inline <head> script (window.bfConsent).
// Escape closes the preferences panel only; closing without a choice means no consent.
(function () {
  'use strict';

  var api = window.bfConsent;
  var root = document.querySelector('[data-consent]');
  if (!api || !root) return;

  var prefs = root.querySelector('[data-consent-prefs]');
  var toggle = root.querySelector('[data-consent-analytics]');
  var btnSave = root.querySelector('[data-consent-save]');
  var btnManage = root.querySelector('[data-consent-manage]');
  var returnFocus = null;

  function setSwitch(on) {
    toggle.checked = on;
    toggle.setAttribute('aria-checked', String(on));
  }

  function showPrefs(open) {
    prefs.hidden = !open;
    btnSave.hidden = !open;
    btnManage.hidden = open;
    btnManage.setAttribute('aria-expanded', String(open));
    root.classList.toggle('is-prefs', open);
  }

  function open(withPrefs) {
    var current = api.read();
    setSwitch(!!(current && current.analytics));
    showPrefs(!!withPrefs);
    root.hidden = false;
    (withPrefs ? toggle : root).focus();
  }

  function close() {
    root.hidden = true;
    if (returnFocus && document.contains(returnFocus)) returnFocus.focus();
    returnFocus = null;
  }

  // Remove _ga and _ga_* on this host and on the parent domain.
  function clearGaCookies() {
    var host = location.hostname;
    var parts = host.split('.');
    var domains = ['', host, '.' + host];
    if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name !== '_ga' && name.indexOf('_ga_') !== 0) return;
      domains.forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  function choose(analytics) {
    api.write(analytics);
    close();
    if (analytics) {
      api.loadGa();
      return;
    }
    gtag('consent', 'update', { analytics_storage: 'denied' });
    clearGaCookies();
    // gtag.js already running on this page: reload so nothing of it stays active.
    if (window.bfGaLoaded) location.reload();
  }

  root.querySelector('[data-consent-accept]').addEventListener('click', function () { choose(true); });
  root.querySelector('[data-consent-reject]').addEventListener('click', function () { choose(false); });
  btnSave.addEventListener('click', function () { choose(toggle.checked); });
  btnManage.addEventListener('click', function () { showPrefs(true); toggle.focus(); });
  toggle.addEventListener('change', function () { setSwitch(toggle.checked); });

  root.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || prefs.hidden) return;
    e.stopPropagation();
    // Opened from the footer with a choice already stored: the panel is the whole dialog.
    if (api.read() && returnFocus) { close(); return; }
    showPrefs(false);
    btnManage.focus();
  });

  // Footer "Cookie preferences" link (and any other [data-consent-reset]).
  document.addEventListener('click', function (e) {
    var link = e.target.closest('[data-consent-reset]');
    if (!link) return;
    e.preventDefault();
    returnFocus = link;
    open(true);
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-consent-reset]'), function (a) {
    a.setAttribute('role', 'button');
    a.setAttribute('aria-controls', 'bf-consent');
  });

  if (!api.read()) open(false);
})();
