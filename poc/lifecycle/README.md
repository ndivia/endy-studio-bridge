# Lifecycle Lab 0.2.4-dev

Development-only synthetic browser lab. Serve repository root from dev; do not change production Pages. In Codespaces, create from dev, run python3 -m http.server 8000, forward port privately, open /poc/lifecycle/ in the forwarded browser URL. No real library or storage. For local different-origin testing, serve the same tree on loopback ports 8000 and 8001 and select the second origin in the parent. HTTPS preview uses its own exact origin; no arbitrary remote origin from a query. Codespaces popup/opener behavior is not guaranteed. 

1. Open editor · automatic; expect ready on both without Manual Connect, and session.close negotiated.
2. Send synthetic Character twice: count +2. Invalid slot and foreign-session request: count unchanged. The latter is a deliberate lab-only bypass of the outgoing session API, not a bypass of receiving validation.
3. Disconnect logically in Character; both closed, popup stays open. Reopen, check fresh session ID and send again. Disconnect logically in Image; both closed. Reopen and physically close popup; Image closed.
4. Open legacy 0.2.2; wait until child is idle then Manual Connect. Send, expect accepted; session.close is not negotiated. Logical close does not notify legacy peer; physically close/reopen to recover.
5. The count is cumulative until reload. No persisted data or actual slot mutation.

Legacy bridge and validation modules are exact source copies from 610bf2fac3729eca47c868ae97e29248f5bf3fbf, isolated to this lab; they are not an independent implementation. The legacy lab uses current unchanged window transport and current lab UI, not the complete historical Character adapter. The browser test is manual; Node tests use simulated transports. Foreign-session replay from an actual prior session is covered in Node tests. Readiness timeout enables manual fallback, not automatic retry. No deployment from dev is configured.
