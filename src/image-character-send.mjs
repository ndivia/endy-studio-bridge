import {createBridge} from './bridge.mjs';
import {createWindowTransport} from './transport.mjs';
import {buildLaunchURL,listenForEditorReady,requireTrustedOrigin} from './integration.mjs';
import {validateNativeSection,assertJSON} from './validation.mjs';

// Image-side adapter for a user-launched, directly connected Character window.
// No discovery relay, Card mutation, persistence or prompt assembly in this module.
export function createImageCharacterSend({
 localWindow=window,characterUrl,characterOrigins,openWindow,
 applyCharacter,onStatus=()=>{},handshakeTimeout=30000,requestTimeout=10000,
 allowLocalhost=false
}){
 if(typeof applyCharacter!=='function'||typeof openWindow!=='function')throw Error('INVALID_CALLBACK');
 const imageOrigin=localWindow.location.origin;
 requireTrustedOrigin(imageOrigin,[imageOrigin],{allowLocalhost});
 const target=new URL(characterUrl);
 requireTrustedOrigin(target.origin,characterOrigins,{allowLocalhost});
 let peer=null,bridge=null,transport=null,offReady=null,closed=false,phase='idle';
 const status=(next)=>{phase=next;onStatus(next);};
 function disconnect(){
  offReady?.();offReady=null;
  bridge?.close();bridge=null;
  transport?.close();transport=null;
 }
 async function launch(){
  if(closed||phase==='opening'||phase==='connecting'||phase==='ready')throw Error('INVALID_STATE');
  disconnect();status('opening');
  const launch=buildLaunchURL({editorUrl:characterUrl,parentOrigin:imageOrigin,editorOrigins:characterOrigins,allowLocalhost});
  try{
   peer=openWindow(launch.url);
   if(!peer||peer.closed)throw Error('POPUP_BLOCKED');
   transport=createWindowTransport({localWindow,peerWindow:peer,peerOrigin:launch.peerOrigin,allowLocalhost});
   bridge=createBridge({transport,local:'image',peer:'character',initiator:true,capabilities:['contribution.apply','session.close'],handshakeTimeout,requestTimeout,
    async onContribution(m){
     if(m.action!=='contribution.apply'||m.payload.destination.kind!=='character')throw Error('INVALID_DESTINATION');
     validateNativeSection(m.payload.nativeSection);
     assertJSON(m.payload.nativeSection,{maxBytes:1024*1024});
     // Application must atomically commit Card, UI and compiled prompt before returning applied.
     const result=await applyCharacter(m.payload.nativeSection,m.payload.destination);
     if(!result||!['applied','cancelled','accepted'].includes(result.status))throw Error('INVALID_RESULT');
     return result;
    }});
   status('connecting');
   offReady=listenForEditorReady({transport,editor:'character',launchId:launch.launchId,onReady:()=>{
    if(closed||bridge?.state!=='idle')return;
    void bridge.connect().then(()=>status('ready')).catch(()=>{disconnect();status('disconnected');});
   }});
   return launch.url;
  }catch(e){disconnect();status('disconnected');throw e;}
 }
 function close(){if(closed)return;closed=true;disconnect();status('closed');}
 return {launch,close,get state(){return phase;},get peerWindow(){return peer;}};
}
