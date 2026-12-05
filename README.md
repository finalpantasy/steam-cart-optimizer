# Steam Cart Optimizer

**Version 0.2.2 · Chromium Manifest V3 · early-access source release**

A local, dependency-free extension for Chrome, Edge, and Vivaldi that browses your Steam library and plans purchases across Steam packages, ownership-aware bundles, and optional external retailers. It does not make purchases or activate keys automatically.

## Screenshots

The extension is running in Chromium with sample games, artwork, and prices.

![Library view with owned and missing DLC and a cross-game purchase list](docs/steam-library.png)

![Purchase plan showing the bundle price and the order to buy each item](docs/steam-plan.png)

## Price data

The no-key retailer mode is available in US/USD. [CheapShark](https://www.cheapshark.com/) · [Prices by SuperDuperBundle](https://superduperbundle.com/).

## Installation

1. Extract the ZIP to a permanent local directory. Keep all files together.
2. Open `chrome://extensions/` in Chrome, `edge://extensions/` in Edge, or `vivaldi://extensions/` in Vivaldi.
3. Enable **Developer mode**, then select **Load unpacked**. Choose the extracted `steam-cart-optimizer` folder containing `manifest.json`.
4. Pin the extension from the browser toolbar if desired.
5. Sign into Steam in your browser and open `https://store.steampowered.com/cart/`. The panel imports the cart when it loads; use **Import / refresh cart** if needed.
6. Click the extension icon to open **My Library**. Click **Sync Steam library** (sign in on Steam first), return to the extension tab, and choose a game. Select missing DLC from any number of games, then choose a source mode and click **Optimize purchase**. The saved purchase list is separate from your Steam cart. On a store page you can save the product to the same list; in the cart you can explicitly save cart products to the list.
7. If upgrading from v0.1.0, replace the files in the existing unpacked extension directory, reload the extension on `chrome://extensions/`, and refresh Steam. Existing local preferences/list remain if the extension ID remains the same. Sync again: old snapshots did not record the Steam account ID.

## What is implemented

- **Library workspace (new):** signed-in Steam account sync, bulk Steam store metadata, searchable owned games with real Steam capsule/hero artwork where available, owned/missing/selected DLC views, owned DLC completion bars, DLC search and discount sorting, select-visible-missing action, persistent cross-game purchase list with remembered product names, and optimization from that list. Metadata is cached locally (up to 5,000 records; DLC prices for 15 minutes). The workspace only treats a recent account-bound snapshot as eligible for library optimization. A refresh requires a signed-in Steam browser tab. Games lacking store metadata are reported rather than falsely classified. Manual app detail fallback is bounded to 24 unresolved IDs per load; retry can resolve more. Steam store license IDs do not guarantee visibility of all delisted, hidden, family-shared, or region-restricted content.
- **Steam-inspired redesign (new):** three-column library workspace, responsive game navigation, hero artwork, selection highlights, persistent shopping queue, a results-first purchase plan with standalone price savings when calculable, and unified source settings. Preview screenshots use synthetic fixture titles, prices and artwork, not a real account.
- **Additional price sources (new):** CheapShark and SuperDuperBundle public APIs, without required keys. Both are optional, queried only in external-source modes and only for US/USD. CheapShark's Steamworks filter is an estimate; SuperDuperBundle uses exact Steam app ID, reported Steam DRM, store category, timestamps and conservative region filtering. Keyshop fee estimates are applied to its marketplace quotes. Both are shown in separate indicative plans, never counted as confirmed checkout prices. Use the source links to verify edition, activation, region, availability, fees and codes. Neither provides verified coupon codes in this integration.

- **In-cart interface:** signed-in cart and ownership import, package/bundle expansion, comparison of purchase plans, per-step links, explicit add-to-cart and experimental one-click replacement for eligible plans, local cart backup and restore.
- **Outside the cart:** a panel on Steam app, package, bundle, DLC, search, sale, wishlist and home pages; a persistent standalone planner; product URL/ID import, Steam search, wishlist import, product bookmarking and plan copying.
- **Steam discovery:** app details, package details, bundle page data, links on product pages, additional bundle search links where available, parent-game discovery for DLC, and manual inclusion of additional known bundle URLs. Searches are bounded rather than a complete global Steam catalog crawl.
- **Optimization:** integer-price A* search with owned-app state and overlapping bundle content, `Complete the Set` recalculation, `Must Purchase Together` eligibility, extra-content opt-out, independent source modes, bounded search with a clearly labeled incumbent, and purchase-order display. It is exact for the discovered, modeled offers when the search completes; it cannot guarantee the cheapest possible purchase anywhere on the internet.
- **Coupons:** account-specific Steam coupon lookup; applicable authorized-retailer voucher codes with reported voucher-adjusted prices through ITAD; coupon copy buttons; GG.deals live voucher directory; verified manual deal/coupon entries. Codes returned in retailer quotes are not deducted a second time. Steam coupons are generally automatically applied by Steam, and their uncertain value is not used to inflate projected savings.
- **Third parties:** optional IsThereAnyDeal and GG.deals API integrations; Steam DRM filtering for ITAD; GG.deals retail/keyshop summary quotes; active external bundle tiers; historical lows; configurable estimated keyshop fees; region and currency settings; retailer links preserving source attribution. GG.deals aggregates and external bundle estimates appear in separate estimated plans, explicitly marked as requiring verification.

In **My Library**, use **Include DLC titles** and **Exclude DLC titles** to filter the current game's DLC. Separate phrases with commas, or pick a title from the game's suggestions. **Select visible missing** respects both filters. Open **Saved filters** to name and save your rules and reuse them on another game. Filters apply to the current game until you choose them elsewhere.

## Enable retailer comparison and coupon lookup

The Steam-only mode needs no API key. For external retailer quotes:

- Create a personal API key at [IsThereAnyDeal](https://isthereanydeal.com/apps/). The API offers item-level retailer quotes and voucher codes. Paste it into **Preferences & live data sources**.
- Create a personal API key in [GG.deals settings](https://gg.deals/settings/api/). Paste it into the same preferences. Its API exposes retail/keyshop minimum quotes and bundle data, not seller-level coupon details or final checkout fees.
- Match your Steam country and currency (default US / USD). Save preferences, choose a third-party source mode, and scan again. Estimated comparison plans are displayed separately when unverified quotes are available; the **Default to estimated plans** preference selects those plans first. Use the source links to verify the seller, exact edition, Steam DRM, activation country, voucher, fees and availability before paying.
- To add a discount not covered by these APIs, use **Add a verified third-party deal or coupon manually**, enter the exact app IDs and actual final price, and attest that you verified the offer. No generic coupon generator, automatic coupon trial, or blind stacking is included.

- For US/USD retailer quotes without an account, select **Steam + no-key retailers**. This uses CheapShark and SuperDuperBundle and shows their prices as estimates. Both sources are enabled by default. Use **Preferences & live data sources** to disable either. Provider terms cover source links and CheapShark's restrictions on affiliate linking. [CheapShark API docs](https://apidocs.cheapshark.com/) · [SuperDuperBundle API docs](https://superduperbundle.com/tools/api/).

## Cart safety and limitations

The account-cart methods and bundle HTML are undocumented or subject to change. The extension attempts to use the current Steam page session and only sends the transient token to Valve's API. No Steam passwords, tokens or payment data are saved. Cart editing requires explicit user confirmation, a normal signed-in cart page, a fresh snapshot and eligible verified Steam packages/bundles. It adds and verifies the new SKUs before removing old SKUs, stores a local account-bound backup, and stops on unexpected responses. Cart import checks for gifts, private items, invalid items, detected coupons, and unidentified items. Automatic replacement can miss a coupon or item validity change after import. Cart changes are **experimental**: if a request fails, check the actual Steam cart before continuing. A failed addition may leave newly added items; it does not intentionally remove old items until all new items are verified. A later failure can leave a partial replacement. Restore the backup if needed and recheck Steam's total. Restore does not preserve gift/private/coupon metadata, and does not run for protected lines.

A plan with overlapping dynamic bundles must be executed as separate purchase/activation steps and re-priced after each step; it cannot be put into a single cart at the simulated final price. Mixed Steam/external plans are also assisted, not an automatic checkout. The planner offers direct per-step links. All prices exclude unreported tax and checkout adjustments. Region-specific minimum prices, Steam package ownership quirks, changes to promotions and API response changes can invalidate modeled estimates. Standalone ownership is a recent local snapshot (up to one hour for optimization), not a live account connection. If you change Steam accounts, sync again before optimizing. The full owned-app list is only queried from Steam; selected purchase product IDs are sent to enabled price providers. Library metadata and settings stay in browser local storage. Signed-in cart mode is preferred for accurate pricing.

No exhaustive discovery guarantee, direct integrations into every retailer's checkout, automated promo-code trial, scheduled sale alerts, or live purchase automation are provided in this release. The extension is not published to a browser store. External APIs may require keys, have limits, change their schemas or terms, and may have incomplete coverage. The free GG.deals API is for personal/hobby use; review provider terms before redistribution or commercial use.

## Testing

- `node --test tests/*.test.js` runs 19 tests, including 100 seeded comparisons against a brute-force optimizer.
- `python tests/library_ui_fixture.py` checks scrolling, title filters, cross-game selection, and both Steam and retailer plans with sample data in Chromium. Set `SCO_CHROMIUM_PATH` if Chromium is installed outside `/usr/bin/chromium`.
- `tests/browser_smoke.py` — optional unpacked-extension smoke test, requiring a Chromium installation that supports loading unpacked extensions and a suitable display environment. Extension loading could not be completed in the build sandbox, so real Chrome/Edge installation, live Steam account access and external API responses have **not** been end-to-end verified.

## Source map

| File | Function |
|---|---|
| `manifest.json` | Manifest V3, permissions, browser action and injection |
| `src/common.js` | Validation, data utilities, Steam account context |
| `src/background.js` | Allowlisted provider fetches and account-cart operations |
| `src/providers.js` | Steam catalog parsing, external APIs, coupons, cart safety |
| `src/solver.js` | Deterministic ownership-aware A* optimizer |
| `src/ui.js` | Shared cart/store panel and planner interface |
| `src/library.js` | Steam game/DLC catalog and bounded local metadata cache |
| `src/library-ui.js` | Steam-inspired library and persistent shopping workspace |
| `planner.html` | Standalone extension page |
| `tests/` | Automated tests and fixture |

## Reference documentation

- [Steamworks bundle rules](https://partner.steamgames.com/doc/store/application/bundles)
- [Steam coupon rules](https://help.steampowered.com/en/faqs/view/3145-C9BC-3E38-94F0)
- [Steam Account Cart service (community reference)](https://steamapi.xpaw.me/IAccountCartService)
- [Steam dynamic store data (community reference)](https://github-wiki-see.page/m/Revadike/InternalSteamWebAPI/wiki/Get-Dynamic-Store-User-Data)
- [ITAD API](https://docs.isthereanydeal.com/)
- [GG.deals price API](https://gg.deals/api/prices/), [bundle API](https://gg.deals/api/bundles/), and [voucher directory](https://gg.deals/vouchers/)

- [Steam store browse API community documentation](https://steamapi.xpaw.me/IStoreBrowseService)
- [CheapShark API](https://apidocs.cheapshark.com/)
- [SuperDuperBundle API](https://superduperbundle.com/tools/api/)

Independent software, not affiliated with Valve or any price provider. No paid inference, server or tracking. This project uses no third-party runtime libraries.
