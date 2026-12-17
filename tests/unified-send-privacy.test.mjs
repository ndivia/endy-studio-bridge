import test from 'node:test';
import assert from 'node:assert/strict';
import {createWindowTransport} from '../src/transport.mjs';
import {CHANNEL,createNetwork,fixture,validWire} from '../src/unified-discovery-synthetic.mjs';
import {createBridge} from '../src/bridge.mjs';

// Threat-model tests, not a proof of browser-level isolation.
function bus(){
 const members=new Set();
 return {connect(){const handlers=new Set();members.add(handlers);return {
  send(w){for(const h of members)if(h!==handlers)queueMicrotask(()=>{for(const f of h)f(structuredClone(w));});},
  subscribe(f){handlers.add(f);return()=>handlers.delete(f);},
  close(){members.delete(handlers);handlers.clear();}
 };}};
}
function mockWindow(){
 const listeners=new Set();
 return {closed:false,addEventListener(t,fn){if(t==='message')listeners.add(fn);},removeEventListener(t,fn){if(t==='message')listeners.delete(fn);},emit(e){for(const f of listeners)f(e);}};
}
test('same-origin relay participant can observe discovery and Bridge envelopes',async t=>{
 const b=bus(),seen=[],spy=b.connect(),sender=createNetwork({role:'character',link:b.connect()}),receiver=createNetwork({role:'image',link:b.connect()});
 t.after(()=>{spy.close();sender.close();receiver.close();});
 spy.subscribe(w=>seen.push(w));
 assert.deepEqual(await sender.scan(25),[receiver.id]);
 assert.ok(seen.some(w=>w.kind==='discover'));
 assert.ok(seen.some(w=>w.kind==='found'));
 const tx=sender.transport(receiver.id),rx=receiver.transport(sender.id);
 const received=[];rx.subscribe(m=>received.push(m));
 const bridge=createBridge({local:'character',peer:'image',transport:tx,initiator:true,capabilities:['contribution.apply'],handshakeTimeout:150,requestTimeout:150});
 t.after(()=>bridge.close());
 // We do not need to complete the handshake to show the broadcast envelope is observable.
 await assert.rejects(bridge.connect(),/TIMEOUT_UNKNOWN_OUTCOME/);
 assert.ok(seen.some(w=>w.kind==='bridge'&&w.envelope.action==='session.hello'));
 assert.ok(received.some(m=>m.action==='session.hello'));
});
test('a same-origin relay participant can forge a found response using a victim instance ID',async t=>{
 const b=bus(),attacker=b.connect(),sender=createNetwork({role:'character',link:b.connect()}),victimId=crypto.randomUUID();
 t.after(()=>{attacker.close();sender.close();});
 attacker.subscribe(w=>{
  if(w.kind==='discover')attacker.send({channel:CHANNEL,kind:'found',from:victimId,to:w.from,request:w.request});
 });
 assert.deepEqual(await sender.scan(25),[victimId]);
});
test('synthetic relay blocks actual creative content before transmission',()=>{
 const from=crypto.randomUUID(),to=crypto.randomUUID();
 const envelope={protocol:'endy.bridge',version:'1.0',id:crypto.randomUUID(),sessionId:crypto.randomUUID(),source:'character',target:'image',type:'request',action:'contribution.apply',replyTo:null,payload:{destination:{kind:'character'},nativeSection:{nativeData:{name:'PRIVATE'},promptContribution:{profiles:{perchance:'PRIVATE'}}}}};
 assert.equal(validWire({channel:CHANNEL,kind:'bridge',from,to,envelope}),false);
 assert.equal(fixture(from,1).nativeData.fixture,'unified-send-test');
});
test('direct Window transport ignores wrong origin and wrong source even when payload is valid',()=>{
 const local=mockWindow(),trusted=mockWindow(),impostor=mockWindow(),received=[];
 trusted.postMessage=(data,target)=>{assert.equal(target,'https://image.example.org');};
 const link=createWindowTransport({localWindow:local,peerWindow:trusted,peerOrigin:'https://image.example.org'});
 link.subscribe(x=>received.push(x));
 local.emit({origin:'https://other.example.org',source:trusted,data:{token:'wrong-origin'}});
 local.emit({origin:'https://image.example.org',source:impostor,data:{token:'wrong-source'}});
 assert.deepEqual(received,[]);
 local.emit({origin:'https://image.example.org',source:trusted,data:{token:'trusted'}});
 assert.deepEqual(received,[{token:'trusted'}]);
 link.close();
 local.emit({origin:'https://image.example.org',source:trusted,data:{token:'after-close'}});
 assert.equal(received.length,1);
});
