# ENDY Studio Bridge

Shared communication infrastructure for the ENDY Creative Studio ecosystem. **Image owns the composition; specialist tools remain independent.**

The core repository implements Bridge 1.0 messages, validated native Card contributions, exact-origin Window transport, handshake, capability negotiation and correlated acknowledgements. Application-specific browser bootstrap and UI remain in the native tool adapters.

## Implementation and status (19 December 2026)

- **Character ↔ Image:** native Perchance embedded editor and independent-tab transfers have both passed operator browser tests; one-confirmation automatic transfer passed as well. This does **not** certify all error paths or mobile support.
- **Idea / Style:** adapter contract defined, but native browser integrations not yet validated.
- **Vision:** text-only integration remains separate from the native Card contributions.
- **Public deployment / release:** not implied by this documentation; application staging, immutable pinning and rollback remain separate gates.

### Integration references

- [Verified Perchance window/iframe topology and two launch flows](docs/PERCHANCE_INTEGRATION.md)
- [Common specialist adapter contract](docs/ADAPTER_CONTRACT.md)
- [Release and regression gate](docs/RELEASE_GATE_2026-12-19.md)

### Protocol and security references

- [Card protocol](docs/CARD_PROTOCOL.md)
- [Bridge protocol](docs/BRIDGE_PROTOCOL.md)
- [Transport](docs/TRANSPORT.md)
- [Security](docs/SECURITY.md)
- [Decisions](docs/DECISIONS.md)

Card versions, Bridge versions and tool runtime releases are separate. No ambient discovery, backend or automatic sending without a user-confirmed launch. Manual Card import/export remains a fallback.

## Tests

`npm test` (Node.js 20+). These automated tests do **not** exercise the real Perchance iframe sandbox; browser results and additional negative-case verification are recorded separately.
