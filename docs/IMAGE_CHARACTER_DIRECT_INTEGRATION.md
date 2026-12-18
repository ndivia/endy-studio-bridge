# Character → Image direct integration candidate

This is a reusable Image-side **adapter**, not an Image Studio deployment. It complements the existing Character `startCharacterBridge` adapter on the `bridge-phase-01` branch. It uses the unchanged Bridge 1.0 envelope, Card 1.1, and direct window transport. No BroadcastChannel or discovery relay carries creative data.

Image integration:
- Import `createImageCharacterSend` from `src/image-character-send.mjs` (or vendor the pinned source with the existing Bridge modules).
- Provide an exact Character HTTPS editor URL and approved effective origin.
- From an explicit click call `await controller.launch()`; `openWindow` must synchronously open the URL and return its WindowProxy.
- Character already reads the launch context, announces `editor.available`, and sends `makeCard(state).character` after the user presses Send.
- Implement `applyCharacter(nativeSection,destination)` **inside Image**: preview/confirm, choose an allowed slot, commit Card/UI/compiled prompt atomically, return `{status:'applied'}` only after commit; return `cancelled` if declined. No generation.
- Use manual Card fallback if popup is blocked, no ready handshake, oversized payload, or Image is not in a trusted window relationship.

Limitations: the adapter does not find a bookmarked Image tab, implement Image Card/UI state, persist data, or validate live Perchance origins. It must not be presented as a completed production integration. CI tests use mocked windows and real Bridge code; desktop/Android live Image verification remains outstanding.

Security: exact origin + WindowProxy source, one launch nonce for bootstrap correlation, negotiated session; launch nonce is not a standalone authentication secret. Keep real data off the synthetic relay.

The reusable adapter now bounds the wait for editor.available separately from the handshake (readinessTimeout, defaults to handshakeTimeout). A reachable editor opened by its controller is focused without navigation; closed or timed-out sessions are released and can be reopened on another explicit click. No automatic retry or discovery. Existing Image receiver implementations need not be replaced.
