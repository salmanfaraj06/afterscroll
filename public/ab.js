// Landing A/B test. Runs in <head> before anything paints, so the variant is styled from the first frame.
// a = the current page; b = "Wrapped first": how-to steps right under the hero, "Which one are you?" removed,
// "See my Wrapped" as the main hero button. Sticky per browser; ?ab=a or ?ab=b forces one (and keeps it).
// Only the variant letter reaches analytics, never anything from an export.
(function () {
  var KEY = 'as_ab_landing_v1';
  var v;
  try {
    var forced = new URLSearchParams(location.search).get('ab');
    v = forced === 'a' || forced === 'b' ? forced : localStorage.getItem(KEY);
    if (v !== 'a' && v !== 'b') v = Math.random() < 0.5 ? 'a' : 'b';
    localStorage.setItem(KEY, v);
  } catch (e) {
    v = v === 'b' ? 'b' : 'a';
  }
  window.__ab = { experiment: 'landing_order_v1', variant: v };
  document.documentElement.setAttribute('data-ab', v);
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ab_experiment: 'landing_order_v1', ab_variant: v });
  if (v !== 'b') return;

  // Everything moved here is below the fold (or already placed by CSS), so this never flickers;
  // moving the real nodes keeps tab order and screen readers in step with what is on screen.
  document.addEventListener('DOMContentLoaded', function () {
    var $ = function (s) { return document.querySelector(s); };
    var landing = $('#landing'), hero = $('.hero');
    if (!landing || !hero) return;
    var types = $('.types');
    if (types) types.remove();
    var after = hero;
    ['#start', '#private', '#inside'].forEach(function (s) {
      var el = $(s);
      if (el) { after.after(el); after = el; }
    });
    var cta = $('.hero-cta'), get = $('#getHero');
    if (cta && get) cta.prepend(get);
    var nav = $('.l-nav'), how = $('.l-nav a[href="#start"]');
    if (nav && how) nav.prepend(how);
  });
})();
