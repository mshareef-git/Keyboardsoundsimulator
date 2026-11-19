import { locales, localePath, SITE } from '../i18n/content';
export function GET() { return new Response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + locales.map(lang => `<url><loc>${SITE}${localePath(lang)}</loc></url>`).join('') + '</urlset>', { headers: { 'Content-Type': 'application/xml' } }); }
