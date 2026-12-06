import {readFileSync} from 'node:fs';
import {lookup} from 'node:dns/promises';
import {isIP} from 'node:net';
import {request as httpRequest} from 'node:http';
import {request as httpsRequest} from 'node:https';
import {checkServerIdentity,connect as tlsConnect} from 'node:tls';
import {gunzipSync,inflateSync,brotliDecompressSync} from 'node:zlib';
export const DEFAULT_SCHOOL=JSON.parse(readFileSync(new URL('../school-defaults.json',import.meta.url),'utf8'));
// Validated the certificate chain and hostname as of 2026-11-20 with the standard CA bundle.
const sdutLabOrigin='https://syjxgl.sdut.edu.cn';
const sdutLabCertificate='E1:8E:76:A0:8C:FE:C7:0E:97:A5:85:81:D9:B3:37:17:81:CA:7C:96:03:77:83:EA:EB:3E:31:86:E0:90:2B:DD';
const sdutLabCertificateGraceEnds=Date.parse('2026-12-05T00:00:00Z');
const urlFields=['app_origin','app_h5_base','jw_base','lab_base','sso_base'];
const fail=code=>{throw Object.assign(new Error(code),{code});};
const invalidCertificateCodes=new Set([
 'CERT_NOT_YET_VALID','CERT_REVOKED','ERR_TLS_CERT_ALTNAME_INVALID',
 'DEPTH_ZERO_SELF_SIGNED_CERT','SELF_SIGNED_CERT_IN_CHAIN',
 'UNABLE_TO_GET_ISSUER_CERT','UNABLE_TO_GET_ISSUER_CERT_LOCALLY','UNABLE_TO_VERIFY_LEAF_SIGNATURE',
]);
export function publicAddress(address){
 if(isIP(address)===4){const [a,b,c]=address.split('.').map(Number);return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113);}
 if(isIP(address)===6)return /^[23][0-9a-f]{0,3}:/i.test(address)&&!address.toLowerCase().startsWith('2001:db8:');
 return false;
}
export function schoolProfile(config={}){
 const custom=config.school_profile==='custom';
 const school=custom?{...Object.fromEntries(Object.entries(DEFAULT_SCHOOL).map(([key,value])=>[key,urlFields.includes(key)||['name','app_school_id','app_yyid'].includes(key)?'':value])),...config.school_custom}:{...DEFAULT_SCHOOL};
 for(const key of urlFields){
  const value=school[key];if(!value)continue;
  let url;try{url=new URL(value);}catch{fail('SCHOOL_CONFIG_INVALID');}
  if(!['https:',...(key==='app_origin'?['http:']:[])].includes(url.protocol)||url.username||url.password||url.search||url.hash||/[\s\\%]/.test(value)||url.hostname==='localhost'||url.hostname.endsWith('.localhost')||url.hostname.endsWith('.local')||url.hostname.endsWith('.internal'))fail('SCHOOL_CONFIG_INVALID');
  if(isIP(url.hostname.replace(/^\[|\]$/g,''))&&!publicAddress(url.hostname.replace(/^\[|\]$/g,'')))fail('SCHOOL_CONFIG_INVALID');
  if(key==='app_origin'&&url.pathname!=='/')fail('SCHOOL_CONFIG_INVALID');
  school[key]=value.replace(/\/+$/,'');
 }
 return {...school,custom};
}
export function endpoint(base,path){if(!base)fail('SCHOOL_ENDPOINT_MISSING');return base.replace(/\/+$/,'')+'/'+path.replace(/^\/+/, '');}
export function requireEndpoints(school,keys){for(const key of keys)if(!school[key])fail('SCHOOL_ENDPOINT_MISSING');}
export function schoolFetch(school,origins,fetchImpl=globalThis.fetch,lookupImpl=lookup){
 const allowed=new Set(origins.filter(Boolean).map(base=>new URL(base).origin)),checked=new Map();
 return async function(url,options={}){
  url=new URL(url);if(!allowed.has(url.origin)||url.username||url.password)fail('UNEXPECTED_AUTH_ORIGIN');
  if(school.custom&&!checked.has(url.hostname)){
   const addresses=await lookupImpl(url.hostname.replace(/^\[|\]$/g,''),{all:true,verbatim:true});
   if(!addresses.length||addresses.some(entry=>!publicAddress(entry.address)))fail('SCHOOL_ADDRESS_NOT_PUBLIC');
   checked.set(url.hostname,addresses);
  }
  try{
   if(!school.custom&&fetchImpl===globalThis.fetch&&url.origin===sdutLabOrigin&&
      process.env.KOMA_SDUT_LAB_ALLOW_EXPIRED_CERT==='1'&&Date.now()<sdutLabCertificateGraceEnds){
    return await pinnedFetch(url,options,{
     createConnection(_connection,callback){
      // Give HTTP the socket only after checking the peer, so it cannot send credentials first.
      const socket=tlsConnect({host:url.hostname,servername:url.hostname,port:443,
       signal:options.signal,rejectUnauthorized:false},()=>{
       const certificate=socket.getPeerCertificate();
       const knownExpiredCertificate=socket.authorizationError==='CERT_HAS_EXPIRED'&&
        certificate.fingerprint256===sdutLabCertificate&&Date.now()<sdutLabCertificateGraceEnds&&
        !checkServerIdentity(url.hostname,certificate);
       if(!socket.authorized&&!knownExpiredCertificate){
        socket.destroy(Object.assign(new Error('SCHOOL_CERT_INVALID'),{code:'SCHOOL_CERT_INVALID'}));
        return;
       }
       socket.removeListener('error',callback);
       callback(null,socket);
      });
      socket.once('error',callback);
     },
    });
   }
   // Pin the validated DNS answer to the connection; never resolve a second time.
   if(school.custom&&fetchImpl===globalThis.fetch){
    const addresses=checked.get(url.hostname);
    return await pinnedFetch(url,options,{agent:false,
     lookup:(_host,settings,callback)=>settings.all?callback(null,addresses):callback(null,addresses[0].address,addresses[0].family),
    });
   }
   return await fetchImpl(url,{...options,redirect:'manual'});
  }catch(error){
   const code=error?.cause?.code??error?.code;
   if(code==='CERT_HAS_EXPIRED')fail('SCHOOL_CERT_EXPIRED');
   if(invalidCertificateCodes.has(code))fail('SCHOOL_CERT_INVALID');
   throw error;
  }
 };
}
function pinnedFetch(url,options,connection){
 return new Promise((resolve,reject)=>{
  const request=(url.protocol==='https:'?httpsRequest:httpRequest)(url,{method:options.method??'GET',headers:options.headers,signal:options.signal,...connection},response=>{
   const chunks=[];let size=0;const max=8*1024*1024;
   response.on('data',chunk=>{size+=chunk.length;if(size>max)response.destroy(new Error('RESPONSE_TOO_LARGE'));else chunks.push(chunk);});
   response.on('error',reject);
   response.on('end',()=>{try{
    let body=Buffer.concat(chunks);const encoding=response.headers['content-encoding'];
    if(encoding==='gzip')body=gunzipSync(body,{maxOutputLength:max});else if(encoding==='deflate')body=inflateSync(body,{maxOutputLength:max});else if(encoding==='br')body=brotliDecompressSync(body,{maxOutputLength:max});
    const headers=new Headers();for(const [key,value] of Object.entries(response.headers)){if(Array.isArray(value))for(const item of value)headers.append(key,item);else if(value!==undefined)headers.append(key,value);}
    resolve(new Response([204,205,304].includes(response.statusCode)?null:body,{status:response.statusCode,headers}));
   }catch(error){reject(error);}});
  });
  request.on('error',reject);request.end(options.body);
 });
}
export function jwProfile(profile,school){
 requireEndpoints(school,['jw_base']);const url=new URL(school.jw_base),prefix=url.pathname.replace(/\/+$/,'');
 return {...profile,origin:url.origin,contextPath:prefix,path:prefix+'/kbcx/xskbcx_cxXsgrkb.html',periodsPath:prefix+'/kbcx/xskbcx_cxRjc.html',periodsForm:{...profile.periodsForm,xqh_id:school.jw_campus_id},examPath:prefix+'/kwgl/kscx_cxXsksxxIndex.html',school_config:{school_profile:school.custom?'custom':'sdut',school_custom:school.custom?Object.fromEntries(Object.entries(school).filter(([key])=>key!=='custom')):{}}};
}
