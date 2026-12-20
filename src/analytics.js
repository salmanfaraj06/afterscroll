// Every event carries the landing A/B variant (set by public/ab.js). Only the letter, never export data.
const ab = () => window.__ab || {};
export function track(event, parameters = {}) {
  const { experiment, variant } = ab();
  if (typeof window.gtag === 'function') window.gtag('event', event, variant ? { ab_experiment: experiment, ab_variant: variant, ...parameters } : parameters);
}

// Clicks that leave the site (GitHub, npm, MCP Registry, badges…), jumps to a section of a page,
// and code copied from a page. Only the link, the page and the section: never anything personal.
export function trackClicks() {
  const page = location.pathname;
  const section = (el) => el.closest('section[id]')?.id || el.closest('header, footer, nav')?.localName || 'page';
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || a.hasAttribute('data-support')) return; // the coffee button sends support_clicked
    const url = new URL(a.href, location.href);
    if (url.host !== location.host) track('outbound_clicked', { to: (url.host + url.pathname).replace(/\/$/, '').slice(0, 90), page, section: section(a) });
    else if (url.pathname === page && url.hash) track('section_clicked', { to: url.hash.slice(1, 40), page });
  }, { capture: true });
  document.addEventListener('copy', () => {
    const n = getSelection()?.anchorNode;
    const el = n && (n.nodeType === 1 ? n : n.parentElement);
    if (el?.closest('pre, code')) track('code_copied', { page, section: section(el), block: el.closest('[aria-labelledby]')?.getAttribute('aria-labelledby') || '' });
  });
}
