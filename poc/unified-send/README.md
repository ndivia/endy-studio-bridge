# Unified Send to Image — synthetic Perchance lab 0.1

Isolated additive test path; no production app or Bridge protocol changes. Reuses the existing published Bridge 0.2.2 core and Card 1.1 validation. The separate lab discovery wrapper addresses an instance UUID and transports only existing Bridge envelopes for synthetic Character data. It does not interpret or change Card schema. The core will be aligned with the actual integration candidate separately.

## Perchance setup (two temporary generators)

Create two blank generators (not the official tools):
- `endy-send-image-test`: paste `image-html.txt` into the HTML editor.
- `endy-send-character-test`: paste `character-html.txt` into the HTML editor.

The list editor can contain a plain unused entry: `title = Unified Send Test`. Save each generator. The Character snippet's Image URL must match the actual temporary generator slug if different. The page shows its effective origin and instance ID. Do not enter real prompts or personal data.

## Test sequence

1. Open Image and Character by their independent URLs (not via one another). Wait for Ready. Record that their effective Perchance origins differ. In Image, change the local note using synthetic text only.
2. On Character, press **Send to Image**. Verify the first free Image slot is populated, the note is unchanged, and Character confirms delivery.
3. Open a second Character tab and send. Verify that the second slot is filled. Open a second Image independently; Character should offer both instance IDs; choose one and confirm only that instance changes.
4. Close all Image test tabs. Send. Confirm no response, not a proof of absence. Tap **Open Image test** (a second user gesture prevents reliance on expired popup activation); after Image is ready, return to Character and Send again.
5. On desktop and Android, repeat with background tabs and bookmarks. Test five full slots; a sixth send must fail without overwriting. If timeout occurs, inspect Image before manually retrying; no automatic mutation retry.

## Safety and scope

The GitHub Pages relay uses a distinct BroadcastChannel, exact parent Window and per-mount parent origin binding; the fragment is not a trusted-origin allowlist. Same-origin channel peers can observe or spoof messages. The wrapper rejects all except known synthetic fixtures and the minimal existing Bridge handshake/result payloads. NEVER send actual prompt, Card, personal library or images using this relay. Before production, evaluate origin allowlists, origin/partitioning stability and a suitably private authenticated transport. This lab makes no guarantee of finding background-suspended tabs, forcing tab focus, or opening Image in one tap if there is no response. Acknowledgment indicates only synthetic commit. No backend/storage/AI. Temporary generators can be removed after testing.

## Automated checks

From the repository root: `node --test poc/unified-send/network.test.mjs`

6 passing tests in the simulated asynchronous transport with actual published Bridge 0.2.2/validation code, not Android or live Perchance end-to-end.
