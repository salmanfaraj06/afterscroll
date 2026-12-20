// The export guide page: shared type and landing styles, plus its own reading layout. No export is read here.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/instrument-sans/index.css';
import './style.css';
import './guide.css';
import { track, trackClicks } from './analytics.js';
import { registerPWA } from './pwa.js';

registerPWA();
trackClicks();

// the sticky bar gets its shadow once the page scrolls
const top = document.querySelector('.g-top');
addEventListener('scroll', () => top.classList.toggle('past', scrollY > 8), { passive: true });

// which questions people open, to improve the guide (only the question text, nothing personal)
document.querySelectorAll('.g-faq details').forEach((d) => d.addEventListener('toggle', () => {
  if (d.open) track('guide_faq_opened', { question: d.querySelector('summary').textContent.slice(0, 80) });
}));
document.querySelectorAll('a[href^="/#start"], a[href="/?demo"]').forEach((a) => a.addEventListener('click', () => track('guide_cta_clicked', { to: a.getAttribute('href') })));
