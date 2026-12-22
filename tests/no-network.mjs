// Preloaded by the test runner (scripts/test-suite.mjs): tests must not depend on the internet.
// Connections from Node to anything but this machine fail at once, as if the network were down.
import net from 'node:net';
const connect=net.Socket.prototype.connect,LOCAL=/^(localhost|127\.|::1$|::ffff:127\.|0\.0\.0\.0$|\[::1\]$)/;
net.Socket.prototype.connect=function(...args){
 const options=Array.isArray(args[0])?args[0][0]:args[0],host=options?.host;
 if(!host||LOCAL.test(host))return connect.apply(this,args);
 process.nextTick(()=>this.destroy(Object.assign(new Error(`Test tried to reach ${host}; stub the request instead`),{code:'ENETUNREACH'})));
 return this;
};
