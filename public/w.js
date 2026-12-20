// A Wrapped link (https://afterscroll.fyi/#w=…) carries a year's summary after "#", made by the
// Afterscroll engine on the person's own machine or by their AI. Browsers never send that part to
// the server. This runs first in <head>, before analytics loads: it keeps the data for the app in
// memory and takes it off the address, so no tag, history entry or referrer ever sees it.
(function () {
  var h = location.hash;
  if (h.slice(0, 3) !== '#w=') return;
  window.__afterscrollLink = h.slice(3);
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
})();
// a link pasted into a tab that's already open on the page doesn't reload it: reload so the above runs
addEventListener('hashchange', function () { if (location.hash.slice(0, 3) === '#w=') location.reload(); });
