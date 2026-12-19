import {validateBridgeEnvelope} from './validation.mjs';
export const CHANNEL = 'endy.unified-send.synthetic/0.1';
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const isId = x => typeof x === 'string' && UUID.test(x);
const object = x => x && typeof x === 'object' && !Array.isArray(x);
const exact = (x, keys) => object(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x,k));
export function fixture(instance, serial) {
  return {nativeData:{fixture:'unified-send-test',instance,serial},promptContribution:{profiles:{perchance:'Synthetic Character '+instance.slice(0,8)+' #'+serial}}};
}
function matchesFixture(x, from) {
  const d=x?.nativeData, p=x?.promptContribution;
  return exact(x,['nativeData','promptContribution']) && exact(d,['fixture','instance','serial']) &&
    d.fixture==='unified-send-test' && d.instance===from && Number.isSafeInteger(d.serial) && d.serial>0 &&
    exact(p,['profiles']) && exact(p.profiles,['perchance']) && p.profiles.perchance===fixture(from,d.serial).promptContribution.profiles.perchance;
}
// Deliberately only synthetic data. Relay IDs route; they are not authentication.
export function validWire(w) {
  if(!object(w)||w.channel!==CHANNEL||!isId(w.from))return false;
  if(w.kind==='discover')return exact(w,['channel','kind','from','request'])&&isId(w.request);
  if(w.kind==='found')return exact(w,['channel','kind','from','to','request'])&&isId(w.to)&&isId(w.request);
  if(w.kind!=='bridge'||!exact(w,['channel','kind','from','to','envelope'])||!isId(w.to)||w.from===w.to)return false;
  const m=w.envelope,p=m?.payload;
  try { validateBridgeEnvelope(m); } catch { return false; }
  if(m.action==='session.hello')return m.type==='request'&&m.source==='character'&&exact(p,['supportedVersions','capabilities'])&&p.supportedVersions?.length===1&&p.supportedVersions[0]==='1.0'&&p.capabilities?.length===1&&p.capabilities[0]==='contribution.apply';
  if(m.action==='session.ready')return m.type==='response'&&m.source==='image'&&exact(p,['selectedVersion','capabilities'])&&p.selectedVersion==='1.0'&&p.capabilities?.length===1&&p.capabilities[0]==='contribution.apply';
  if(m.action!=='contribution.apply')return false;
  if(m.type==='request')return m.source==='character'&&exact(p,['destination','nativeSection'])&&exact(p.destination,['kind'])&&p.destination.kind==='character'&&matchesFixture(p.nativeSection,w.from);
  if(m.source!=='image')return false;
  if(m.type==='response')return exact(p,['status'])&&['accepted','applied','cancelled'].includes(p.status);
  return m.type==='error'&&exact(p,['code'])&&['HANDLER_ERROR','SLOT_FULL','UNSUPPORTED_ACTION','INVALID_PAYLOAD'].includes(p.code);
}
export function createNetwork({role,link,id=crypto.randomUUID(),onHello=()=>{}}) {
  if(!['image','character'].includes(role)||!isId(id))throw Error('INVALID_INSTANCE');
  const listeners=new Set(), scans=new Map();
  let closed=false;
  function post(kind,fields) {
    if(closed)throw Error('DISCONNECTED');
    const w={channel:CHANNEL,kind,from:id,...fields};
    if(!validWire(w))throw Error('INVALID_SYNTHETIC_MESSAGE');
    link.send(w);
  }
  const off=link.subscribe(w=>{
    if(closed||!validWire(w)||w.from===id)return;
    if(w.kind==='discover'&&role==='image'){post('found',{to:w.from,request:w.request});return;}
    if(w.to!==id)return;
    if(w.kind==='found'&&role==='character'){scans.get(w.request)?.found.add(w.from);return;}
    if(w.kind!=='bridge'||w.envelope.target!==role)return;
    if(role==='image'&&w.envelope.action==='session.hello')onHello(w.from,w.envelope.sessionId);
    for(const f of [...listeners])f(w);
  });
  return {
    id,
    scan(ms=2000) {
      if(closed||role!=='character')return Promise.reject(Error('INVALID_STATE'));
      const request=crypto.randomUUID();
      return new Promise((resolve,reject)=>{
        const found=new Set();
        const timer=setTimeout(()=>{scans.delete(request);resolve([...found]);},ms);
        scans.set(request,{found,timer,reject});
        try{post('discover',{request});}catch(e){clearTimeout(timer);scans.delete(request);reject(e);}
      });
    },
    transport(peer,sessionId=null) {
      if(!isId(peer)||peer===id||closed)throw Error('INVALID_PEER');
      let stopped=false; const own=new Set();
      return {
        send(envelope) {
          if(stopped||closed)throw Error('DISCONNECTED');
          if(sessionId===null)sessionId=envelope.sessionId;
          if(envelope.sessionId!==sessionId)throw Error('SESSION_MISMATCH');
          post('bridge',{to:peer,envelope});
        },
        subscribe(fn){
          if(stopped||closed)throw Error('DISCONNECTED');
          const f=w=>{if(!stopped&&w.from===peer&&w.envelope.sessionId===sessionId)fn(w.envelope);};
          own.add(f);listeners.add(f);
          return()=>{own.delete(f);listeners.delete(f);};
        },
        close(){stopped=true;for(const f of own)listeners.delete(f);own.clear();}
      };
    },
    close(){if(closed)return;closed=true;off();listeners.clear();for(const s of scans.values()){clearTimeout(s.timer);s.reject(Error('DISCONNECTED'));}scans.clear();link.close?.();}
  };
}
