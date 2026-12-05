/// <reference types="astro/client" />

// Build-time switches (plan 2.6, 2.7, 6.1). Read them through import.meta.env.
interface ImportMetaEnv {
  /** Google Apps Script web app URL for "Flag for review". Empty: fall back to a pre-filled GitHub issue. */
  readonly PUBLIC_FLAG_ENDPOINT?: string;
  /** Roaming animals: 'on', 'query' (only with ?animals=on) or 'off'. */
  readonly PUBLIC_ROAMERS?: 'on' | 'query' | 'off';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
