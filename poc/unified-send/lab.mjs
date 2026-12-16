import {createBridge} from '../../src/bridge.mjs';
import {addCharacter,SUBJECT_SLOTS} from '../../src/validation.mjs';
import {CHANNEL,createNetwork,fixture,validWire} from './network.mjs';

function openRelay(){
  const url=new URL('./relay.html',import.meta.url);
  const target=url.origin;
  url.hash=new URLSearchParams({parentOrigin:location.origin}).toString();
  const frame=document.createElement('iframe');
  frame.hidden=true;frame.title='Synthetic local relay';frame.src=url.href;
  const clients=new Set();
  let closed=false,ready=false,interval,deadline,resolveReady,rejectReady;
  const wait=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});
  function receive(e){
    if(closed||e.source!==frame.contentWindow||e.origin!==target||e.data?.channel!==CHANNEL)return;
    if(e.data.type==='ready'&&!ready){ready=true;clearInterval(interval);clearTimeout(deadline);resolveReady();}
    if(e.data.type==='wire'&&ready&&validWire(e.data.wire))for(const fn of [...clients])fn(e.data.wire);
  }
  window.addEventListener('message',receive);
  const probe=()=>frame.contentWindow?.postMessage({channel:CHANNEL,type:'probe'},target);
  frame.addEventListener('load',probe);
  document.body.append(frame);
  function close(){if(closed)return;closed=true;clearInterval(interval);clearTimeout(deadline);window.removeEventListener('message',receive);clients.clear();frame.remove();}
  interval=setInterval(probe,250);
  deadline=setTimeout(()=>{close();rejectReady(Error('RELAY_TIMEOUT'));},10000);
  return wait.then(()=>({send(w){if(closed)throw Error('DISCONNECTED');frame.contentWindow.postMessage({channel:CHANNEL,type:'wire',wire:w},target);},subscribe(fn){clients.add(fn);return()=>clients.delete(fn);},close}));
}

export async function mountLab({root,role,imageUrl}){
  if(!root||!['image','character'].includes(role))throw Error('INVALID_LAB_CONFIG');
  if(role==='character'&&(!imageUrl||new URL(imageUrl).origin!=='https://perchance.org'))throw Error('INVALID_IMAGE_LAB_URL');
  const text=(tag,value,parent=root)=>{const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;};
  root.style.cssText='max-width:680px;margin:20px auto;padding:20px;background:#19212d;color:#eef3f8;border-radius:12px;font:16px/1.5 system-ui,sans-serif;text-align:left;overflow-wrap:anywhere';
  text('h2',role==='image'?'Image — Send test':'Character — Send test');
  text('p','Synthetic data only. No creative data, AI calls or generation.');
  const info=text('p','Connecting relay…');info.setAttribute('role','status');
  const identity=text('p','');
  const button=(label,action,parent=root)=>{const b=text('button',label,parent);b.type='button';b.style.cssText='padding:12px;margin:6px 6px 6px 0;border-radius:7px;border:1px solid #71839b;background:#25354a;color:#fff;font:600 16px system-ui;cursor:pointer';b.addEventListener('click',action);return b;};
  let net;
  try{const link=await openRelay();
    const id=crypto.randomUUID();identity.textContent='Instance: '+id+' · '+location.origin;
    if(role==='image'){
      const cardEmpty=()=>({protocolVersion:'1.1',metadata:{},character:Object.fromEntries(SUBJECT_SLOTS.map(k=>[k,{}])),idea:{},style:{},references:{}});
      let card=cardEmpty();
      text('label','Local note (must remain unchanged)');
      const note=text('textarea','');note.value='My local test note';note.rows=3;note.style.cssText='display:block;width:100%;box-sizing:border-box;margin:8px 0;font:inherit';
      const slots=text('ol',''), rows=SUBJECT_SLOTS.map(()=>text('li','Empty',slots));
      const render=()=>{SUBJECT_SLOTS.forEach((k,i)=>rows[i].textContent=card.character[k].nativeSection?.promptContribution.profiles.perchance??'Empty');};
      const sessions=new Map();
      net=createNetwork({role,id,link,onHello(peer,sessionId){
        const previous=sessions.get(peer);
        if(previous?.sessionId===sessionId)return;
        previous?.bridge.close();
        // One active test session per sender. No application-level retry.
        if(!previous&&sessions.size>=32){const first=sessions.keys().next().value;sessions.get(first).bridge.close();sessions.delete(first);}
        const bridge=createBridge({local:'image',peer:'character',transport:net.transport(peer,sessionId),capabilities:['contribution.apply'],onContribution(m){
          try{card=addCharacter(card,m.payload.nativeSection,{instanceId:crypto.randomUUID()});render();info.textContent='Applied to first free slot. Local note preserved.';return {status:'applied'};}
          catch(e){info.textContent='Not applied: '+e.message;throw e;}
        }});
        sessions.set(peer,{sessionId,bridge});
      }});
      window.addEventListener('pagehide',e=>{if(!e.persisted){for(const s of sessions.values())s.bridge.close();net.close();}},{once:true});
      info.textContent='Ready — keep this tab open.';
    }else{
      net=createNetwork({role,id,link});
      let serial=0,busy=false;
      const choices=text('div','');
      const open=button('Open Image test',()=>{window.open(imageUrl,'_blank','noopener');info.textContent='Open Image, return here, then press Send again.';});
      open.hidden=true;
      const send=button('Send to Image',async()=>{
        if(busy)return;busy=true;send.disabled=true;choices.replaceChildren();open.hidden=true;
        info.textContent='Looking for Image…';
        try{
          const found=await net.scan();
          if(!found.length){info.textContent='No Image response. Existing tabs may be suspended. Open one or return to an existing Image tab and try again.';open.hidden=false;return;}
          if(found.length===1){await deliver(found[0]);return;}
          info.textContent='More than one Image responded. Choose a destination.';
          found.forEach(peer=>button('Image '+peer.slice(0,8),async()=>{
            if(busy)return;busy=true;send.disabled=true;choices.replaceChildren();
            try{await deliver(peer);}finally{busy=false;send.disabled=false;}
          },choices));
        }catch(e){info.textContent='Discovery failed: '+e.message;}
        finally{busy=false;send.disabled=false;}
      });
      async function deliver(peer){
        let bridge;
        info.textContent='Connecting to '+peer.slice(0,8)+'…';
        try{
          bridge=createBridge({transport:net.transport(peer),local:'character',peer:'image',initiator:true,capabilities:['contribution.apply'],handshakeTimeout:8000,requestTimeout:8000});
          await bridge.connect();
          const nativeSection=fixture(id,++serial);
          const result=await bridge.sendContribution('contribution.apply',{destination:{kind:'character'},nativeSection});
          info.textContent=result.status==='applied'?'Delivered to '+peer.slice(0,8)+' · fixture #'+serial:'Received status: '+result.status;
        }catch(e){info.textContent='Send failed: '+e.message+'. Check Image before sending again.';}
        finally{bridge?.close();}
      }
      window.addEventListener('pagehide',e=>{if(!e.persisted)net.close();},{once:true});
      info.textContent='Ready — Send finds an existing Image first.';
    }
  }catch(e){info.textContent='Lab unavailable: '+e.message;net?.close();}
}
