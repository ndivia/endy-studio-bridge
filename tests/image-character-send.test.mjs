import test from 'node:test';
import assert from 'node:assert/strict';
import {createImageCharacterSend} from '../src/image-character-send.mjs';
import {createBridge} from '../src/bridge.mjs';
import {createWindowTransport} from '../src/transport.mjs';
import {announceEditorReady} from '../src/integration.mjs';
import {SUBJECT_SLOTS,addCharacter} from '../src/validation.mjs';
function windows(){
 const a={location:{origin:'https://image.example.org'},closed:false},b={location:{origin:'https://character.example.org'},closed:false};
 for(const w of [a,b]){w.listeners=new Set();w.addEventListener=(_,f)=>w.listeners.add(f);w.removeEventListener=(_,f)=>w.listeners.delete(f);}
 a.postMessage=(data,origin)=>{assert.equal(origin,a.location.origin);queueMicrotask(()=>a.listeners.forEach(f=>f({origin:b.location.origin,source:b,data})));};
 b.postMessage=(data,origin)=>{assert.equal(origin,b.location.origin);queueMicrotask(()=>b.listeners.forEach(f=>f({origin:a.location.origin,source:a,data})));};
 return {a,b};
}
const blank=()=>({protocolVersion:'1.1',metadata:{},character:Object.fromEntries(SUBJECT_SLOTS.map(k=>[k,{}])),idea:{},style:{},references:{}});
test('real native Character section commits in Image before applied, no synthetic relay',async t=>{
 const {a,b}=windows();let card=blank(),launchUrl,sendState;
 const receiver=createImageCharacterSend({localWindow:a,characterUrl:'https://character.example.org/editor',characterOrigins:[b.location.origin],openWindow:url=>{launchUrl=url;return b;},onStatus:s=>sendState=s,
 applyCharacter(section){card=addCharacter(card,section,{instanceId:crypto.randomUUID()});return {status:'applied'};}});
 t.after(()=>receiver.close());
 await receiver.launch();
 const u=new URL(launchUrl);assert.equal(u.searchParams.get('parentOrigin'),a.location.origin);
 const transport=createWindowTransport({localWindow:b,peerWindow:a,peerOrigin:a.location.origin});
 const sender=createBridge({transport,local:'character',peer:'image',initiator:false,capabilities:['contribution.apply','session.close']});
 t.after(()=>sender.close());
 announceEditorReady({transport,editor:'character',launchId:u.searchParams.get('bridgeLaunchId')});
 await new Promise(resolve=>setTimeout(resolve,10));
 assert.equal(sendState,'ready');
 const section={nativeData:{name:'Real native test Character'},promptContribution:{profiles:{perchance:'test',illustrious:'test',krea:'test',flux:'test'}}};
 const result=await sender.sendContribution('contribution.apply',{destination:{kind:'character'},nativeSection:section});
 assert.equal(result.status,'applied');assert.deepEqual(card.character.subject01.nativeSection,section);
});
test('Image callback cancellation leaves existing Card unchanged',async t=>{
 const {a,b}=windows();const card=blank();
 const receiver=createImageCharacterSend({localWindow:a,characterUrl:'https://character.example.org/editor',characterOrigins:[b.location.origin],openWindow:()=>b,applyCharacter(){return {status:'cancelled'};}});
 t.after(()=>receiver.close());const url=await receiver.launch();
 const transport=createWindowTransport({localWindow:b,peerWindow:a,peerOrigin:a.location.origin});
 const sender=createBridge({transport,local:'character',peer:'image',initiator:false,capabilities:['contribution.apply','session.close']});t.after(()=>sender.close());
 announceEditorReady({transport,editor:'character',launchId:new URL(url).searchParams.get('bridgeLaunchId')});
 await new Promise(resolve=>setTimeout(resolve,10));
 const result=await sender.sendContribution('contribution.apply',{destination:{kind:'character'},nativeSection:{nativeData:{},promptContribution:{}}});
 assert.equal(result.status,'cancelled');assert.deepEqual(card,blank());
});
test('untrusted Character origin is rejected before launch',()=>{
 const {a}=windows();assert.throws(()=>createImageCharacterSend({localWindow:a,characterUrl:'https://attacker.example.org',characterOrigins:['https://character.example.org'],openWindow:()=>{},applyCharacter:()=>({status:'applied'})}),/UNTRUSTED_ORIGIN/);
});
