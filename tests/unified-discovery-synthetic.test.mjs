import test from 'node:test';
import assert from 'node:assert/strict';
import {createBridge} from '../src/bridge.mjs';
import {addCharacter,SUBJECT_SLOTS} from '../src/validation.mjs';
import {CHANNEL,createNetwork,fixture,validWire} from '../src/unified-discovery-synthetic.mjs';
function bus(){
  const peers=new Set(),messages=[];
  return {messages, connect(){const listeners=new Set();peers.add(listeners);return {send(w){messages.push(structuredClone(w));for(const p of peers)if(p!==listeners)queueMicrotask(()=>p.forEach(fn=>fn(structuredClone(w))));},subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},close(){peers.delete(listeners);listeners.clear();}};}};
}
function image(b){
  let card={protocolVersion:'1.1',metadata:{},character:Object.fromEntries(SUBJECT_SLOTS.map(k=>[k,{}])),idea:{},style:{},references:{}};
  const sessions=new Map();
  const net=createNetwork({role:'image',link:b.connect(),onHello(peer,sessionId){
    const prev=sessions.get(peer);if(prev?.sessionId===sessionId)return;
    prev?.bridge.close();
    const bridge=createBridge({local:'image',peer:'character',transport:net.transport(peer,sessionId),capabilities:['contribution.apply'],onContribution(m){card=addCharacter(card,m.payload.nativeSection,{instanceId:crypto.randomUUID()});return {status:'applied'};}});
    sessions.set(peer,{sessionId,bridge});
  }});
  return {net,card:()=>card,close(){for(const s of sessions.values())s.bridge.close();net.close();}};
}
function character(b){
  const net=createNetwork({role:'character',link:b.connect()});let serial=0;
  return {net,async deliver(target,custom){
    const bridge=createBridge({local:'character',peer:'image',initiator:true,transport:net.transport(target),capabilities:['contribution.apply'],handshakeTimeout:250,requestTimeout:250});
    try{await bridge.connect();return await bridge.sendContribution('contribution.apply',{destination:{kind:'character'},nativeSection:custom??fixture(net.id,++serial)});}
    finally{bridge.close();}
  },close(){net.close();}};
}
test('independent endpoints discover, negotiate actual Bridge and commit first slot',async t=>{
  const b=bus(),c=character(b),i=image(b);t.after(()=>{c.close();i.close();});
  assert.deepEqual(await c.net.scan(20),[i.net.id]);assert.equal((await c.deliver(i.net.id)).status,'applied');
  assert.equal(i.card().character.subject01.nativeSection.nativeData.instance,c.net.id);assert.deepEqual(i.card().character.subject02,{});
});
test('two Image instances: only selected destination changes',async t=>{
  const b=bus(),c=character(b),i=image(b),j=image(b);t.after(()=>{c.close();i.close();j.close();});
  assert.deepEqual(new Set(await c.net.scan(20)),new Set([i.net.id,j.net.id]));await c.deliver(j.net.id);
  assert.deepEqual(i.card().character.subject01,{});assert.notDeepEqual(j.card().character.subject01,{});
});
test('closed Image is absent; newly opened Image receives with same sender',async t=>{
  const b=bus(),c=character(b),i=image(b);t.after(()=>c.close());await c.deliver(i.net.id);i.close();
  assert.deepEqual(await c.net.scan(20),[]);const j=image(b);t.after(()=>j.close());
  assert.notEqual(i.net.id,j.net.id);assert.deepEqual(await c.net.scan(20),[j.net.id]);assert.equal((await c.deliver(j.net.id)).status,'applied');
});
test('multiple independent senders and five slots; sixth fails without overwriting',async t=>{
  const b=bus(),i=image(b),c=character(b),d=character(b);t.after(()=>{i.close();c.close();d.close();});
  await c.deliver(i.net.id);await d.deliver(i.net.id);await c.deliver(i.net.id);await d.deliver(i.net.id);await c.deliver(i.net.id);
  const before=structuredClone(i.card());assert.equal(before.character.subject02.nativeSection.nativeData.instance,d.net.id);
  await assert.rejects(d.deliver(i.net.id),/HANDLER_ERROR/);assert.deepEqual(i.card(),before);
});
test('creative data is rejected before transport',async t=>{
  const b=bus(),i=image(b),c=character(b);t.after(()=>{i.close();c.close();});
  const real={nativeData:{name:'not a fixture'},promptContribution:{profiles:{perchance:'creative content'}}};
  await assert.rejects(c.deliver(i.net.id,real),/INVALID_SYNTHETIC_MESSAGE/);
  assert.deepEqual(i.card().character.subject01,{});assert.equal(b.messages.some(m=>m.envelope?.action==='contribution.apply'),false);
});
test('malformed, extra fields and different channel ignored',()=>{
  const from=crypto.randomUUID(),request=crypto.randomUUID();
  assert.equal(validWire({channel:CHANNEL,kind:'discover',from,request}),true);
  assert.equal(validWire({channel:CHANNEL,kind:'discover',from,request,extra:1}),false);
  assert.equal(validWire({channel:'other',kind:'discover',from,request}),false);
  assert.equal(validWire({channel:CHANNEL,kind:'discover',from:'not-id',request}),false);
});
