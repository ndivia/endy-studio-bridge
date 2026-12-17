import {requireTrustedOrigin} from './integration.mjs';
import {createWindowTransport} from './transport.mjs';
import {createBridge} from './bridge.mjs';

// Direct Window route only. The caller must already hold a trusted WindowProxy
// (e.g. opener or a window opened by an explicit user gesture).
// Never use a BroadcastChannel-discovered UUID as a Window reference or credential.
export function createDirectWindowSession({
  localWindow, peerWindow, peerOrigin, allowedPeerOrigins,
  local, peer, initiator=false, capabilities=[], onContribution,
  allowLocalhost=false, handshakeTimeout, requestTimeout
}) {
  const origin=requireTrustedOrigin(peerOrigin,allowedPeerOrigins,{allowLocalhost});
  if(!localWindow||!peerWindow||localWindow===peerWindow)throw Error('INVALID_PEER');
  const transport=createWindowTransport({localWindow,peerWindow,peerOrigin:origin,allowLocalhost});
  try {
    return createBridge({
      transport,local,peer,initiator,capabilities,onContribution,
      ...(handshakeTimeout===undefined?{}:{handshakeTimeout}),
      ...(requestTimeout===undefined?{}:{requestTimeout})
    });
  } catch(error) {
    transport.close();
    throw error;
  }
}
