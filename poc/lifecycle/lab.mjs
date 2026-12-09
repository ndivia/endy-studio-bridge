import {createBridge} from '../../src/bridge.mjs';
import {createWindowTransport} from '../../src/transport.mjs';
import {buildLaunchURL,readLaunchContext,listenForEditorReady,announceEditorReady} from '../../src/integration.mjs';
const $=id=>document.getElementById(id);
const role=document.body.dataset.role, isImage=role==='image';
const ownOrigin=globalThis.origin;
const loopback=['http://127.0.0.1:8000','http://127.0.0.1:8001','http://localhost:8000','http://localhost:8001'];
const origins=ownOrigin==='null'?[]:[ownOrigin,...(loopback.includes(ownOrigin)?loopback:[])];
// Fixed synthetic test-lab origin observed on 2026-12-08. Not a production allowlist.
const perchanceLabOrigin='https://1a905f666eb4a1ae7c6dcf1a8ba293fb.perchance.org';
const allowed=[...new Set(origins)];
const parentOrigins=[...allowed,...(ownOrigin==='https://ndivia.github.io'?[perchanceLabOrigin]:[])];
const capabilities=['contribution.apply','session.close'];
const nativeSection={nativeData:{schemaVersion:'0.2.0',kind:'subject',name:'Synthetic lifecycle subject'},promptContribution:{syntax:'perchance',text:'synthetic test subject',profiles:{perchance:'synthetic test subject'}},futureExtension:{keep:true}};
let bridge=null,peer=null,raw=null,offReady=null,readyTimer=null,poll=null,mode='modern',count=0,session=null,manual=false,busy=false;
$('origin').textContent=ownOrigin;
function log(message){const el=$('log');const lines=el.textContent.split('\n').filter(Boolean);lines.push(new Date().toISOString().slice(11,23)+' '+message);el.textContent=lines.slice(-120).join('\n');el.scrollTop=el.scrollHeight;}
function clearReadiness(){clearTimeout(readyTimer);readyTimer=null;offReady?.();offReady=null;}
function refresh(){
 if(peer?.closed&&bridge&&bridge.state!=='closed'){clearReadiness();bridge.close();log('Peer window closed');}
 const state=bridge?.state??'idle';
 $('state').textContent=state;$('session').textContent=session??'—';$('caps').textContent=bridge?.capabilities.join(', ')||'—';
 $('close').disabled=!bridge||state==='closed';
 if(isImage){$('connect').disabled=!manual||state!=='idle';if(state==='ready')$('hint').textContent='Connected. Transfer synthetic data in the editor.';else if(state==='connecting')$('hint').textContent='Negotiating session…';else if(state==='closed')$('hint').textContent='Disconnected. Open a new editor to establish a fresh session.';}
 else{for(const id of ['send','invalid','stale'])$(id).disabled=state!=='ready'||busy;}
}
function describe(m){return [m?.type,m?.action??m?.protocol,m?.sessionId?'session '+m.sessionId.slice(0,8):'',m?.launchId?'launch '+m.launchId.slice(0,8):''].filter(Boolean).join(' ');}
function install(w,origin,engine){
 peer=w;raw=createWindowTransport({localWindow:window,peerWindow:w,peerOrigin:origin,allowLocalhost:loopback.includes(ownOrigin)});
 raw.subscribe(m=>{log('IN '+describe(m));if(m?.action==='session.hello'&&!isImage)session=m.sessionId;});
 const transport={send(m){if(m?.action==='session.hello'&&isImage)session=m.sessionId;log('OUT '+describe(m));raw.send(m);},subscribe(fn){return raw.subscribe(fn);},close(){raw.close();}};
 bridge=engine({transport,local:role,peer:isImage?'character':'image',initiator:isImage,capabilities:mode==='legacy'&&!isImage?['contribution.apply']:capabilities,onContribution(m){
  if(!isImage)throw Error('UNEXPECTED_DESTINATION');count++;$('count').textContent=String(count);$('payload').textContent=JSON.stringify(m.payload,null,2);log('Synthetic contribution accepted');return {status:'accepted'};
 }});
 return transport;
}
function reset(){clearReadiness();bridge?.close();bridge=null;raw=null;if(peer&&!peer.closed)peer.close();peer=null;session=null;manual=false;refresh();}
async function connect(expected){
 if(bridge!==expected||expected.state!=='idle')return;
 clearReadiness();manual=false;refresh();
 try{await expected.connect();if(bridge===expected)log('Handshake complete');}catch(e){if(bridge===expected)log('ERROR '+e.message);}finally{refresh();}
}
$('clear').onclick=()=>$('log').textContent='';
$('close').onclick=()=>{clearReadiness();bridge?.close();log('Logical close requested; popup remains open');refresh();};
if(isImage){
 for(const origin of allowed){const option=document.createElement('option');option.value=origin;option.textContent=origin;$('target').append(option);}
 function open(legacy){
  try{
   reset();mode=legacy?'legacy':'modern';
   const u=new URL('./character.html',location.href);const target=$('target').value;
   const dest=new URL(u.pathname,target);
   if(legacy)dest.searchParams.set('legacy','1');
   const launch=buildLaunchURL({editorUrl:dest.href,parentOrigin:ownOrigin,editorOrigins:allowed,allowLocalhost:loopback.includes(ownOrigin)});
   const w=window.open(launch.url,'_blank','popup,width=720,height=760');
   if(!w)throw Error('POPUP_BLOCKED');
   const transport=install(w,launch.peerOrigin,createBridge);const expected=bridge;
   if(legacy){manual=true;$('hint').textContent='Legacy peer: wait until the child says idle, then use Manual Connect.';log('Legacy popup opened');}
   else{
    offReady=listenForEditorReady({transport,editor:'character',launchId:launch.launchId,onReady:()=>{if(bridge===expected){log('Editor available; automatic handshake');void connect(expected);}}});
    readyTimer=setTimeout(()=>{if(bridge===expected&&expected.state==='idle'){clearReadiness();manual=true;$('hint').textContent='Readiness timeout: check the child before Manual Connect.';log('Readiness timeout; manual fallback available');refresh();}},15000);
    $('hint').textContent='Waiting for editor.available; no Connect needed.';log('Modern popup opened');
   }
  }catch(e){reset();log('ERROR '+e.message);}refresh();
 }
 $('open').onclick=()=>open(false);$('legacy').onclick=()=>open(true);$('connect').onclick=()=>void connect(bridge);
 $('open').disabled=!allowed.length;$('legacy').disabled=!allowed.length;
}else{
 try{
  const ctx=readLaunchContext({url:location.href,imageOrigins:parentOrigins,opener:window.opener,allowLocalhost:loopback.includes(ownOrigin)});
  if(!ctx)throw Error('Open from Image Lifecycle Lab');
  mode=new URL(location.href).searchParams.get('legacy')==='1'?'legacy':'modern';
  const engine=mode==='legacy'?(await import('./legacy/bridge.mjs')).createBridge:createBridge;
  const transport=install(window.opener,ctx.parentOrigin,engine);
  $('mode').textContent=mode==='legacy'?'Actual pinned 0.2.2 core; manual handshake and no logical close notification.':'0.2.4 candidate; automatic handshake.';
  if(mode==='modern'&&ctx.launchId){announceEditorReady({transport,editor:'character',launchId:ctx.launchId});log('Editor availability announced');}
  else log('Ready for manual hello');
 }catch(e){log('ERROR '+e.message);}
 async function send(payload){busy=true;refresh();try{const r=await bridge.sendContribution('contribution.apply',payload);$('result').textContent=r.status;log('Result '+r.status);}catch(e){$('result').textContent=e.message;log('ERROR '+e.message);}finally{busy=false;refresh();}}
 $('send').onclick=()=>void send({destination:{kind:'character'},nativeSection});
 $('invalid').onclick=()=>void send({destination:{kind:'character',slot:'subject06'},nativeSection});
 $('stale').onclick=()=>{try{raw.send({protocol:'endy.bridge',version:'1.0',id:crypto.randomUUID(),sessionId:crypto.randomUUID(),source:'character',target:'image',type:'request',action:'contribution.apply',replyTo:null,payload:{destination:{kind:'character'},nativeSection}});log('OUT synthetic foreign-session request; expect no mutation or reply');$('result').textContent='Foreign session test sent';}catch(e){log('ERROR '+e.message);}};
}
poll=setInterval(refresh,250);
window.addEventListener('pagehide',()=>{clearInterval(poll);clearReadiness();bridge?.close();},{once:true});
refresh();
