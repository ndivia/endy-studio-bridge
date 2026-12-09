# Perchance Lifecycle Lab 0.2.5-dev

Development candidate. No production or personal library data. Existing Pages root remains untouched.

Candidate staging path: https://ndivia.github.io/endy-studio-bridge/lifecycle-025/ .
This URL is a **planned publication path**, not a live site until explicitly deployed. Do not paste the HTML into Perchance until the asset path is available.

## Deploy isolated test assets

From this candidate, publish ONLY these files under lifecycle-025/ in the Pages source, preserving their relative paths: src/bridge.mjs, src/transport.mjs, src/validation.mjs, src/integration.mjs, poc/lab.css, poc/lifecycle/character.html, poc/lifecycle/index.html, poc/lifecycle/lab.mjs, poc/lifecycle/legacy/bridge.mjs, poc/lifecycle/legacy/validation.mjs. No change to existing root files or other studios. Main currently serves Pages; publication of the isolated directory requires a separate reviewed commit (or separately configured HTTPS host, in which case both exact host configurations must be adjusted). No production Character editor should be deployed at this origin merely for staging.

## Perchance

Reuse the existing synthetic generator https://perchance.org/endy-bridge-test-lab only after preserving its previous Lists and HTML. The observed effective origin https://1a905f666eb4a1ae7c6dcf1a8ba293fb.perchance.org is explicitly authorized by both lab endpoints. If the origin changes, stop and update both fixed configurations following review; do not broaden to wildcard or trust query parameters. The child accepts this exact additional origin only on https://ndivia.github.io. The existing stable 0.2.2 lab at its original Pages path is unchanged.

Replace Lists and HTML with lists.txt and html.txt from this directory. On loading, check exact origin and module loading. Open editor automatically, verify session/capabilities, send two synthetic transfers, invalid slot and foreign session rejection, logical close both ways, reopen/new ID, physical close, legacy fallback. No generation. Record log/screenshots. Test reload stability. Test mobile separately. No production deployment or real native data validation claimed.

The laboratory is deliberately synthetic. This does not authorize Image Studio's actual origin or provide storage isolation for production editors.
