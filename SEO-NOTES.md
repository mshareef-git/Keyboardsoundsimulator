# Search performance and localization

Reviewed all seven Search Console CSV exports in `website analytics/`. The date series covers September 1–November 17, 2026; filters specify Web search and last three months. The only reported page is the homepage: 91 clicks, 1,066 impressions, 8.54% CTR, average position 14.44. Search appearance has no reported rows. Country and query averages are descriptive, not evidence of causation; low-volume rows should not drive keyword stuffing.

## Priorities

- Keyboard sound tester: 5 clicks / 58 impressions, position 8.67. Targeted in the English title.
- Keyboard simulator: 2 / 101, CTR 1.98%, position 24.93. Included naturally in the title and product description.
- Mechanical keyboard simulator: 2 / 32, position 57.53. Use accurate mechanical-switch content rather than unrelated traffic terms or competitor names.
- Desktop: 69 / 848; mobile: 17 / 186; tablet: 5 / 32. Keep the working simulator prominent and language links wrapping on small screens.
- Japan (4 / 22), Germany (4 / 34), Indonesia (6 / 36), Vietnam (3 / 31) informed language coverage. France has 20 impressions without clicks, but the sample is too small to attribute that to language.
- Daily traffic rises sharply around October 26; compare equivalent periods after deployment rather than claiming changes caused the existing increase.

## Implementation and remaining work

English stays at `/`. Spanish, Japanese, French, German, Portuguese, Korean, Italian, Indonesian and Vietnamese have static locale URLs, translated introductions and instructions, self-canonicals, reciprocal hreflang including x-default, and sitemap entries. A shared template keeps the working simulator available on every route. Locale guides explicitly state that controls and typing exercises remain English; full application UI translation and IME-aware localized typing exercises remain future work.

Structured WebApplication data describes actual functionality. Recordings are distinguished from physical switch feel and system-wide sound software. No fabricated reviews, ratings, local business addresses, or ranking guarantees are used.

After deployment: submit `/sitemap.xml` in Search Console, inspect each locale URL, check rendered canonicals/hreflang, and monitor query CTR and indexed locale pages over comparable 28-day windows. Request native-speaker review before expanding translations further. Rankings and AI citations cannot be guaranteed.

References: https://docs.astro.build/en/recipes/i18n/ ; https://developers.google.com/search/docs/specialty/international/localized-versions ; https://developers.google.com/search/docs/appearance/ai-features
