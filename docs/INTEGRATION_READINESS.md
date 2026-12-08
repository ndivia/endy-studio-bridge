# Integration Readiness 0.2.3 — development candidate

Independent workstream; Image Studio 0.7.1 adopts five slots/Card 1.1 locally, then 0.7.2 is the convergence target. Character Studio 0.4.3-dev currently pins Bridge 0.2.2 at 610bf2fac3729eca47c868ae97e29248f5bf3fbf. Do not silently replace that runtime. This branch is not a deployment.

## Origins and staging

Observed effective origin of the Perchance Bridge Test Lab on 2026-12-08: https://1a905f666eb4a1ae7c6dcf1a8ba293fb.perchance.org . This is evidence for that lab only, not an authorization for Image Studio. Obtain the actual Image 0.7.2 frame origin and confirm stability across reloads before adding it to the editor's exact environment-specific allowlist. No wildcard or generic *.perchance.org trust, and no origin learned from URL parameters. The shared helper accepts explicit allowlists supplied by deployment owners. Keep production and staging origin lists separate. Use isolated loopback origins with disposable profiles for local testing, or a separately authorized HTTPS staging origin for Perchance end-to-end testing. No staging host is assigned yet. GitHub Pages paths share storage; do not stage the existing Character editor at the production origin without isolation.

## Optional launch/bootstrap (separate control protocol)

Image opens a trusted editor URL from a user gesture, retains WindowProxy, and adds parentOrigin and a fresh random bridgeLaunchId (UUID). Neither is proof of trust. Editor validates origin against fixed configuration and requires window.opener. Both use the shared window transport for exact source/origin checks. Image installs a readiness listener; editor installs its bridge listener first, then announces {protocol:"endy.bridge.bootstrap",version:"1.0",type:"editor.available",source:"character",target:"image",launchId:...}. Other specialist roles follow the same shape. One matching notification triggers Image connect(); no creative data in this control message. A successful session.hello/ready is still required. Use a bounded UI readiness timeout and explicit manual Connect fallback for legacy peers; do not retry mutations. Dispose listener on readiness timeout, new popup or navigation. This helper does not implement the popup UI or timers. An old peer ignores the bootstrap frame. If bridgeLaunchId is absent, use manual Connect.

## Optional lifecycle capability

Bridge envelope version stays 1.0. Both sides may advertise session.close in capabilities. Only after negotiation, explicit local close sends a best-effort event session.close with active session, null replyTo and empty payload. Receiver closes locally without echo. This is not a request or proof that pending work was cancelled. In-flight mutations may have committed; reconcile after disconnect. Old peers do not negotiate this capability; retain popup polling and existing timeout behavior. No heartbeat or automatic reconnect.

## Native Character integration

The first production-shaped operation remains contribution.apply with payload {destination:{kind:"character"},nativeSection:makeCard(state).character}. Image assigns slot/instance/revision; no overwrite without explicit decision; applied only after commit. Character 0.4.3-dev remains on the original contract until joint review. Card 1.1 unchanged. Send requires explicit action; no automatic sending or generation.

## Payload budget

Keep the existing conservative 1 MiB envelope validation (including base64 and overhead). References up to 5 MB in Character exceed it; preserve full manual export and report SIZE_LIMIT, no silent stripping/compression. A future asset transport needs bounded aggregate size, integrity checks, cancellation, expiry, authorization and atomic commit. Not implemented in this candidate.

## Acceptance

Unit tests cover origin allowlists, launch context, one-shot readiness, automatic handshake via simulated transport, negotiated close and old-capability fallback. Real browser checks still required: reload/origin stability, isolated staging, auto handshake, popup close, logical close, old 0.2.2 peer, real Character reference data, mobile. No production changes.
