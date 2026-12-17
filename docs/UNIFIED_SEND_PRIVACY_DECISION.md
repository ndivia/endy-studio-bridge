# Unified Send — privacy decision and minimal next step
Date: 2026-12-17. Applies to Bridge development only; no production modification.

## Verified technical distinction
The existing `poc/unified-send` lab is successful for synthetic desktop/Android discovery and routing. The consolidated synthetic adapter has passing CI. These results establish reachability, **not** confidential or authenticated delivery.

The new negative tests demonstrate two concrete threats in the same-origin shared relay: a third client can observe discovery and existing Bridge envelopes; it can also forge a `found` response using a victim's instance UUID. An instance UUID is a routing label, not a secret credential. The synthetic validator continues to block actual creative payloads. These are deterministic simulated-adversary tests, not a claim that the real browser has been penetration-tested.

## Decision
1. Keep the existing `createWindowTransport` for actual creative payloads when the application holds a **trusted Window reference** and an **exact, authorized HTTPS origin**. Its origin/source checks already exist. The Bridge handshake and Card validation remain unchanged.
2. Keep the optional Unified Send discovery relay **synthetic-only**. Do not send real Card, prompt, references, image data, library records, secrets, or authenticated payloads through BroadcastChannel or its relay iframe. No `allowRealData` flag or unsafe opt-out.
3. For an independently bookmarked Image tab, discovery may list instances, but it does not grant a Window reference or a confidential channel to the selected tab. No safe direct delivery follows automatically. Offer explicit opening of a connected Image window (a fresh user gesture) or manual Card transfer until an authenticated private route is demonstrated.
4. Do not invent a backend, preload requirement, new Card protocol, or crypto handshake as a speculative workaround. If future functionality genuinely requires arbitrary bookmarked-tab private delivery, evaluate constraints then, with separate approval.
5. The receiver Image alone owns commit, Card/UI sync, slot selection, application-level status and unknown-outcome reconciliation. Bridge transports only.

## Test evidence
- Original Unified Send 0.1: six synthetic tests and user-reported desktop/Android browser trials.
- Shared synthetic adapter: same six tests imported into the main test suite.
- `tests/unified-send-privacy.test.mjs`: attacker observation, spoofed discovery, real-payload denial, direct Window origin/source enforcement.

## Integration checklist (real data, only via direct trusted Window)
- Both ends agree exact effective origins, and a real Window handle is obtained from a user-initiated launch or another demonstrably trusted relationship.
- Handshake, session ID and capability negotiation pass with no wildcard origin and no broadcast of creative content.
- Explicit user send, selected Image instance, Image atomic commit before `applied`, no automatic retry after timeout.
- Desktop and Android browser validation with disposable content, including reopen, two Image windows and suspended tabs.
- Preserve Card 1.1 and original generator features. No public deployment until approved.
