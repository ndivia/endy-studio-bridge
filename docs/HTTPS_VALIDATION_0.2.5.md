# Perchance HTTPS validation — 0.2.5-dev

Date: 2026-12-09. Runtime candidate eef772a5ef393e9b9750715df0d458620021b926; isolated Pages publication commit 058ff5884d17745a84a3f57e641af1cddc4a330d. Stable root runtime unchanged. CI run 48330478156 successful (48 tests in suite). Earlier loopback results: docs/LOCAL_VALIDATION_0.2.4.md.

Operator-confirmed Chrome desktop, Perchance synthetic lab to GitHub Pages:
- Exact effective origin https://1a905f666eb4a1ae7c6dcf1a8ba293fb.perchance.org, same as observed December 8; candidate modules loaded, idle.
- Automatic popup open, editor.available, hello/ready, complete. Log timestamps 15:09:56.776 to 15:09:57.459 (683 ms observed one run); hello to ready 23 ms. No general performance guarantee.
- Two synthetic transfers, invalid slot blocked, foreign-session request ignored, corrected status hint: confirmed.
- Logical close in both directions, new session on reopen, subsequent transfer, physical popup close: confirmed.
- Actual pinned legacy 0.2.2 core manual hello, synthetic transfer, expected lack of logical-close notification: confirmed.
- 7/7 test groups reported successful by operator, not independent browser automation. Earlier 10/10 same-origin and 7/7 cross-origin loopback groups also reported.

Scope: synthetic lab only; accepted does not mean applied. No live Image Studio or Character editor transfer, no mobile test, no generalized origin stability guarantee, no large-reference transfer. Exact Image staging origin and separate Character HTTPS staging/storage isolation remain to be configured. Desktop infrastructure gate for starting Native Send development passed.
