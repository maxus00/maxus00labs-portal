import {SITE,validLocation,authorized,versionStatus} from './logic.mjs';
import {ENV} from './config.mjs';
const status=document.querySelector('#status'),appList=document.querySelector('#apps'),login=document.querySelector('#login'),logout=document.querySelector('#logout'),refresh=document.querySelector('#refresh');
let epoch=0,expiryTimer;
function clear(){epoch++;clearTimeout(expiryTimer);appList.hidden=true;appList.replaceChildren();}
function state(msg,loginVisible=false,logoutVisible=false,refreshVisible=false){status.textContent=msg;login.hidden=!loginVisible;logout.hidden=!logoutVisible;refresh.hidden=!refreshVisible;}
if(!validLocation(new URL(location.href))){
 clear(); state('Otwórz panel pod oficjalnym adresem maxus00labs.pl.');
 const a=document.createElement('a');a.href=SITE;a.textContent='Przejdź do Panelu TEST';status.append(' ',a);
}else{
 const client=globalThis.supabase.createClient(ENV.url,ENV.key,{auth:{flowType:'pkce',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true,storageKey:'maxus00labs-portal-test-v1'}});
 let checking=false,requested=false,ready=false;
 async function check(){
  if(!ready)return;
  if(checking){requested=true;clear();return;}
  checking=true;clear();const e=epoch;state('Sprawdzam dostęp…',false,true,true);
  try{
   const result=await authorized(client);
   if(e!==epoch)return;
   if(result.kind==='signedout'){state('Zaloguj się swoim kontem Google.',true);return;}
   if(result.kind==='retry'){requested=true;return;}
   if(result.kind!=='ok'||result.expiry<=Date.now()){state('Nie udało się potwierdzić dostępu do panelu.',false,true,true);return;}
   state('Dostęp do Panelu TEST potwierdzony.',false,true,true);
   appList.hidden=false;
   expiryTimer=setTimeout(()=>{clear();void check()},Math.max(0,result.expiry-Date.now()));
   for(const app of result.apps){
    const card=document.createElement('article'),title=document.createElement('h2'),version=document.createElement('p'),a=document.createElement('a');
    title.textContent=app.name;version.textContent='Sprawdzam wersję TEST…';
    a.textContent='Otwórz TEST';a.href=app.url;a.target='_blank';a.rel='noopener noreferrer';
    card.append(title,version,a);appList.append(card);
    void versionStatus(app).then(v=>{if(e===epoch)version.textContent=v?'Wersja odczytana: '+v:'Wersja: nie udało się potwierdzić';});
   }
  }finally{checking=false;if(requested){requested=false;setTimeout(check,0)}}
 }
 client.auth.onAuthStateChange((event)=>{clear();if(event==='SIGNED_OUT')state('Zaloguj się swoim kontem Google.',true);else if(ready)setTimeout(check,0)});
 refresh.addEventListener('click',()=>void check());
 login.addEventListener('click',async()=>{clear();state('Przechodzę do Google…');try{const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:SITE,scopes:'openid email profile'}});if(error)throw error;}catch{state('Logowanie nie powiodło się. Spróbuj ponownie.',true)}});
 logout.addEventListener('click',async()=>{clear();ready=false;state('Wylogowuję…');try{const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;state('Wylogowano z Panelu TEST.',true);}catch{state('Nie udało się potwierdzić wylogowania. Ponów próbę.',false,true);}finally{ready=true;}});
 document.addEventListener('visibilitychange',()=>{clear();if(!document.hidden)void check()});
 window.addEventListener('pageshow',()=>void check());window.addEventListener('online',()=>void check());window.addEventListener('offline',()=>{clear();state('Brak połączenia. Dostęp wymaga weryfikacji.',false,true,true)});
 setInterval(()=>{if(!document.hidden)void check()},60000);
 const current=new URL(location.href),codes=current.searchParams.getAll('code'),hasError=current.searchParams.has('error')||current.searchParams.has('error_code');
 if(current.search||current.hash)history.replaceState(null,'',SITE);
 if(codes.length===1&&!hasError&&!current.hash){
  try{const {error}=await client.auth.exchangeCodeForSession(codes[0]);if(error)throw error;}
  catch{state('Nie udało się zakończyć logowania. Spróbuj ponownie.',true);ready=true;}
 }else if(codes.length||hasError||current.hash){state('Nie udało się zakończyć logowania. Spróbuj ponownie.',true);}
 ready=true;void check();
}
