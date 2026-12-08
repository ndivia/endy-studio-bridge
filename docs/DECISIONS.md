# Decisions and roadmap

## Agreed architecture
- Shared bridge, independent Studios, Image-owned composition.
- Five fixed Character fields; empty fields retained; native identity preserved; no automatic replacement.
- Independent Idea cardinality; eight individual compositional subjects is a proposal, not frozen.
- Prompt quality independent of Perchance image fidelity.
- Vision text-only; native Perchance Vision continues without bridge dependency.
- Preserve legacy metadata and current production integrations; no mandatory backend.
- Companion optional and independent; no creative data access in Foundation.

## Candidate technical choices
- Card 1.1, subject01–subject05, nativeSection wrapper, instanceId/revision, binding metadata.
- Bridge 1.0, postMessage, exact-origin handshake, acknowledgement semantics, initial timeouts and size limits.
- ENDY_CARD PNG keyword, legacy read compatibility.
- Schema validation plus application-level rules; no native-data reconstruction.

## Repository status
Idea main and dev consolidated with original commit history; old Dev publication retained until permanent test deployment is verified. Semantic Resolver archived. No changes to these repositories in this milestone.

## Roadmap
1. Foundation documentation and candidate structural schemas.
2. Synthetic fixtures, validation and migration tests; inspect actual Character, Idea and Style exports.
3. Isolated two-window cross-origin POC, including Perchance sandbox/mobile.
4. Send to Image, then edit, library and randomizer; regressions and SAVE EXT integration.
5. Versioned distribution only after approval and tests.
