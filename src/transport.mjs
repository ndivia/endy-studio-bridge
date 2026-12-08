// Browser transport: one explicitly configured peer. No discovery, storage or wildcard origins.
export function createWindowTransport({localWindow=window,peerWindow,peerOrigin,allowLocalhost=false}){
 const url=new URL(peerOrigin);
 if(url.origin!==peerOrigin||!(url.protocol==='https:'||allowLocalhost&&url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('INVALID_ORIGIN');
 if(!peerWindow||peerWindow===localWindow)throw Error('INVALID_PEER');
 let closed=false;
 const listeners=new Set();
 const receive=e=>{if(closed||e.origin!==peerOrigin||e.source!==peerWindow)return;for(const listener of listeners)listener(e.data);};
 localWindow.addEventListener('message',receive);
 return {
  send(data){if(closed||peerWindow.closed)throw Error('DISCONNECTED');peerWindow.postMessage(data,peerOrigin);},
  subscribe(fn){if(closed)throw Error('DISCONNECTED');listeners.add(fn);return()=>listeners.delete(fn);},
  close(){if(closed)return;closed=true;listeners.clear();localWindow.removeEventListener('message',receive);}
 };
}
