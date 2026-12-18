import {validateBridgeEnvelope,validateInitialRequest} from './validation.mjs';
const allowed=['contribution.apply','text.apply','session.close'];
const uuid=()=>crypto.randomUUID();
const responseAction=a=>a==='session.hello'?'session.ready':a;
// Single session per instance. On navigation or timeout, destroy and explicitly reconnect.
export function createBridge({transport,local,peer,initiator=false,capabilities=[],onContribution=()=>({status:'accepted'}),handshakeTimeout=30000,requestTimeout=10000,maxRequests=256,makeId=uuid}){
 if(!['image','character','idea','style','vision'].includes(local)||!['image','character','idea','style','vision'].includes(peer)||local===peer||local!=='image'&&peer!=='image')throw Error('INVALID_ROUTE');
 if(capabilities.some(a=>!allowed.includes(a)))throw Error('UNSUPPORTED_ACTION');
 let state='idle',sessionId=null,negotiated=[],helloId=null;
 const pending=new Map(),seen=new Map(),inflight=new Set();
 const envelope=(type,action,payload,replyTo=null)=>({protocol:'endy.bridge',version:'1.0',id:makeId(),sessionId,source:local,target:peer,type,action,replyTo,payload});
 function send(m){validateBridgeEnvelope(m);transport.send(m);}
 function stop(reason='DISCONNECTED'){if(state==='closed')return;state='closed';for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(reason));}pending.clear();seen.clear();inflight.clear();unsubscribe();transport.close();}
 function request(action,payload,timeout){
  const m=envelope('request',action,payload);validateInitialRequest(m);
  if(pending.size>=maxRequests)return Promise.reject(Error('BUSY'));
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{pending.delete(m.id);reject(Error('TIMEOUT_UNKNOWN_OUTCOME'));stop('DISCONNECTED');},timeout);
   pending.set(m.id,{resolve,reject,timer,action});
   if(action==='session.hello')helloId=m.id;
   try{send(m);}catch(e){clearTimeout(timer);pending.delete(m.id);reject(e);stop();}
  });
 }
 function terminal(m,type,action,payload){
  const result=envelope(type,action,payload,m.id);
  if(seen.size>=maxRequests){stop('SESSION_LIMIT');return;}
  seen.set(m.id,result);
  try{send(result);}catch{stop();}
 }
 async function receive(m){
  if(state==='closed')return;
  try{validateBridgeEnvelope(m);}catch{return;}
  if(m.source!==peer||m.target!==local)return;
  if(state==='idle'){
   if(initiator||m.type!=='request'||m.action!=='session.hello')return;
   try{validateInitialRequest(m);}catch{return;}
   sessionId=m.sessionId;negotiated=capabilities.filter(a=>m.payload.capabilities.includes(a));
   state='ready';terminal(m,'response','session.ready',{selectedVersion:'1.0',capabilities:negotiated});return;
  }
  if(m.sessionId!==sessionId)return;
  if(m.type==='event'&&m.action==='session.close'){
   if(state==='ready'&&negotiated.includes('session.close')&&m.replyTo===null&&Object.keys(m.payload).length===0)stop('DISCONNECTED_UNKNOWN_OUTCOME');
   return;
  }
  if(m.type==='response'||m.type==='error'){
   const p=pending.get(m.replyTo);if(!p||m.action!==responseAction(p.action))return;
   if(p.action==='session.hello'&&m.type==='response'){
    if(state!=='connecting'||m.replyTo!==helloId||m.payload.selectedVersion!=='1.0'||!Array.isArray(m.payload.capabilities)||m.payload.capabilities.some(a=>!capabilities.includes(a)))return;
    negotiated=[...new Set(m.payload.capabilities)];state='ready';
   }else if(m.type==='response'&&!['accepted','applied','cancelled'].includes(m.payload.status))return;
   clearTimeout(p.timer);pending.delete(m.replyTo);
   if(m.type==='error'){p.reject(Error(typeof m.payload.code==='string'?m.payload.code:'REMOTE_ERROR'));if(p.action==='session.hello')stop();}else p.resolve(m.payload);
   return;
  }
  if(m.type!=='request'||state!=='ready')return;
  if(seen.has(m.id)){try{send(seen.get(m.id));}catch{stop();}return;}
  if(inflight.has(m.id))return;
  if(seen.size+inflight.size>=maxRequests){stop('SESSION_LIMIT');return;}
  if(m.action==='session.hello'||!negotiated.includes(m.action)){terminal(m,'error',responseAction(m.action),{code:'UNSUPPORTED_ACTION'});return;}
  try{validateInitialRequest(m);}catch{terminal(m,'error',m.action,{code:'INVALID_PAYLOAD'});return;}
  inflight.add(m.id);
  try{
   const result=await onContribution(m);
   if(state!=='ready')return;
   if(!result||!['accepted','applied','cancelled'].includes(result.status))throw Error('INVALID_RESULT');
   terminal(m,'response',m.action,{status:result.status});
  }catch(e){if(state==='ready')terminal(m,'error',m.action,{code:e?.message==='SLOT_FULL'?'SLOT_FULL':'HANDLER_ERROR'});}
  finally{inflight.delete(m.id);}
 }
 const unsubscribe=transport.subscribe(m=>{void receive(m).catch(()=>stop());});
 return {
  get state(){return state;},get capabilities(){return [...negotiated];},
  connect(){if(!initiator||state!=='idle')return Promise.reject(Error('INVALID_STATE'));state='connecting';sessionId=makeId();return request('session.hello',{supportedVersions:['1.0'],capabilities},handshakeTimeout).catch(e=>{stop();throw e;});},
  sendContribution(action,payload){if(state!=='ready')return Promise.reject(Error('NOT_READY'));if(!negotiated.includes(action))return Promise.reject(Error('UNSUPPORTED_ACTION'));try{return request(action,payload,requestTimeout);}catch(e){return Promise.reject(e);}},
  close(){if(state==='ready'&&negotiated.includes('session.close')){try{send(envelope('event','session.close',{}));}catch{/* best effort only */}}stop('DISCONNECTED_UNKNOWN_OUTCOME');}
 };
}
