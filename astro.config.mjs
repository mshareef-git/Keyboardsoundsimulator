// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({ site: 'https://keyboardsoundsimulator.pages.dev', trailingSlash: 'always', i18n: { defaultLocale: 'en', locales: ['en', 'es', 'ja', 'fr', 'de', 'pt', 'ko', 'it', 'id', 'vi'], routing: { prefixDefaultLocale: false } } });
