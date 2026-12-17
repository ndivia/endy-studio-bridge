# Direct Window sessions — development-only consolidation

This optional adapter composes the existing exact-origin Window transport, the existing Bridge 1.0 handshake and the existing origin allowlist. It does **not** create another protocol, server, Card format, storage channel or discovery system.

Use `createDirectWindowSession` only when the caller already has an actual trusted Window reference (such as `window.opener` after a user-initiated launch), and the remote **effective** origin is explicitly authorized. The caller must arrange the recipient listener before the initiating `connect()` request. Do not treat a query parameter, instance UUID, BroadcastChannel announcement or a guessed named window as proof of identity. Never send creative payloads over the shared synthetic relay.

Tests exercise the actual Bridge and Card insertion with simulated browser windows, including exact origin/source checks, a successful applied acknowledgment, five sequential inserts and rejection of the sixth. These are **not** real Perchance desktop/Android tests.

## Limitations and next browser gate

A separately bookmarked Image tab cannot be given a trusted Window reference by BroadcastChannel discovery. This adapter does not solve that case, does not discover tabs, and does not guarantee a single Image tab when the sender has no window relationship. A fresh connected Image tab launched from a user click is the safe fallback pending further browser validation.

Next: create an isolated, synthetic-only Perchance/browser demonstration of the direct Window route; validate source/origin, opener retention, readiness, multiple independent senders, tab suspension and Android. Do not activate native data until those checks pass. Preserve the existing public Image/Character behavior and keep production branches unchanged.
