# ENDY Card — 1.1 candidate

Status: proposed wire-independent persistence contract, not a released replacement for Card 1.0. Based on Master Architecture 1.2 (retained by 1.3 candidate) and Image Studio 0.7 integration notes.

## Envelope
All six fields are required: protocolVersion, metadata, character, idea, style, references. The last five are objects. Unknown fields and sections survive round trips unchanged. The character object always includes subject01 through subject05. An empty field is exactly an empty object. Each occupied field has instanceId (unique within the composition), revision (nonnegative integer), nativeSection (the complete original Character section), and optional libraryId. The wrapper deliberately avoids modifying the existing native section. Lock state and binding are proposed Image-owned metadata, not specialist native data.

Native sections must originate in their respective editors. Their nativeData and promptContribution remain opaque to the bridge. Character 0.4.2 uses a nativeData object and a promptContribution object; actual compilation/profile compatibility is checked by the adapter. Idea and Style payload contracts require real exports before being frozen. Vision never manufactures native data.

## Import and editing
- Import of Card 1.0 single-character section: place the entire section into an explicitly chosen empty field (first free by default); assign a fresh instanceId and revision 0. Preserve other sections and unknown fields. Empty incoming sections do not clear existing work.
- A 1.0 specialist export may be produced as an explicitly selected single-subject projection; retain the complete composition on the Image side. Do not silently downgrade a multi-subject card or overwrite a conflicting slot.
- Image 0.7 imageStudio.slots is a temporary compatibility extension, not canonical. When canonical single-character data exists, it wins over the corresponding duplicate. If multiple native characters are present only in the extension, migrate only after explicit review, preserve original data, and reject overflow rather than truncate. Demo text and Vision overlays remain text.
- On editing, match slot, instanceId and expected revision. Apply only the selected native contribution; preserve opaque unknown fields or reject a lossy operation. Increment revision after successful edit. Replacement gets a new instanceId. Clearing does not renumber other slots.
- A future additive capacity change requires a compatible schema/reader update. Unknown future occupied fields must never be silently discarded. Unsupported protocol versions are retained for export, not edited.

## Subject binding
Image owns explicit associations between instanceId and Idea subjectSlotId. Proposed storage: metadata.subjectBindings array of objects with those two keys. Validate unique endpoints and existence in the native scene through the Idea adapter. No semantic matching. Idea count unknown differs from zero; zero suppresses Character contributions without deleting them. Five native characters are independent of Idea's proposed eight compositional subjects and collectivities.

## Persistence
Candidate PNG keyword ENDY_CARD, uncompressed UTF-8 iTXt; legacy ENDY_CARD_DEMO remains readable. Preserve all 23 historical NDY fields as documented by Image 0.7. Generation snapshots are immutable Image-owned extensions, not editable native data. Preserve effective versus submitted parameters. No bridge IDs or session state in persisted cards. PNG and JPEG validation, metadata size limits and actual cross-Studio import require separate tests.

The JSON Schema in schemas/card.schema.json validates the candidate envelope, not the native editor internals, cross-field identity uniqueness or legacy migrations. Semantic checks remain mandatory.
