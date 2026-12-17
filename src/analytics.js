// Every event carries the landing A/B variant (set by public/ab.js). Only the letter, never export data.
const ab = () => window.__ab || {};
export function track(event, parameters = {}) {
  const { experiment, variant } = ab();
  if (typeof window.gtag === 'function') window.gtag('event', event, variant ? { ab_experiment: experiment, ab_variant: variant, ...parameters } : parameters);
}
