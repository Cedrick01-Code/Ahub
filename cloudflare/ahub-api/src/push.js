const encoder = new TextEncoder();
const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const fromB64url = (value) => Uint8Array.from(atob(value.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-value.length%4)%4)), c=>c.charCodeAt(0));
const concat = (...parts) => { const size=parts.reduce((n,p)=>n+p.length,0); const out=new Uint8Array(size); let offset=0; for(const part of parts){out.set(part,offset);offset+=part.length;} return out; };
async function hkdf(ikm,salt,info,length){
 const key=await crypto.subtle.importKey("raw",ikm,"HKDF",false,["deriveBits"]);
 return new Uint8Array(await crypto.subtle.deriveBits({name:"HKDF",hash:"SHA-256",salt,info},key,length*8));
}
async function vapidAuthorization(endpoint,env){
 const privateJwk=JSON.parse(env.VAPID_PRIVATE_JWK);
 const publicKey=env.VAPID_PUBLIC_KEY;
 if(!privateJwk?.d||!publicKey) throw new Error("VAPID keys are not configured.");
 const audience=new URL(endpoint).origin;
 const header=b64url(encoder.encode(JSON.stringify({typ:"JWT",alg:"ES256"})));
 const payload=b64url(encoder.encode(JSON.stringify({aud:audience,exp:Math.floor(Date.now()/1000)+12*60*60,sub:env.VAPID_SUBJECT||"mailto:admin@ahub.rw"})));
 const unsigned=header+"."+payload;
 const key=await crypto.subtle.importKey("jwk",privateJwk,{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
 const signature=await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,encoder.encode(unsigned));
 return "vapid t="+unsigned+"."+b64url(signature)+", k="+publicKey;
}
async function encryptPayload(subscription,payload){
 const uaPublic=fromB64url(subscription.p256dh);
 const authSecret=fromB64url(subscription.auth);
 const serverKeys=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
 const serverPublic=new Uint8Array(await crypto.subtle.exportKey("raw",serverKeys.publicKey));
 const uaKey=await crypto.subtle.importKey("raw",uaPublic,{name:"ECDH",namedCurve:"P-256"},false,[]);
 const shared=new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH",public:uaKey},serverKeys.privateKey,256));
 const info=concat(encoder.encode("WebPush: info\0"),uaPublic,serverPublic);
 const ikm=await hkdf(shared,authSecret,info,32);
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const cek=await hkdf(ikm,salt,encoder.encode("Content-Encoding: aes128gcm\0"),16);
 const nonce=await hkdf(ikm,salt,encoder.encode("Content-Encoding: nonce\0"),12);
 const key=await crypto.subtle.importKey("raw",cek,{name:"AES-GCM"},false,["encrypt"]);
 const plaintext=concat(encoder.encode(JSON.stringify(payload)),new Uint8Array([2]));
 const ciphertext=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce,tagLength:128},key,plaintext));
 const header=concat(salt,new Uint8Array([0,0,16,0]),new Uint8Array([serverPublic.length]),serverPublic);
 return concat(header,ciphertext);
}
export async function sendWebPush(env,subscription,payload){
 const body=await encryptPayload(subscription,payload);
 const authorization=await vapidAuthorization(subscription.endpoint,env);
 return fetch(subscription.endpoint,{method:"POST",headers:{
  "Authorization":authorization,
  "TTL":"86400",
  "Urgency":"normal",
  "Content-Encoding":"aes128gcm",
  "Content-Type":"application/octet-stream"
 },body});
}
export async function notifyUserDevices(env,userId,payload){
 if(!env.VAPID_PUBLIC_KEY||!env.VAPID_PRIVATE_JWK)return;
 const rows=await env.DB.prepare("SELECT id,endpoint,p256dh,auth FROM push_subscriptions WHERE user_id=?").bind(userId).all();
 await Promise.all((rows.results||[]).map(async sub=>{
  try{
   const result=await sendWebPush(env,sub,payload);
   if(result.status===404||result.status===410)await env.DB.prepare("DELETE FROM push_subscriptions WHERE id=?").bind(sub.id).run();
   else if(!result.ok)console.warn("AHub push delivery failed:",result.status);
  }catch(error){console.warn("AHub push delivery error:",String(error?.message||error));}
 }));
}