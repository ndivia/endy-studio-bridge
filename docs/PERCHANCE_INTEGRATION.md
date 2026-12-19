# ENDY Bridge — Perchance integration, validated flows (2026-12-19)

Status: **architecture and interface contract consolidated in staging**. The browser test is operator-reported, not an automated cross-browser certification. This document does not deploy or alter any Perchance generator.

## Runtime boundaries

The visible `perchance.org/<generator>` tab is not the native generator script context: the real app runs inside an effective-origin iframe. These are distinct WindowProxy and origins. Never infer trust from the top-level `perchance.org` URL.

Observed effective origins during the tests:
- Image: `https://3dafbbb85bce714e59299643c4bc58e7.perchance.org`
- Character: `https://2ba2ea51d9fbabd0100355ea57e46627.perchance.org`

Treat these as reviewed deployment configuration, not general discovery or permanent platform guarantees; update through an audited allowlist when deploying another copy.

## Flow A — Image opens a specialist (native embedded editor)

1. User opens an editor from Image.
2. Image creates an iframe with a stable `contentWindow` and an exact allowed editor origin.
3. Image creates an Image-side receiver, launch ID and transport tied to that WindowProxy, and awaits the editor's availability announcement.
4. The editor uses `window.parent` only in an explicitly connected/embedded launch with the expected launch ID and verified Image origin.
5. The Bridge handshake negotiates capabilities. Editor sends its native contribution, and Image validates and commits **only** the owned slot. A confirmed commit returns `applied`.
6. Closing the embedded editor terminates the connection; Image, the composition and unrelated slots persist.

**Operator verification:** Character → Image native embedded send and correct slot application passed.

## Flow B — standalone specialist opens Image in independent tab

1. User clicks Send to Image in the standalone editor.
2. Confirmation describes **opening a new Image tab AND sending the current contribution once connected**. No transfer or external opening on cancel.
3. On confirmation, the editor captures an immutable, validated contribution snapshot. A *single* `window.open` occurs synchronously within this gesture. URL contains only a fresh launch ID, not content.
4. Image loads in its own tab and effective iframe. The iframe can address the opener through `window.parent.opener` when the browser preserves it. This is a *candidate WindowProxy*, not authority.
5. Image sends a bootstrap message directly to the opener WindowProxy, explicitly targeting the configured specialist origin. The specialist verifies `event.origin`, `event.source` belongs to the **specific just-opened tab**, and the matching launch ID. It binds that exact `event.source` as peer. No arbitrary iframe indices, discovery channels or `*` target.
6. Image also validates the incoming acknowledgement's origin, source and launch ID. A new one-to-one transport then performs the ordinary Bridge 1.0 handshake. Query parameters alone convey **no authorization**.
7. Only after a negotiated `contribution.apply` session becomes ready, specialist sends the captured contribution **once**. Image applies it to its owned slot, acknowledges `applied`, and remains an independent work tab.
8. Timeout, disconnect, unknown outcome or error: retain source work; **never automatically retry**. Prompt the user to inspect Image before manually sending again. A new tab/session needs a fresh launch ID and handshake.

**Operator verification:** Character Standalone → Image independent tab, handshake and real contribution passed. A later one-confirmation automatic transfer passed, approximately 1s after Image opened. The native Character staging code is in `ndivia/endy-character-studio`, branch `feature/independent-tabs-staging-20261219`, last observed working commit `64e29a934a34403477fbe5cfb8496bcaafd6605b`. This repo's shared Bridge library has not been republished on the basis of those tests.

## Data ownership and permitted operations

| App | Operation | Destination |
| --- | --- | --- |
| Character | `contribution.apply` | First available Character subject01–subject05, or explicit validated destination |
| Idea | `contribution.apply` | Idea section only — adapter not yet browser-validated |
| Style | `contribution.apply` | Style section only — adapter not yet browser-validated |
| Vision | `text.apply` only when explicitly selected | Image free-text input, never a native Card section |

Character/Idea/Style own their native data. Image owns the destination Card and prompt composition. No specialist may overwrite another's section. No generation is automatically triggered by Bridge transfer. Manual import/export remains the fallback.

## Why not use a generic relay?

- `window.opener` inside the native Image iframe was **null**, while `window.parent.opener` was available in the tested setup.
- A generic parent tab is not the same WindowProxy as the editor iframe; sending to a wrapper with the editor origin misses the target.
- `opener.frames[0]` is fragile and not an identity check. The successful test used a direct opener target.
- Do not use shared-origin BroadcastChannel, arbitrary tab enumeration or embedded HTML forwarding as an authorization surrogate.

## Limits

Operator tests do **not** establish: mobile support, storage across navigation, permission model for arbitrary third-party frames, strong authentication against hostile same-origin scripts, multi-tab race behavior, resilience to Perchance origin changes or complete negative-case handling. Review these before release promotion.
