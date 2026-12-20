// Decrypt what _push.encrypt produces, as a browser would (RFC 8291), and verify the VAPID signature.
const crypto=require('crypto');const P=require('../api/_push.js');
const ua=crypto.createECDH('prime256v1');ua.generateKeys();const auth=crypto.randomBytes(16);
const msg={title:'Client nou',body:'[test] Atelier Nora · Îl facem noi',url:'/admin/'};
const blob=P.encrypt(JSON.stringify(msg),P.b64u(ua.getPublicKey()),P.b64u(auth));
const salt=blob.subarray(0,16),rs=blob.readUInt32BE(16),idlen=blob[20],asPub=blob.subarray(21,21+idlen),ct=blob.subarray(21+idlen);
const shared=ua.computeSecret(asPub);
const ikm=Buffer.from(crypto.hkdfSync('sha256',shared,auth,Buffer.concat([Buffer.from('WebPush: info\0'),ua.getPublicKey(),asPub]),32));
const cek=Buffer.from(crypto.hkdfSync('sha256',ikm,salt,Buffer.from('Content-Encoding: aes128gcm\0'),16));
const nonce=Buffer.from(crypto.hkdfSync('sha256',ikm,salt,Buffer.from('Content-Encoding: nonce\0'),12));
const d=crypto.createDecipheriv('aes-128-gcm',cek,nonce);d.setAuthTag(ct.subarray(ct.length-16));
const pt=Buffer.concat([d.update(ct.subarray(0,ct.length-16)),d.final()]);
const ok1=pt[pt.length-1]===2&&JSON.parse(pt.subarray(0,pt.length-1)).body===msg.body&&rs===4096&&idlen===65;
console.log(ok1?'PASS payload decrypts like a browser would':'FAIL payload');
// VAPID
const kp=crypto.generateKeyPairSync('ec',{namedCurve:'P-256'});const jwk=kp.privateKey.export({format:'jwk'});
const pub=P.b64u(Buffer.concat([Buffer.from([4]),P.unb64u(jwk.x),P.unb64u(jwk.y)])),priv=jwk.d;
const h=P.vapidHeader('https://web.push.apple.com/abc',pub,priv,'mailto:creativeohi2026@gmail.com');
const t=h.match(/t=([^,]+)/)[1],[a,b,s]=t.split('.');
const v=crypto.verify('sha256',Buffer.from(a+'.'+b),{key:kp.publicKey,dsaEncoding:'ieee-p1363'},P.unb64u(s));
const claims=JSON.parse(P.unb64u(b));
console.log(v&&claims.aud==='https://web.push.apple.com'&&h.includes('k='+pub)?'PASS VAPID token is signed and addressed correctly':'FAIL vapid');
