import test from 'node:test';
import assert from 'node:assert/strict';
import {createBridge} from '../src/bridge.mjs';
import {createWindowTransport} from '../src/transport.mjs';
import {readFileSync} from 'node:fs';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/bridge-apply.json',import.meta.url),'utf8'));
function pair(){
 const a=new Set(),b=new Set(),sent=[];
 const endpoint=(own,other)=>({send(m){sent.push(structuredClone(m));queueMicrotask(()=>other.forEach(f=>f(structuredClone(m))));},subscribe(f){own.add(f);return()=>own.delete(f);},close(){own.clear();}});
 return {a:endpoint(a,b),b:endpoint(b,a),sent,injectA:m=>a.forEach(f=>f(structuredClone(m)))};
}
function setup(t,opts={}){
 const p=pair();let count=0;
 const a=createBridge({transport:p.a,local:'image',peer:'character',initiator:true,capabilities:['contribution.apply'],onContribution:async()=>{count++;return {status:'accepted'};},...opts});
 const b=createBridge({transport:p.b,local:'character',peer:'image',capabilities:['contribution.apply']});
 t.after(()=>{a.close();b.close();});return {a,b,p,count:()=>count};
}
test('handshake and synthetic contribution',async t=>{const {a,b,count}=setup(t);await a.connect();assert.equal(a.state,'ready');assert.equal(b.state,'ready');assert.deepEqual(await b.sendContribution('contribution.apply',fixture.payload),{status:'accepted'});assert.equal(count(),1);});
test('send before handshake rejected',async t=>{const {b}=setup(t);await assert.rejects(b.sendContribution('contribution.apply',fixture.payload),/NOT_READY/);});
test('unnegotiated action rejected',async t=>{const {a,b}=setup(t,{capabilities:[]});await a.connect();await assert.rejects(b.sendContribution('contribution.apply',fixture.payload),/UNSUPPORTED_ACTION/);});
test('duplicate request does not execute twice',async t=>{const {a,b,p,count}=setup(t);await a.connect();await b.sendContribution('contribution.apply',fixture.payload);const m=p.sent.find(x=>x.type==='request'&&x.action==='contribution.apply');p.injectA(m);await new Promise(r=>setImmediate(r));assert.equal(count(),1);});
test('wrong session ignored',async t=>{const {a,p,count}=setup(t);await a.connect();p.injectA(fixture);await new Promise(r=>setImmediate(r));assert.equal(count(),0);});
test('handshake timeout closes session',async t=>{const p=pair();const a=createBridge({transport:p.a,local:'image',peer:'character',initiator:true,handshakeTimeout:10});t.after(()=>a.close());await assert.rejects(a.connect(),/TIMEOUT_UNKNOWN_OUTCOME/);assert.equal(a.state,'closed');});
test('close rejects pending request',async t=>{const p=pair();const a=createBridge({transport:p.a,local:'image',peer:'character',initiator:true});t.after(()=>a.close());const pending=a.connect();a.close();await assert.rejects(pending,/DISCONNECTED/);});
test('window transport filters origin and source',()=>{let handler,sent,got=0;const local={addEventListener(n,f){handler=f;},removeEventListener(){handler=null;}};const peer={postMessage(m,o){sent={m,o};}};const tx=createWindowTransport({localWindow:local,peerWindow:peer,peerOrigin:'https://example.org'});tx.subscribe(()=>got++);handler({origin:'https://bad.org',source:peer,data:{}});handler({origin:'https://example.org',source:{},data:{}});handler({origin:'https://example.org',source:peer,data:{}});assert.equal(got,1);tx.send({x:1});assert.equal(sent.o,'https://example.org');tx.close();assert.equal(handler,null);});
test('wildcard and opaque origin rejected',()=>{assert.throws(()=>createWindowTransport({localWindow:{},peerWindow:{},peerOrigin:'*'}));assert.throws(()=>createWindowTransport({localWindow:{},peerWindow:{},peerOrigin:'null'}));});
