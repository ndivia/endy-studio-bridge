# Unified Send — consolidation gate (2026-12-17)

Decision: the desktop/Android synthetic Unified Send 0.1 test is accepted as evidence for discovery of independently opened Image instances, multiple senders and receivers, selection, and reconnection. It does **not** establish authorization or confidentiality.

## Boundary

- Bridge remains communication only. Image owns Card mutations, subject slots, prompt composition, libraries and application-level acknowledgements.
- Reuse the existing Bridge 1.0 envelope and Card 1.1; no new backend, preload requirement, Card format, or redundant engine.
- Discovery is an optional transport adapter. Do not couple the core Bridge to BroadcastChannel, Perchance UI, or Image state.
- The synthetic-only adapter is exposed as `src/unified-discovery-synthetic.mjs` to allow shared test imports. The original POC remains unchanged. This is **not** a production transport.

## Security gate before real data

1. Establish an authenticated peer identity and explicitly authorized origin for each recipient. Instance UUIDs, a channel name, an iframe parent origin, or an untrusted URL parameter are **not** authentication.
2. Prove that other same-origin GitHub Pages clients and other Perchance generators cannot read or spoof real messages. BroadcastChannel on the shared origin does not provide this property; no real data may cross this relay.
3. Bind each connection to the selected Image instance, source window or equivalent authenticated peer, fresh session ID and negotiated capabilities; reject stale, replayed, forged and cross-instance messages.
4. Minimize discovery announcements to non-sensitive metadata. Do not put prompts, Card contents, references, images, libraries, or persistent secrets into discovery traffic, URLs, storage or logs.
5. Enforce payload size/shape and authorization before any Image mutation. Timeouts have unknown outcomes; do not silently retry. Explicitly handle tab suspension, navigation and close/reopen.
6. Validate desktop and Android in isolated test generators, including a hostile same-origin peer and two Image instances, before enabling any real payload. If privacy cannot be established without a server, keep the direct authenticated window transport and manual Card/copy fallback; do not weaken the gate.

## Next implementation slice

Define and test the optional discovery interface (scan, select, connect, close) independently of the Bridge core. Compare a privacy-preserving direct-window route with the experimental relay. Only after the gate passes may native Character/Idea/Style/Vision payloads be enabled. Existing production integrations stay untouched.
