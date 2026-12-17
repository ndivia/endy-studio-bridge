# Direct Window Browser Lab (development only)

This lab uses **real browser windows**, the shared direct Window adapter, Bridge 1.0 and Card 1.1 insertion, but **synthetic data only**. It does not import any Image/Character application, libraries or real creative content.

## Run locally

From the repository root on the `dev` branch, start `python3 -m http.server 8000`. Open `http://localhost:8000/poc/direct-window/character.html` in a browser. The localhost origin is intentionally accepted **only within this test lab** (the underlying adapter still requires HTTPS except when explicitly configured for loopback; the current adapter does not enable loopback, so use HTTPS preview as described below).

**Recommended:** use an HTTPS Codespaces forwarded port / trusted HTTPS preview of the `dev` repository and open `/poc/direct-window/character.html` there. Do not assume GitHub Pages serves the `dev` branch.

1. Click **Open connected Image**. The Image window should report ready and Character should report connected.
2. Click **Send synthetic Character** five times. Image should show five distinct slots.
3. Click again. It must report a rejection and Image must remain at five slots.
4. In Image, click **Open second Character**. It should connect independently. Repeat the test using a new Image session or with remaining slots; verify Image keeps existing contributions.
5. Test closing/reopening, browser tab suspension, desktop and Android. A popup blocker or lost opener is a **failure of this route**, not permission to fall back to broadcast creative data.

This is a **connected-window** test only. Independently bookmarked Image tabs still lack a trusted Window reference. Same-origin browser pages are not isolated from other same-origin scripts; do not treat this as proof of hostile same-origin confidentiality. No production deployment or real data.
