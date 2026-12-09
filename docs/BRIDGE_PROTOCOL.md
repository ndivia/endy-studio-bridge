# ENDY Bridge Protocol 1.0 — candidate

Status: desktop synthetic transport/lifecycle validated in 0.2.5 candidate; actual Studio integration pending. Independent of Card version. Image-centric topology; no direct specialist-to-specialist creative exchange.

## Envelope
Required keys: protocol (endy.bridge), version (1.0), id, sessionId, source, target, type, action, replyTo, payload. IDs are UUIDs; source/target are image, character, idea, style or vision. Type is request, response, event or error. Request replyTo is null; response/error replyTo references the initiating request ID. Events may reference a request. Payload is a JSON object; binary assets deferred until a separate validated extension. Never serialize a Window, function or object URL.

## Initial handshake
Open from an explicit user gesture. Initiator retains WindowProxy, exact configured origin and fresh random sessionId. Send session.hello request with supportedVersions and capabilities; receiver must verify expected window and configured origin before binding the session. session.ready response correlates to hello and returns selected version and supported actions; only then accept creative requests. Bootstrap hello uses candidate version 1.0; incompatible negotiation fails closed. Each new navigation/reconnect requires a fresh handshake. session.close is an optional negotiated event in the 0.2.5 candidate; session.ping remains reserved. See INTEGRATION_READINESS.md. No permanent heartbeat required. Initial timeout proposals: 30s handshake, 10s ordinary request, configurable for long work. Mobile/background throttling must be tested.

## Actions
- contribution.apply: Character, Idea, Style -> Image. Payload carries destination, native section, and compiled contribution already present in nativeSection (no divergent duplicate required). Image validates and requests confirmation before replacing different content. Character destination identifies a field; if omitted Image chooses a free field or asks the user. Never generate automatically.
- text.apply: Vision -> Image Free Prompt Editor. Payload carries text and optional profile; never native Card data.
- contribution.edit: reserved for Image -> specialist. Include slot, instanceId, expectedRevision, nativeSection. Return edited contribution via correlated response after user approval. Cancel preserves original.
- library.query, library.get: reserved read-only requests to the owning specialist, with explicit user permission for personal libraries.
- randomize.generate: reserved request to original specialist engine, honoring locks and composition context.
- session.close: optional negotiated best-effort event (not request); session.ping reserved.

The POC implements handshake and synthetic contribution transfer only. No library, randomizer or native editor changes before tests.

## Acknowledgement and errors
A receiver may emit a correlated event with payload.status = received after structural validation. Final response with payload.status = applied means committed; payload.status = cancelled means user declined. For POC use status = accepted for a validated test payload, never claim a real slot update. Errors have payload.code and a non-sensitive message. Suggested codes: INVALID_MESSAGE, UNSUPPORTED_VERSION, UNSUPPORTED_ACTION, INVALID_PAYLOAD, SLOT_FULL, REVISION_CONFLICT, PERMISSION_DENIED, BUSY, TIMEOUT, DISCONNECTED. Invalid origin/source messages are ignored without reply. Correlate by session and request; cache terminal result per request ID for bounded session lifetime; duplicate in-flight requests do not execute twice. Timeout is unknown outcome, not proof of failure; never blindly retry a mutation. Reconcile or ask user.

## Compatibility
Version negotiation and action allowlists gate execution. Unknown Card fields pass through losslessly; unknown bridge actions fail closed. Keep existing Vision and Idea integrations intact until new adapters pass regression tests. Pinned desktop-validated candidate; no production runtime release yet.
