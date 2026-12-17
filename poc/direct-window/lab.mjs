import {createDirectWindowSession} from '../../src/direct-window-session.mjs';
import {addCharacter,SUBJECT_SLOTS} from '../../src/validation.mjs';
import {fixture} from '../../src/unified-discovery-synthetic.mjs';
const $=id=>document.getElementById(id);
const isImage=document.body.dataset.role==='image',origin=location.origin;
const allowLocalhost=location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname);
$('origin').textContent=origin;
let card={protocolVersion:'1.1',metadata:{},character:Object.fromEntries(SUBJECT_SLOTS.map(k=>[k,{}])),idea:{},style:{},references:{}};
let sender=null,peerWindow=null,seq=0;
const receivers=new Map(),seen=new Set();
function log(s){$('log').textContent+=(new Date().toLocaleTimeString()+' '+s+'\n');}
function status(s){$('status').textContent=s;log(s);}
function updateSlots(){const filled=SUBJECT_SLOTS.filter(k=>card.character[k].nativeSection);$('count').textContent=filled.length+' / 5';$('slots').textContent=SUBJECT_SLOTS.map(k=>k+': '+(card.character[k].nativeSection?.promptContribution?.profiles?.perchance??'empty')).join('\n');}
updateSlots();
function isReady(e){return e.origin===origin&&e.source===peerWindow&&e.data?.protocol==='endy.direct-window.lab'&&e.data?.type==='ready';}
function receiveFrom(w){
 if(!w||receivers.has(w))return;
 const bridge=createDirectWindowSession({localWindow:window,peerWindow:w,peerOrigin:origin,allowedPeerOrigins:[origin],allowLocalhost,local:'image',peer:'character',capabilities:['contribution.apply','session.close'],onContribution(m){
  const next=addCharacter(card,m.payload.nativeSection,{instanceId:crypto.randomUUID()});
  card=next;updateSlots();log('APPLIED '+m.id.slice(0,8));return {status:'applied'};
 }});
 receivers.set(w,bridge);
 w.postMessage({protocol:'endy.direct-window.lab',type:'ready'},origin);
 status('Image ready for Character ('+receivers.size+' sender(s))');
}
async function connectSender(){
 if(sender||!peerWindow)return;
 try{
  sender=createDirectWindowSession({localWindow:window,peerWindow,peerOrigin:origin,allowedPeerOrigins:[origin],allowLocalhost,local:'character',peer:'image',initiator:true,capabilities:['contribution.apply','session.close'],handshakeTimeout:5000,requestTimeout:5000});
  await sender.connect();status('Connected to Image');$('send').disabled=false;$('invalid').disabled=false;
 }catch(e){status('Connection failed: '+e.message);sender?.close();sender=null;}
}
if(isImage){
 $('help').textContent='This window accumulates up to five synthetic Character contributions. Open a second Character to test two independent senders.';
 $('open-character').hidden=false;
 if(window.opener)receiveFrom(window.opener);
 $('open-character').onclick=()=>{
  const w=window.open('./character.html?openedByImage=1','_blank');
  if(!w){status('Popup blocked');return;}
  receiveFrom(w);
 };
 window.addEventListener('message',e=>{
  if(e.origin!==origin||e.data?.protocol!=='endy.direct-window.lab'||e.data?.type!=='hello'||e.source===window)return;
  if(receivers.has(e.source))e.source.postMessage({protocol:'endy.direct-window.lab',type:'ready'},origin);
 });
}else{
 $('help').textContent='Open Image from this page, or if opened by Image wait for the direct handshake. Send 5 synthetic contributions; the sixth must be rejected.';
 $('send').hidden=false;$('invalid').hidden=false;
 const fromImage=new URL(location.href).searchParams.get('openedByImage')==='1';
 $('open-image').hidden=fromImage;
 if(fromImage&&window.opener){peerWindow=window.opener;window.addEventListener('message',e=>{if(isReady(e))void connectSender();});window.opener.postMessage({protocol:'endy.direct-window.lab',type:'hello'},origin);}
 $('open-image').onclick=()=>{
  if(sender){sender.close();sender=null;}
  $('send').disabled=true;$('invalid').disabled=true;
  peerWindow=window.open('./image.html','_blank');
  if(!peerWindow){status('Popup blocked');return;}
  status('Waiting for Image readiness');
 };
 window.addEventListener('message',e=>{if(isReady(e))void connectSender();});
 async function send(){
  if(!sender||sender.state!=='ready'){status('Not connected');return;}
  $('send').disabled=true;$('invalid').disabled=true;
  try{
   const payload={destination:{kind:'character'},nativeSection:fixture(crypto.randomUUID(),++seq)};
   const result=await sender.sendContribution('contribution.apply',payload);
   status('Send result: '+result.status);
  }catch(e){status('Send rejected: '+e.message);}
  finally{const ok=sender?.state==='ready';$('send').disabled=!ok;$('invalid').disabled=!ok;}
 }
 $('send').onclick=()=>void send();$('invalid').onclick=()=>void send();
}
window.addEventListener('pagehide',()=>{sender?.close();for(const b of receivers.values())b.close();},{once:true});
