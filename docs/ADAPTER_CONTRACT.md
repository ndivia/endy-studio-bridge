# ENDY Bridge — minimal editor adapter contract

Status: staging reference for implementing Idea/Style without copying Character UI or storage code.

## Required specialist surface

An editor provides:
- `kind`: exact `character`, `idea` or `style` identifier.
- `isReady(): boolean`: whether native data is initialized.
- `getNativeSection(): object`: validated **native** Card section owned by that editor, not reconstructed from compiled prompt.
- `onBridgeState({state,note,canSend})`: UI status and availability.
- `onUserSend()`: user-initiated entry point; standalone may confirm an open+send operation.
- `dispose()`: remove listeners, timers, handlers and transport when navigating/closing.

The adapter wraps that surface. **It does not own** specialist data, generator settings, global composition state or the editor's library.

## Modes

`embedded`: Image launches editor and is handshake initiator. Editor is responder. The editor must only bind to the exact trusted Image parent WindowProxy associated with the launch.

`standalone`: editor operates normally without Image. Once user clicks Send and confirms, it opens an independent Image tab and becomes handshake initiator for the newly established peer. The one-confirmation operation captures contribution data before opening and sends it once upon successful connection.

`manual`: no Bridge connection; native export/copy available.

Do not key a security decision solely on `view=...`, `parentOrigin` or `bridgeLaunchId`; verify the actual window relationship, allowed origin and fresh handshake.

## Payloads and acknowledgements

The shared creative envelope remains Bridge 1.0. For native section transfers use `contribution.apply` with `{ destination, nativeSection }`, validated by the owning Image handler. No additional encoded text duplicate unless mandated by native Card schema. The result `applied` means the target Image Card has been updated and rerendered, not merely received. Reject unowned sections, unknown actions, overlarge payloads, unavailable/free-slot conflicts and incompatible native versions **before modifying Image**.

Specialists must not implement an Image Card mutation themselves. Image retains a single dispatch and native Card validator per destination. Add Idea and Style routing to the existing Image receiver rather than creating new generic unreviewed mutation code.

## Transport interface

Use the already established `createWindowTransport({localWindow,peerWindow,peerOrigin})` and `createBridge({transport,local,peer,initiator,capabilities})`. The specialist should provide an exact peer WindowProxy obtained from the user-initiated launch flow; there is no ambient peer discovery API. Keep bootstrap (launch ID and availability) separate from the creative envelope. A request timeout has **unknown outcome** and must not trigger automatic resend.

The current working one-confirmation UI belongs to Character's application adapter; it has **not** yet been extracted into a tested, reusable library function. Future extraction must preserve equivalent security and browser behavior and pass Character's regression before use in Idea/Style.

## Integration checklist per specialist

1. Audit native export schema and authoritative slot ownership.
2. Keep standalone editor fully functional with Bridge unavailable.
3. Implement embedded flow, verify native target origin and first real contribution.
4. Implement standalone independent-tab flow with separate confirm/cancel, fresh launch ID, exact peer checks, snapshot and one-shot send.
5. Run error cases (timeout/unknown outcome, full/locked slot, concurrent tabs, oversized/invalid native data, close/reopen, stale launch ID).
6. Run browser test on effective Perchance origins and mobile as applicable.
7. Pin immutable source commits and preserve rollback path. Do not silently promote staging to public.

## Exclusions

No backend, paid API, shared creative datastore, uncontrolled preloading, library sync, character-to-idea direct requests or Vision Card slot. Library Bridge, edit-in-place and randomizer orchestration remain separately scoped phases, not release requirements for the **Send to Image** transport.
