import test from 'node:test';
import assert from 'node:assert/strict';
import {createDirectWindowSession} from '../src/direct-window-session.mjs';
import {addCharacter,SUBJECT_SLOTS} from '../src/validation.mjs';
import {fixture} from '../src/unified-discovery-synthetic.mjs';

const imageOrigin='https://image.example.org';
const characterOrigin='https://character.example.org';
const foreignOrigin='https://foreign.example.org';
const empty=()=>({protocolVersion:'1.1',metadata:{},character:Object.fromEntries(SUBJECT_SLOTS.map(k=>[k,{}])),idea:{},style:{},references:{}});
function windowMock(){
 const listeners=new Set();
 return {addEventListener(type,fn){if(type==='message')listeners.add(fn);},removeEventListener(type,fn){if(type==='message')listeners.delete(fn);},
  emit(event){for(const fn of [...listeners])fn(event);}};
}
function linkedPair(){
 const image=windowMock(),character=windowMock();
 const toImage={closed:false,postMessage(data,target){assert.equal(target,imageOrigin);queueMicrotask(()=>image.emit({origin:characterOrigin,source:toCharacter,data:structuredClone(data)}));}};
 const toCharacter={closed:false,postMessage(data,target){assert.equal(target,characterOrigin);queueMicrotask(()=>character.emit({origin:imageOrigin,source:toImage,data:structuredClone(data)}));}};
 return {image,character,toImage,toCharacter};
}
function pairSessions({onContribution}){
 const w=linkedPair();
 const receiver=createDirectWindowSession({localWindow:w.image,peerWindow:w.toCharacter,peerOrigin:characterOrigin,allowedPeerOrigins:[characterOrigin],local:'image',peer:'character',capabilities:['contribution.apply','session.close'],onContribution});
 const sender=createDirectWindowSession({localWindow:w.character,peerWindow:w.toImage,peerOrigin:imageOrigin,allowedPeerOrigins:[imageOrigin],local:'character',peer:'image',initiator:true,capabilities:['contribution.apply','session.close'],handshakeTimeout:250,requestTimeout:250});
 return {w,receiver,sender,close(){sender.close();receiver.close();}};
}
test('direct Window route transfers a synthetic Character contribution and acknowledges actual commit',async t=>{
 let card=empty(),commits=0;
 const p=pairSessions({onContribution(m){card=addCharacter(card,m.payload.nativeSection,{instanceId:crypto.randomUUID()});commits++;return {status:'applied'};}});
 t.after(()=>p.close());await p.sender.connect();
 const payload={destination:{kind:'character'},nativeSection:fixture(crypto.randomUUID(),1)};
 assert.deepEqual(await p.sender.sendContribution('contribution.apply',payload),{status:'applied'});
 assert.equal(commits,1);assert.deepEqual(card.character.subject01.nativeSection,payload.nativeSection);
 assert.deepEqual(card.character.subject02,{});
});
test('direct Window route rejects a forged source and wrong origin without mutating Image',async t=>{
 let commits=0;const p=pairSessions({onContribution(){commits++;return {status:'applied'};}});
 t.after(()=>p.close());await p.sender.connect();
 const forged={protocol:'endy.bridge',version:'1.0',id:crypto.randomUUID(),sessionId:crypto.randomUUID(),source:'character',target:'image',type:'request',action:'contribution.apply',replyTo:null,payload:{destination:{kind:'character'},nativeSection:fixture(crypto.randomUUID(),1)}};
 p.w.image.emit({origin:foreignOrigin,source:p.w.toCharacter,data:forged});
 p.w.image.emit({origin:characterOrigin,source:{},data:forged});
 await new Promise(resolve=>setImmediate(resolve));assert.equal(commits,0);
});
test('explicit allowlist rejects untrusted or non-exact origins before a session exists',()=>{
 const w=linkedPair();
 assert.throws(()=>createDirectWindowSession({localWindow:w.character,peerWindow:w.toImage,peerOrigin:foreignOrigin,allowedPeerOrigins:[imageOrigin],local:'character',peer:'image'}),/UNTRUSTED_ORIGIN/);
 assert.throws(()=>createDirectWindowSession({localWindow:w.character,peerWindow:w.toImage,peerOrigin:imageOrigin+'/path',allowedPeerOrigins:[imageOrigin],local:'character',peer:'image'}),/INVALID_ORIGIN/);
 assert.throws(()=>createDirectWindowSession({localWindow:w.character,peerWindow:null,peerOrigin:imageOrigin,allowedPeerOrigins:[imageOrigin],local:'character',peer:'image'}),/INVALID_PEER/);
});
test('five sequential direct transfers fill five slots; sixth fails without changing state',async t=>{
 let card=empty(),commits=0;
 const p=pairSessions({onContribution(m){card=addCharacter(card,m.payload.nativeSection,{instanceId:crypto.randomUUID()});commits++;return {status:'applied'};}});
 t.after(()=>p.close());await p.sender.connect();
 for(let i=1;i<=5;i++)assert.equal((await p.sender.sendContribution('contribution.apply',{destination:{kind:'character'},nativeSection:fixture(crypto.randomUUID(),i)})).status,'applied');
 const before=structuredClone(card);
 await assert.rejects(p.sender.sendContribution('contribution.apply',{destination:{kind:'character'},nativeSection:fixture(crypto.randomUUID(),6)}),/SLOT_FULL/);
 assert.equal(commits,5);assert.deepEqual(card,before);
});

test('unknown handler failures remain generic and do not expose exception details',async t=>{
 const p=pairSessions({onContribution(){throw Error('SECRET_INTERNAL_DETAIL');}});
 t.after(()=>p.close());await p.sender.connect();
 await assert.rejects(p.sender.sendContribution('contribution.apply',{destination:{kind:'character'},nativeSection:fixture(crypto.randomUUID(),1)}),/HANDLER_ERROR/);
});
