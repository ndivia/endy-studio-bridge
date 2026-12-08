# Perchance Cross-Origin Lab 0.2.2 candidate

Separate, disposable Perchance generator. No image or text plugins needed.
1. Create a new generator, not the production ENDY generator.
2. Replace Lists with the contents of lists.txt and HTML with html.txt (raw text, no Markdown fences).
3. Open its preview and verify effective origin is HTTPS, non-opaque and different from ndivia.github.io. The script loads the existing shared ES modules directly from GitHub Pages; CORS, MIME and Perchance execution policy are part of the test.
4. Open Character window; approve the synthetic connection in that popup, then Connect on the Perchance preview.
5. Send two valid contributions, confirm count 2; send invalid payload, confirm INVALID_PAYLOAD and unchanged count; close peer, confirm closed.
6. Record the displayed effective origin and logs. If blocked, record console errors; do not weaken security to force a pass.

The query origin is manually confirmed by the operator in the synthetic Character lab. No personal data. A successful test demonstrates actual different-origin communication in this preview context, not all Perchance deployment modes. Production, mobile and native adapters remain untested. The script imports mutable Pages assets for this lab only; production must use reviewed versioned assets. No iframe proxy fallback here: that would test a different topology.
