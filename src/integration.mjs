// Optional launch/bootstrap helper. The exact peer window and origin are enforced by createWindowTransport.
// Bootstrap is not a creative request, Card or authentication token.
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validId=x=>typeof x==='string'&&uuid.test(x);
const editors=['character','idea','style','vision'];
function originOf(value,allowLocalhost){
 const u=new URL(value);
 if(u.origin!==value||!(u.protocol==='https:'||allowLocalhost&&u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('INVALID_ORIGIN');
 return u.origin;
}
export function requireTrustedOrigin(origin,allowlist,{allowLocalhost=false}={}){
 const exact=originOf(origin,allowLocalhost);
 if(!Array.isArray(allowlist)||!allowlist.includes(exact))throw Error('UNTRUSTED_ORIGIN');
 return exact;
}
export function buildLaunchURL({editorUrl,parentOrigin,editorOrigins,allowLocalhost=false,launchId=crypto.randomUUID()}){
 const url=new URL(editorUrl);
 if(url.username||url.password||!validId(launchId))throw Error('INVALID_LAUNCH');
 requireTrustedOrigin(url.origin,editorOrigins,{allowLocalhost});
 originOf(parentOrigin,allowLocalhost);
 url.searchParams.set('parentOrigin',parentOrigin);
 url.searchParams.set('bridgeLaunchId',launchId);
 return {url:url.href,launchId,peerOrigin:url.origin};
}
export function readLaunchContext({url,imageOrigins,opener,allowLocalhost=false}){
 const params=new URL(url).searchParams;
 if(!params.has('parentOrigin')&&!params.has('bridgeLaunchId'))return null;
 if(!opener||params.getAll('parentOrigin').length!==1||params.getAll('bridgeLaunchId').length>1)throw Error('INVALID_LAUNCH');
 const parentOrigin=requireTrustedOrigin(params.get('parentOrigin'),imageOrigins,{allowLocalhost});
 const launchId=params.get('bridgeLaunchId');
 if(launchId!==null&&!validId(launchId))throw Error('INVALID_LAUNCH');
 return {parentOrigin,launchId};
}
function readyMessage(editor,launchId){
 if(!editors.includes(editor)||!validId(launchId))throw Error('INVALID_LAUNCH');
 return {protocol:'endy.bridge.bootstrap',version:'1.0',type:'editor.available',source:editor,target:'image',launchId};
}
export function announceEditorReady({transport,editor,launchId}){
 transport.send(readyMessage(editor,launchId));
}
export function listenForEditorReady({transport,editor,launchId,onReady}){
 const expected=readyMessage(editor,launchId);
 if(typeof onReady!=='function')throw Error('INVALID_CALLBACK');
 let received=false;
 const unsubscribe=transport.subscribe(m=>{
  if(received||!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).length!==6)return;
  if(!Object.keys(expected).every(k=>Object.hasOwn(m,k)&&m[k]===expected[k]))return;
  received=true;
  onReady();
 });
 return unsubscribe;
}
