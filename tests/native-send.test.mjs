import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createBridge} from '../src/bridge.mjs';
import {createBridge as legacyBridge} from '../poc/lifecycle/legacy/bridge.mjs';
import {addCharacter,validateCard,SUBJECT_SLOTS} from '../src/validation.mjs';
const native=JSON.parse(readFileSync(new URL('./fixtures/character-native-phase01.json',import.meta.url),'utf8'));
const empty=()=>({protocolVersion:'1.1',metadata:{},character:Object.fromEntries(SUBJECT_SLOTS.map(k=>[k,{}])),idea:{},style:{},references:{},futureCardExtension:{keep:true}});
const payload={destination:{kind:'character'},nativeSection:native};
const tick=()=>new Promise(r=>setImmediate(r));
function pair(){const a=new Set(),b=new Set(),sent=[];const tx=(own,other)=>({send(m){sent.push(structuredClone(m));queueMicrotask(()=>other.forEach(f=>f(structuredClone(m))));},subscribe(f){own.add(f);return()=>own.delete(f);},close(){own.clear();}});return {a:tx(a,b),b:tx(b,a),sent,injectA:m=>a.forEach(f=>f(structuredClone(m)))};}
function setup(t,{legacy=false,cancel=false}={}){
 const p=pair();let card=empty(),compiled=[],commits=0;
 const a=createBridge({transport:p.a,local:'image',peer:'character',initiator:true,capabilities:['contribution.apply','session.close'],onContribution(m){
  if(cancel)return {status:'cancelled'};
  // Reference receiver only: no Image Studio code or UI in this simulation.
  const s=m.payload.nativeSection,profiles=s.promptContribution.profiles;
  if(!['perchance','illustrious','krea','flux'].every(k=>typeof profiles?.[k]==='string'))throw Error('INVALID_PROFILES');
  const next=addCharacter(card,s,{instanceId:crypto.randomUUID(),slot:m.payload.destination.slot});
  const nextCompiled=SUBJECT_SLOTS.filter(k=>next.character[k].nativeSection).map(k=>next.character[k].nativeSection.promptContribution.profiles.perchance);
  card=next;compiled=nextCompiled;commits++;return {status:'applied'};
 }});
 const b=(legacy?legacyBridge:createBridge)({transport:p.b,local:'character',peer:'image',capabilities:legacy?['contribution.apply']:['contribution.apply','session.close']});t.after(()=>{a.close();b.close();});return {a,b,p,state:()=>({card,compiled,commits})};
}
test('compiler-generated native fixture survives actual shared protocol and Card insertion',async t=>{
 const x=setup(t);await x.a.connect();const result=await x.b.sendContribution('contribution.apply',payload);assert.equal(result.status,'applied');
 const {card,compiled,commits}=x.state();assert.equal(commits,1);validateCard(card);assert.deepEqual(card.character.subject01.nativeSection,native);assert.equal(card.character.subject01.revision,0);assert.deepEqual(compiled,[native.promptContribution.profiles.perchance]);assert.deepEqual(card.futureCardExtension,{keep:true});assert.deepEqual(card.character.subject02,{});
});
test('pinned 0.2.2 Character core can send same native section and receive applied',async t=>{
 const x=setup(t,{legacy:true});await x.a.connect();assert.deepEqual(x.a.capabilities,['contribution.apply']);assert.equal((await x.b.sendContribution('contribution.apply',payload)).status,'applied');assert.deepEqual(x.state().card.character.subject01.nativeSection,native);
});
test('five sequential native transfers get unique instances and sixth cannot mutate full card',async t=>{
 const x=setup(t);await x.a.connect();for(let i=0;i<5;i++)assert.equal((await x.b.sendContribution('contribution.apply',payload)).status,'applied');
 const before=structuredClone(x.state());assert.equal(new Set(SUBJECT_SLOTS.map(k=>before.card.character[k].instanceId)).size,5);await assert.rejects(x.b.sendContribution('contribution.apply',payload),/HANDLER_ERROR/);assert.deepEqual(x.state(),before);
});
test('occupied explicit slot rejected and duplicate request does not reapply',async t=>{
 const x=setup(t);await x.a.connect();await x.b.sendContribution('contribution.apply',payload);
 const first=x.p.sent.find(m=>m.type==='request'&&m.action==='contribution.apply');const before=structuredClone(x.state());x.p.injectA(first);await tick();assert.deepEqual(x.state(),before);
 await assert.rejects(x.b.sendContribution('contribution.apply',{...payload,destination:{kind:'character',slot:'subject01'}}),/HANDLER_ERROR/);assert.deepEqual(x.state(),before);
});
test('cancelled and oversized native contribution never mutate composition',async t=>{
 const x=setup(t,{cancel:true});await x.a.connect();assert.equal((await x.b.sendContribution('contribution.apply',payload)).status,'cancelled');assert.equal(x.state().commits,0);
 const huge={...native,referenceImage:{data:'a'.repeat(1024*1024)}};await assert.rejects(x.b.sendContribution('contribution.apply',{...payload,nativeSection:huge}),/SIZE_LIMIT/);assert.equal(x.state().commits,0);assert.equal(x.b.state,'ready');
});
