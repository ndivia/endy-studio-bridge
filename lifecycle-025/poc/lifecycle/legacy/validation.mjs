// Foundation candidate: pure JSON validation and non-mutating Card operations.
export const MAX_CHARACTER_SUBJECTS = 5;
export const SUBJECT_SLOTS = Object.freeze(Array.from({length:MAX_CHARACTER_SUBJECTS},(_,i)=>'subject'+String(i+1).padStart(2,'0')));
const studios=['image','character','idea','style','vision'];
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const own=(o,k)=>Object.hasOwn(o,k);
const empty=x=>record(x)&&Object.keys(x).length===0;
const id=x=>typeof x==='string'&&uuid.test(x);
function fail(code){throw new Error(code);}
export function assertJSON(value,{maxDepth=64,maxBytes=20*1024*1024,maxNodes=200000}={}){
 let nodes=0,bytes=0; const seen=new Set(),enc=new TextEncoder();
 function charge(s){bytes+=enc.encode(s).length;if(bytes>maxBytes)fail('SIZE_LIMIT');}
 function walk(x,d){
  if(++nodes>maxNodes||d>maxDepth)fail('STRUCTURE_LIMIT');
  if(x===null||typeof x==='boolean'||typeof x==='string'||typeof x==='number'&&Number.isFinite(x)){charge(JSON.stringify(x));return;}
  if(!Array.isArray(x)&&!record(x)||seen.has(x))fail('INVALID_JSON');
  seen.add(x);charge('[]');
  if(Array.isArray(x)){if(x.length!==Object.keys(x).length)fail('INVALID_JSON');for(let i=0;i<x.length;i++){if(!own(x,i))fail('INVALID_JSON');const p=Object.getOwnPropertyDescriptor(x,String(i));if(!p||!own(p,'value'))fail('INVALID_JSON');charge(',');walk(p.value,d+1);}}
  else for(const k of Object.keys(x)){const p=Object.getOwnPropertyDescriptor(x,k);if(!p||!own(p,'value'))fail('INVALID_JSON');charge(JSON.stringify(k)+':,');walk(p.value,d+1);}
  seen.delete(x);
 }
 walk(value,0);return value;
}
const clone=x=>JSON.parse(JSON.stringify(x));
export function validateNativeSection(x){if(!record(x)||!own(x,'nativeData')||!own(x,'promptContribution')||!record(x.nativeData)||!record(x.promptContribution))fail('INVALID_NATIVE_SECTION');return x;}
function envelope(x,v){if(!record(x)||x.protocolVersion!==v)fail('UNSUPPORTED_VERSION');for(const k of ['metadata','character','idea','style','references'])if(!own(x,k)||!record(x[k]))fail('INVALID_CARD');}
export function validateCard(x){
 assertJSON(x);envelope(x,'1.1');const ids=new Set();
 for(const k of SUBJECT_SLOTS){if(!own(x.character,k))fail('MISSING_SLOT');const s=x.character[k];if(empty(s))continue;
 if(!record(s)||!id(s.instanceId)||!Number.isSafeInteger(s.revision)||s.revision<0||own(s,'libraryId')&&(typeof s.libraryId!=='string'||!s.libraryId.trim()))fail('INVALID_SLOT');
 validateNativeSection(s.nativeSection);if(ids.has(s.instanceId.toLowerCase()))fail('DUPLICATE_INSTANCE');ids.add(s.instanceId.toLowerCase());}
 for(const k of Object.keys(x.character))if(/^subject\d+$/i.test(k)&&!SUBJECT_SLOTS.includes(k))fail('UNSUPPORTED_SLOT');
 if(own(x.metadata,'subjectBindings')){const b=x.metadata.subjectBindings;if(!Array.isArray(b))fail('INVALID_BINDING');const a=new Set(),t=new Set();for(const z of b){if(!record(z)||!id(z.instanceId)||!ids.has(z.instanceId.toLowerCase())||typeof z.subjectSlotId!=='string'||!z.subjectSlotId.trim()||a.has(z.instanceId.toLowerCase())||t.has(z.subjectSlotId))fail('INVALID_BINDING');a.add(z.instanceId.toLowerCase());t.add(z.subjectSlotId);}}
 return x;
}
export function migrateLegacyCard(x,{instanceId,slot='subject01'}={}){
 assertJSON(x);envelope(x,'1.0');if(!SUBJECT_SLOTS.includes(slot))fail('UNSUPPORTED_SLOT');
 // The temporary Image extension may contain additional native entries; never infer or drop them.
 const entries=x.imageStudio?.slots?.character;
 if(entries!==undefined&&(!Array.isArray(entries)||entries.length>1||empty(x.character)&&entries.some(e=>e?.nativeSection)))fail('REVIEW_REQUIRED');
 const out=clone(x);out.protocolVersion='1.1';out.character=Object.fromEntries(SUBJECT_SLOTS.map(k=>[k,{}]));
 if(!empty(x.character)){validateNativeSection(x.character);if(!id(instanceId))fail('INVALID_INSTANCE');out.character[slot]={instanceId,revision:0,nativeSection:clone(x.character)};}
 return validateCard(out);
}
export function addCharacter(card,nativeSection,{instanceId,slot}={}){
 validateCard(card);assertJSON(nativeSection);validateNativeSection(nativeSection);
 const k=slot??SUBJECT_SLOTS.find(k=>empty(card.character[k]));if(!k)fail('SLOT_FULL');if(!SUBJECT_SLOTS.includes(k))fail('UNSUPPORTED_SLOT');if(!empty(card.character[k]))fail('SLOT_OCCUPIED');
 const out=clone(card);out.character[k]={instanceId,revision:0,nativeSection:clone(nativeSection)};return validateCard(out);
}
function equal(a,b){if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;const k=Object.keys(a);return k.length===Object.keys(b).length&&k.every(x=>own(b,x)&&equal(a[x],b[x]));}
export function editCharacter(card,{slot,instanceId,expectedRevision,nativeSection}){
 validateCard(card);assertJSON(nativeSection);validateNativeSection(nativeSection);if(!SUBJECT_SLOTS.includes(slot))fail('UNSUPPORTED_SLOT');
 const old=card.character[slot];if(empty(old)||old.instanceId!==instanceId||old.revision!==expectedRevision)fail('REVISION_CONFLICT');
 // Editor owns nativeData and promptContribution; known optional fields may be modified.
 const known=['nativeData','promptContribution','referenceImage','editorSettings'];
 for(const k of Object.keys(old.nativeSection))if(!known.includes(k)&&(!own(nativeSection,k)||!equal(old.nativeSection[k],nativeSection[k])))fail('OPAQUE_FIELD_LOSS');
 // Native internals are opaque here: actual editor must independently guarantee a lossless edit.
 const out=clone(card);out.character[slot].nativeSection=clone(nativeSection);out.character[slot].revision++;return validateCard(out);
}
export function validateBridgeEnvelope(x){
 assertJSON(x,{maxBytes:1024*1024});if(!record(x))fail('INVALID_MESSAGE');
 const keys=['protocol','version','id','sessionId','source','target','type','action','replyTo','payload'];
 if(Object.keys(x).length!==keys.length||keys.some(k=>!own(x,k))||x.protocol!=='endy.bridge'||!id(x.id)||!id(x.sessionId)||!studios.includes(x.source)||!studios.includes(x.target)||!['request','response','event','error'].includes(x.type)||typeof x.action!=='string'||!x.action.trim()||x.action.length>80||!record(x.payload))fail('INVALID_MESSAGE');
 if(x.version!=='1.0')fail('UNSUPPORTED_VERSION');
 if(x.source===x.target||x.source!=='image'&&x.target!=='image')fail('INVALID_ROUTE');
 if(x.type==='request'?x.replyTo!==null:x.type==='event'?x.replyTo!==null&&!id(x.replyTo):!id(x.replyTo))fail('INVALID_CORRELATION');
 return x;
}
export function validateInitialRequest(x){
 validateBridgeEnvelope(x);if(x.type!=='request')fail('INVALID_MESSAGE');const p=x.payload;
 if(x.action==='session.hello'){if(!Array.isArray(p.supportedVersions)||!p.supportedVersions.includes('1.0')||!Array.isArray(p.capabilities)||p.capabilities.some(c=>typeof c!=='string'))fail('INVALID_PAYLOAD');return x;}
 if(x.action==='text.apply'){if(x.source!=='vision'||x.target!=='image'||typeof p.text!=='string'||!p.text.trim()||Object.keys(p).some(k=>!['text','profile'].includes(k))||own(p,'profile')&&typeof p.profile!=='string')fail('INVALID_PAYLOAD');return x;}
 if(x.action==='contribution.apply'){if(!['character','idea','style'].includes(x.source)||x.target!=='image'||!record(p.destination)||p.destination.kind!==x.source||own(p.destination,'slot')&&(x.source!=='character'||!SUBJECT_SLOTS.includes(p.destination.slot)))fail('INVALID_PAYLOAD');validateNativeSection(p.nativeSection);return x;}
 fail('UNSUPPORTED_ACTION');
}
