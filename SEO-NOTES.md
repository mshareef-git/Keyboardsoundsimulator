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

## December 2026 update

### What visitors can find

The original simulator remains at `/`. The logo opens `/home/`, with three playable PBT recordings, layout and scoring explanations, browser limitations and answers to setup questions. `/sounds/` lists the entire catalog in the HTML. Every row has an audio preview and a direct simulator link. The links use the canonical simulator URL with a temporary sound selection parameter. The game is separately addressable at `/game/`. The sitemap lists all three pages alongside the ten simulator locales. Only the simulator variants share language alternates.

### Competitor findings and decisions

| Search intent | Observed experience | Keyloom response |
| --- | --- | --- |
| Keyboard simulator | [Keyboard Simulators](https://keyboardsimulators.com/) offers synthesized switch profiles, links to switch detail pages and tools for testing and typing. | Preserve the direct typing entry point. Surface the real sample catalog in a separate crawlable page. Distinguish keyboard packs from ambient tracks and avoid calling every pack a mechanical switch. |
| Mechanical keyboard simulator | [Haptyk](https://www.haptyk.com/keyboard-simulator) puts a working keyboard and a smaller collection of real switch recordings alongside its desktop product. | Give people a controlled comparison before they browse a large catalog. The homepage test plays keyboard samples with optional ambient loops. Its switch buttons use the A key and the same PBT keycap family. Explain the boundary between hearing sound and feeling a physical switch. |
| Keyboard sound test | [KeyEcho](https://keyecho.app/keyboard-sound-test) encourages trying the same words across profiles and offers language and download links. | Keep direct browser playback, sound previews and localized simulator links. Explain the difference between a browser session and system-wide audio in the FAQ. |

### Search and AI visibility

[Google's guidance on generative search](https://developers.google.com/search/docs/appearance/ai-features) ties visibility to the underlying search index and quality systems. Keyloom uses ordinary links, readable HTML and route-specific structured data. The catalog is generated from the same source as the audio engine. A user or crawler can see the sound names and sample counts without opening a JavaScript modal. The site makes no recording-studio or measured hardware claims. Protect the original URL's query performance by tracking it separately from the new pages.

For the first two complete 28-day periods after release, compare the original tester and simulator queries by country, device and page. Watch for switches between the homepage and simulator for the same query. Check new impressions for Cherry MX Blue, Brown, Red and Sisyphus typing game. Use URL Inspection to verify indexing and chosen canonicals. Track AI referral hosts separately when available. A traffic change alone cannot establish the cause. The supplied exports end on November 17 and do not measure the redesign.
