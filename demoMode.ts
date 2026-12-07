/**
 * Client demo flag. Vite inlines VITE_DEMO_MODE at build time, so the
 * public demo bundle never needs a server or an API key.
 * Do not import this file from server.ts — Node has no import.meta.env.
 */
export const isDemoMode =
  import.meta.env.VITE_DEMO_MODE === 'true' ||
  import.meta.env.VITE_DEMO_MODE === '1' ||
  import.meta.env.VITE_DEMO_MODE === 'yes';

export const DEMO_DISCLAIMER =
  'Public demo. These are original fictional teaching cases, not official MIR or Ministerio de Sanidad items. AI calls are off.';
