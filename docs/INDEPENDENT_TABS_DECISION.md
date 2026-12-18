# Independent tabs: transport decision record (2026-12-18)

## Verified

The synthetic Direct Window lab connected Character → Image on desktop and Android. Five contributions were accepted; the sixth was rejected; Image showed 5/5. A second Character sender connected on desktop and was rejected while the slots were full. This does **not** prove bookmarked, independently opened tabs can communicate.

## Constraint

A BroadcastChannel discovery announcement cannot provide a usable `Window` reference to an independently opened tab. Do not send creative payloads over the existing shared discovery channel; the Window route requires an exact trusted origin and a verified peer window handle.

## Candidate, not approved for implementation

A user-launched Session Hub could open Image and auxiliary studios, retain window references, and broker direct connections. It would require launching/reconnecting via the Hub and would **not** automatically attach independently bookmarked tabs. The product decision between mandatory independent-tab support and accepting a Hub remains open. No Hub code is added by this update.

## Current change

Explicit `SLOT_FULL` from the receiver is returned as `SLOT_FULL`; all other handler exceptions remain generic `HANDLER_ERROR` to avoid leaking internals. No auto-generation, overwrite, backend, or new creative-payload transport is introduced.
