import {createBridge} from '../src/bridge.mjs';
import {createWindowTransport} from '../src/transport.mjs';
const $=id=>document.getElementById(id);
const role=document.body.dataset.role, isImage=role==='image';
let bridge=null, peer=null, count=0, timer=null;
const capability=['contribution.apply'];
const synthetic={destination:{kind:'character',slot:'subject01'},nativeSection:{nativeData:{schemaVersion:'0.2.0',kind:'subject',name:'Synthetic lab subject'},promptContribution:{syntax:'perchance',text:'synthetic test subject',profiles:{perchance:'synthetic test subject'}},futureExtension:{keep:true}}};
function log(s){const lines=$('log').textContent.split('\n').filter(Boolean);lines.push(new Date().toISOString().slice(11,23)+' '+s);$('log').textContent=lines.slice(-100).join('\n');$('log').scrollTop=$('log').scrollHeight;}
function refresh(){
 const state=bridge?.state??'idle';$('state').textContent=state;
 $('disconnect').disabled=!bridge||state==='closed';
 if(isImage){$('connect').disabled=!bridge||state!=='idle';}
 else{$('send').disabled=state!=='ready';$('invalid').disabled=state!=='ready';}
 if(peer?.closed&&bridge&&state!=='closed'){bridge.close();log('Peer window closed');}
}
function install(windowRef,origin){
 peer=windowRef;
 const base=createWindowTransport({peerWindow:peer,peerOrigin:origin,allowLocalhost:true});
 const describe=m=>[m.type,m.action,m.id?.slice(0,8),m.replyTo?'reply '+m.replyTo.slice(0,8):''].join(' ');
 const transport={send(m){log('OUT '+describe(m));base.send(m);},subscribe(fn){return base.subscribe(m=>{log('IN '+describe(m));fn(m);refresh();});},close(){base.close();}};
 bridge=createBridge({transport,local:role,peer:isImage?'character':'image',initiator:isImage,capabilities:capability,onContribution(m){if(!isImage)throw Error('UNEXPECTED_DESTINATION');count++;$('count').textContent=String(count);$('payload').textContent=JSON.stringify(m.payload,null,2);log('Synthetic payload accepted, no real mutation');return {status:'accepted'};}});
 refresh();
}
function reset(){bridge?.close();bridge=null;refresh();}
$('clear').onclick=()=>$('log').textContent='';
$('disconnect').onclick=()=>{bridge?.close();log('Local connection closed; remote not notified');refresh();};
if(isImage){
 $('peerUrl').value=new URL('./character.html',location.href).href;
 $('open').onclick=()=>{try{
 const u=new URL($('peerUrl').value);
 if(u.username||u.password||!(u.protocol==='https:'||u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('Invalid peer URL');
 reset();if(peer&&!peer.closed)peer.close();
 u.searchParams.set('parentOrigin',location.origin);
 const w=window.open(u.href,'_blank','popup,width=720,height=760');
 if(!w)throw Error('Popup blocked');
 install(w,u.origin);log('Peer opened. Wait until its page is loaded, then Connect.');
 }catch(e){log('ERROR '+e.message);refresh();}};
 $('connect').onclick=async()=>{try{const p=bridge.connect();refresh();await p;log('Handshake complete');}catch(e){log('ERROR '+e.message);}finally{refresh();}};
}else{
 try{
 const origin=new URLSearchParams(location.search).get('parentOrigin');
 if(!window.opener||!origin)throw Error('Open this page from the Image lab');
 // In this synthetic lab the query origin is explicitly confirmed by the operator.
 if(!confirm('Allow synthetic lab messages with '+origin+'?'))throw Error('Connection declined');
 install(window.opener,origin);log('Ready for hello');
 }catch(e){log('ERROR '+e.message);}
 async function send(payload){try{$('result').textContent='Sending…';const result=await bridge.sendContribution('contribution.apply',payload);$('result').textContent=result.status;log('Result '+result.status);}catch(e){$('result').textContent=e.message;log('ERROR '+e.message);}finally{refresh();}}
 $('send').onclick=()=>send(synthetic);
 $('invalid').onclick=()=>send({...synthetic,destination:{kind:'character',slot:'subject06'}});
}
timer=setInterval(refresh,500);
window.addEventListener('pagehide',()=>{clearInterval(timer);bridge?.close();});
refresh();
