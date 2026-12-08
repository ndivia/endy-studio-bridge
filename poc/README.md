# Interactive Bridge Test Lab 0.2.1

Synthetic, standalone browser POC. Serve the repository root over HTTPS or loopback HTTP, then open poc/index.html. Do not open via file://. No credentials or real Cards. The Character page asks the operator to confirm the caller origin; this manual lab mechanism is not a production authorization design.

1. Open Character window; approve the synthetic connection in that window.
2. Return to Image and click Connect after the Character page loads.
3. Character: Send synthetic Character. Expect accepted, Image count 1, and JSON payload.
4. Send again intentionally: count 2 (distinct request IDs).
5. Test invalid payload: expect local INVALID_PAYLOAD; Image count unchanged.
6. Close the peer or disconnect; a fresh Open and Connect is required. Local disconnect is not a remote close signal.
7. For actual cross-origin testing, serve the same tree at two distinct origins, e.g. localhost:8000 and localhost:8001, and enter the second origin's poc/character.html URL. Different paths on GitHub Pages are same-origin, not cross-origin.

This lab does not send a complete Card, only a native contribution envelope. The synthetic accepted response is not a persisted slot mutation. The log shows transport-accepted message headers, not rejected foreign-origin events. Actual Perchance sandbox, popup restrictions, mobile and personal storage remain untested. No automatic production publication.
