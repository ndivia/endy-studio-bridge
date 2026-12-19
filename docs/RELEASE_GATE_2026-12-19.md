# Bridge consolidation — release gate (2026-12-19)

## Verified and observable

- Shared Bridge 1.0 envelope, origin-bound window transport, capability negotiation and correlated acknowledgements exist in `src/`.
- Image → Character embedded transfer succeeded in the operator's real Perchance browser.
- Character Standalone → Image independent tabs bootstrap and native Card transfer succeeded in operator tests.
- A one-confirmation automatic send was successfully observed; Image remained in a separate tab.
- The Character staging branch passed CI on Node 20/22 at commit `64e29a934a34403477fbe5cfb8496bcaafd6605b`. These tests are not a replacement for in-browser checks.

## Not verified; do not label production-complete

- Independent tabs launcher extracted and regression-tested as a universal shared module (currently Character application-specific).
- Live native Idea/Style transfer, Vision text routing, all edge cases and Android behavior.
- Promotion of Bridge `dev` to `main`; integration into publicly published Perchance generators other than the operator's local/staging tests.
- Multi-tab interception, hostile-frame, launch replay, expiry, navigation, duplicate send, offline/blocked popup, output locking and all schema mismatch regressions.

## Before approving production deployment

1. Confirm backup of both Perchance HTML versions, native Card export and immutably pinned GitHub commit.
2. Compare current live Image HTML against staging patch; **do not replace the full HTML with an older snapshot**.
3. Confirm `window.parent.opener` source matching, launch ID correlation, exact `origin` and `source` on *both* directions of the bootstrap.
4. Test send once, no duplicate; slot occupied/full; refusal/cancel; timeout/unknown outcome and stale-tab navigation.
5. Browser tests after the final packaged change; confirm Image composition remains after closing Character.
6. Make a separate reviewed promotion decision. Rollback by restoring prior HTML and loader pin; manual Card import remains possible.

## State of this branch

This staging branch **documents and freezes the expected integration boundary**. It does not modify the working wire protocol or silently deploy any application. Future Idea/Style work must depend on these boundaries, then undergo its own browser acceptance.
