export const SITE='https://maxus00labs.pl/panel-test/';
export const APPS=Object.freeze({
 bikes:Object.freeze({name:'Moje Rowery',url:'https://rowery-auth-test.maxus00labs.pl/'}),
 guitar:Object.freeze({name:'Moja Gitara',url:'https://guitar-auth-test.maxus00labs.pl/'}),
 kitchen:Object.freeze({name:'Moja Kuchnia',url:'https://kuchnia-auth-test.maxus00labs.pl/'})
});
export function validLocation(url){return url.origin===new URL(SITE).origin&&url.pathname===new URL(SITE).pathname}
export function validatedApps(data){
 if(!data||data.schema!=='maxus00labs-test-launchpad-v1'||!Array.isArray(data.apps)||data.apps.length!==3)return null;
 const ids=new Set();
 for(const app of data.apps){if(!app||!Object.hasOwn(APPS,app.id)||ids.has(app.id)||app.url!==APPS[app.id].url)return null;ids.add(app.id);}
 return Object.entries(APPS).map(([id,a])=>({id,...a}));
}
export function versionFromTitle(title){
 if(typeof title!=='string'||title.length>300||!(/\bTEST\b/i.test(title)))return null;
 const m=title.match(/\b\d{1,3}\.\d{1,3}\.\d{1,3}(?:-r\d{1,3})?\b/i);return m?.[0]??null;
}
export async function versionStatus(app,fetcher=fetch){
 if(!Object.hasOwn(APPS,app.id)||app.url!==APPS[app.id].url)return null;
 let reader, timer, ac=new AbortController();
 try{
 timer=setTimeout(()=>ac.abort(),8000);
 const res=await fetcher(app.url,{credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:ac.signal});
 if(!res.ok||!res.body||!res.headers.get('content-type')?.includes('text/html'))return null;
 reader=res.body.getReader();let total=0,txt='',dec=new TextDecoder();
 while(total<65536){let {done,value}=await reader.read();if(done)break;total+=value.byteLength;txt+=dec.decode(value.subarray(0,Math.max(0,65536-(total-value.byteLength))),{stream:true});let match=txt.match(/<title\b[^>]*>([^<]{0,300})<\/title>/i);if(match)return versionFromTitle(match[1]);}
 return null;
 }catch{return null;}finally{clearTimeout(timer);if(reader)try{await reader.cancel()}catch{}}
}
export async function authorized(client,now=Date.now()){
 try{const first=await client.auth.getSession();const session=first.data?.session;
 if(first.error||!session?.access_token||!session.user?.id||!Number.isFinite(session.expires_at)||session.expires_at*1000<=now)return {kind:'signedout'};
 const user=await client.auth.getUser();if(user.error||user.data?.user?.id!==session.user.id)return {kind:'denied'};
 const rpc=await client.rpc('maxus_test_portal_links');if(rpc.error)return {kind:'denied'};
 const apps=validatedApps(rpc.data);if(!apps)return {kind:'denied'};
 const again=await client.auth.getSession();
 if(again.error||again.data?.session?.user?.id!==session.user.id||again.data?.session?.access_token!==session.access_token)return {kind:'retry'};
 return {kind:'ok',apps,expiry:session.expires_at*1000};
 }catch{return {kind:'denied'};}
}
