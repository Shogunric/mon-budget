/* Mes comptes — appli locale chiffrée. Les données ne quittent jamais l'appareil.
   Le même code fabrique « Mon budget » (mode « libre ») : sans mot de passe ni code, sans synchro, rangement séparé. */
'use strict';
{
const LIBRE=document.documentElement.getAttribute('data-mode')==='libre',APPN=LIBRE?'Mon budget':'Mes comptes',PFX=LIBRE?'mb-':'mc-';
const APPV=LIBRE?'2.2.0':'1.8.0';
/* ================= outils ================= */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const fE=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
const fE0=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const fCmp=new Intl.NumberFormat('fr-FR',{notation:'compact',maximumFractionDigits:1});
const r2=n=>Math.round((+n||0)*100)/100;
const eur=n=>fE.format(r2(n));
const eur0=n=>fE0.format(Math.round(+n||0));
const sgn=n=>(n>0.004?'+':n<-0.004?'−':'')+eur(Math.abs(n));
const sgn0=n=>(n>0.5?'+':n<-0.5?'−':'')+eur0(Math.abs(n));
const fin=n=>String(r2(n)).replace('.',',');
const cls=n=>n>0.004?'pos':n<-0.004?'neg':'';
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dstr(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return dstr(d)};
const ym=d=>String(d).slice(0,7);
const okd=x=>/^\d{4}-\d{2}-\d{2}$/.test(x);
const okm=x=>/^\d{4}-\d{2}$/.test(x);
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const MC=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const mLabel=m=>MOIS[+m.slice(5,7)-1]+' '+m.slice(0,4);
const addM=(m,k)=>{let y=+m.slice(0,4),mo=+m.slice(5,7)-1+k;y+=Math.floor(mo/12);mo=((mo%12)+12)%12;return y+'-'+pad(mo+1)};
const lastDay=m=>m+'-'+pad(new Date(+m.slice(0,4),+m.slice(5,7),0).getDate());
const frD=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'';
const frDs=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
const fmtAt=s=>{const d=new Date(s);return isNaN(d)?'':pad(d.getDate())+'/'+pad(d.getMonth()+1)+'/'+d.getFullYear()+' à '+pad(d.getHours())+'h'+pad(d.getMinutes())};
const uid=()=>{const b=crypto.getRandomValues(new Uint8Array(6));return Array.from(b,x=>x.toString(36).padStart(2,'0')).join('').slice(0,9)+Date.now().toString(36).slice(-4)};
const lsGet=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const nl=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase();
const ICON_E='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const ICON_D='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
const ICON_R='<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" style="vertical-align:-2px"><path d="M4 12a8 8 0 0 1 14-5l2-2v6h-6l2.5-2.5A5.5 5.5 0 0 0 6.5 12M20 12a8 8 0 0 1-14 5l-2 2v-6h6l-2.5 2.5A5.5 5.5 0 0 0 17.5 12" fill="currentColor"/></svg>';
const LOGO='<img src="icons/icon-192.png" width="40" height="40" alt="">';
const ICON_MOON='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
const ICON_SUN='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>';
const DAYS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const CAT_E={chauffage:'🔥',logement:'🏠',courses:'🛒',transport:'🚗',factures:'💡',credits:'🏦',sante:'💊',abos:'📺',loisirs:'🎉',shopping:'🛍️',famille:'🧸',impots:'🧾',divers:'📦',salaire:'💼',aides:'🤝',autres_rev:'💶',virement:'🔁'};
const ACC_E={courant:['💳','c1'],livret:['🐷','c2'],joint:['👫',''],autre:['🗂️','']};

function parseAmount(s){
  if(s==null)return NaN;s=String(s).trim();if(!s)return NaN;let neg=false;
  if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1)}
  s=s.replace(/EUR/gi,'').replace(/[\s  €$]/g,'').replace(/[−–]/g,'-');
  if(s.endsWith('-')){neg=!neg;s=s.slice(0,-1)}
  if(s.startsWith('+'))s=s.slice(1);
  if(s.startsWith('-')){neg=!neg;s=s.slice(1)}
  const lc=s.lastIndexOf(','),ld=s.lastIndexOf('.');
  if(lc>-1&&ld>-1){s=lc>ld?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'')}
  else if(lc>-1){s=(s.match(/,/g).length>1)?s.replace(/,/g,''):s.replace(',','.')}
  else if(ld>-1&&s.match(/\./g).length>1){s=s.replace(/\./g,'')}
  if(!/^\d*\.?\d+$/.test(s))return NaN;const n=parseFloat(s);return neg?-n:n;
}
const okD=(y,mo,d)=>mo>=1&&mo<=12&&d>=1&&d<=31&&y>1970&&y<2100?y+'-'+pad(mo)+'-'+pad(d):null;
function parseDate(s){
  s=String(s||'').trim();let m=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/);if(m)return okD(+m[1],+m[2],+m[3]);
  m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/);if(m){let y=+m[3];if(y<100)y+=2000;return okD(y,+m[2],+m[1])}return null;
}
function parseCSV(t,sep){
  const rows=[];let row=[],f='',q=false;
  for(let i=0;i<t.length;i++){const c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"'&&f.trim()===''){q=true;f=''}
    else if(c===sep){row.push(f);f=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f=''}
    else f+=c}
  if(f!==''||row.length){row.push(f);rows.push(row)}
  return rows.filter(r=>r.some(c=>c.trim()!=='')).map(r=>r.map(c=>c.trim()));
}
function detectSep(t){const L=t.split(/\r?\n/).slice(0,40);let best=';',bn=-1;for(const s of [';','\t',',','|']){const n=L.filter(l=>l.includes(s)).length;if(n>bn){bn=n;best=s}}return best}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:type||'application/octet-stream'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}

/* ================= chiffrement ================= */
const te=new TextEncoder(),td=new TextDecoder();
const rand=n=>crypto.getRandomValues(new Uint8Array(n));
function u8b64(u8){let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)}
function b64u8(s){const b=atob(s);const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
const PW_ITER=600000,RC_ITER=100000;
const aadFor=user=>te.encode('mes-comptes:v1:'+user);
async function kdf(secret,salt,iter){const base=await crypto.subtle.importKey('raw',te.encode(secret),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function aesEnc(key,bytes,aad){const iv=rand(12);const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,bytes));return{iv:u8b64(iv),ct:u8b64(ct)}}
async function aesDec(key,o,aad){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b64u8(o.iv),additionalData:aad},key,b64u8(o.ct)))}
const importDek=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function wrapDek(secret,iter,dekRaw,aad){const salt=rand(16);const k=await kdf(secret,salt,iter);return{salt:u8b64(salt),iter,...(await aesEnc(k,dekRaw,aad))}}
async function unwrapDek(secret,w,aad){const k=await kdf(secret,b64u8(w.salt),w.iter);return aesDec(k,w,aad)}
const normUser=u=>String(u||'').trim().toLowerCase();
const normRc=s=>String(s||'').toUpperCase().replace(/[^A-Z2-7]/g,'');

/* ----- code horaire (TOTP, RFC 6238, période 3600 s) ----- */
const PERIOD=3600,B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32enc(u8){let bits=0,val=0,out='';for(const b of u8){val=(val<<8)|b;bits+=8;while(bits>=5){out+=B32[(val>>>(bits-5))&31];bits-=5}val&=(1<<bits)-1}if(bits>0)out+=B32[(val<<(5-bits))&31];return out}
function b32dec(s){s=normRc(s);let bits=0,val=0;const out=[];for(const c of s){val=(val<<5)|B32.indexOf(c);bits+=5;if(bits>=8){out.push((val>>>(bits-8))&255);bits-=8}val&=(1<<bits)-1}return new Uint8Array(out)}
async function hotp(secret,counter){const key=await crypto.subtle.importKey('raw',secret,{name:'HMAC',hash:'SHA-1'},false,['sign']);const buf=new ArrayBuffer(8),dv=new DataView(buf);dv.setUint32(0,Math.floor(counter/2**32));dv.setUint32(4,counter>>>0);const h=new Uint8Array(await crypto.subtle.sign('HMAC',key,buf));const o=h[19]&15;const bin=((h[o]&127)<<24)|(h[o+1]<<16)|(h[o+2]<<8)|h[o+3];return String(bin%1e6).padStart(6,'0')}
async function totpOk(secret,code,per){per=per||PERIOD;code=String(code||'').replace(/\D/g,'');if(code.length!==6)return false;const step=Math.floor(Date.now()/1000/per);for(const d of [0,-1,1])if(await hotp(secret,step+d)===code)return true;return false}
const minsLeft=()=>Math.ceil((PERIOD-(Math.floor(Date.now()/1000)%PERIOD))/60);
const leftTxt=per=>(per||PERIOD)>=120?'Le code actuel change dans '+minsLeft()+' min.':'Le code change toutes les 30 secondes : tapez-le avant qu’il change.';
const appName=per=>(per||PERIOD)>=120?'Aegis':'Microsoft Authenticator';
const AUTH={3600:{t:'Aegis : code toutes les heures',d:'à installer, gratuit (Google Play Store)'},30:{t:'Microsoft Authenticator : code toutes les 30 s',d:'l’appli que vous avez déjà (marche aussi avec Google Authenticator)'}};
const perSeg=(name,per)=>'<div class="seg" role="radiogroup" aria-label="Appli de code">'+[3600,30].map(v=>'<label><input type="radio" name="'+name+'" value="'+v+'"'+(v===per?' checked':'')+'><span class="col">'+AUTH[v].t+'<small>'+AUTH[v].d+'</small></span></label>').join('')+'</div>';
const authSteps=per=>per>=120?'<li>Installez <b>Aegis Authenticator</b> (gratuit, Google Play Store).</li><li>Dans Aegis, touchez <b>+</b> puis <b>Scanner un code QR</b>, et visez le carré ci-dessous.</li><li>Tapez ici le code à 6 chiffres qu’Aegis affiche.</li>':'<li>Ouvrez <b>Microsoft Authenticator</b>.</li><li>Touchez <b>+</b> (Ajouter un compte), puis <b>Autre compte (Google, Facebook, etc.)</b>, et visez le carré ci-dessous.</li><li>Tapez ici le code à 6 chiffres affiché sous « Mes comptes ».</li>';
function otpUri(secretB32,user,per){per=per||PERIOD;const lab=encodeURIComponent('Mes comptes:'+user);return 'otpauth://totp/'+lab+'?secret='+secretB32+'&issuer='+encodeURIComponent('Mes comptes')+'&algorithm=SHA1&digits=6&period='+per}
function qrSvg(text,ecc){try{const q=qrcode(0,ecc||'M');q.addData(text);q.make();return q.createSvgTag({cellSize:5,margin:2,scalable:true})}catch(e){return '<p class="err">QR code indisponible : utilisez la clé ci-dessous.</p>'}}
function fmtRc(s){return s.match(/.{1,4}/g).join('-')}
function pwScore(p,user){let s=0;if(p.length>=10)s++;if(p.length>=14)s++;if(/[a-z]/.test(p)&&/[A-Z]/.test(p))s++;if(/\d/.test(p))s++;if(/[^A-Za-z0-9]/.test(p))s++;const low=p.toLowerCase();if(['motdepasse','password','azerty','qwerty','123456','soleil','bonjour'].some(w=>low.includes(w))||(user&&low.includes(user)))s=Math.min(s,1);if(/^(.)\1+$/.test(p))s=0;return Math.min(4,s)}
const PW_TXT=['Trop faible','Faible','Moyen','Bon','Excellent'];

/* ----- stockage local (IndexedDB, repli localStorage) ----- */
const Store={db:null,
  async open(){if(this.db)return this.db;this.db=await new Promise((res,rej)=>{const r=indexedDB.open(LIBRE?'mon-budget':'mes-comptes',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});return this.db},
  async get(k){try{const db=await this.open();return await new Promise((res,rej)=>{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}catch(e){try{const v=localStorage.getItem(PFX+k);return v?JSON.parse(v):undefined}catch(x){return undefined}}},
  async set(k,v){try{const db=await this.open();await new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error)})}catch(e){localStorage.setItem(PFX+k,JSON.stringify(v))}},
  async del(k){try{const db=await this.open();await new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').delete(k);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error)})}catch(e){}try{localStorage.removeItem(PFX+k)}catch(e){}}
};
const guard={get(){try{return JSON.parse(localStorage.getItem(PFX+'guard')||'{}')}catch(e){return{}}},set(g){try{localStorage.setItem(PFX+'guard',JSON.stringify(g))}catch(e){}},
  fail(){const g=this.get();g.f=(g.f||0)+1;if(g.f>=5)g.u=Date.now()+Math.min(15*60e3,30e3*2**(g.f-5));this.set(g)},ok(){this.set({})},wait(){const g=this.get();return g.u&&g.u>Date.now()?Math.ceil((g.u-Date.now())/1000):0}};

/* ================= données par défaut ================= */
const TYPES={courant:'Compte courant',livret:'Livret / épargne',joint:'Compte joint',autre:'Autre'};
const EVERY={1:'tous les mois',3:'tous les 3 mois',6:'tous les 6 mois',12:'tous les ans'};
const DEF_CATS=[['logement','Logement','dep',700],['courses','Courses','dep',400],['transport','Transport et carburant','dep',150],['factures','Énergie et factures','dep',150],['chauffage','Chauffage (pellets, fioul…)','dep',0],['credits','Crédits et prêts','dep',0],['sante','Santé','dep',40],['abos','Abonnements','dep',40],['loisirs','Loisirs et sorties','dep',120],['shopping','Shopping','dep',100],['famille','Enfants et famille','dep',80],['impots','Impôts et taxes','dep',0],['divers','Divers','dep',60],['salaire','Salaire','rev',0],['aides','Aides et allocations','rev',0],['autres_rev','Autres revenus','rev',0],['virement','Virement entre comptes','int',0]].map(([id,name,kind,budget])=>({id,name,kind,budget}));
const PROTECT=['virement','divers','autres_rev'];
const ENSURE=['virement','divers','autres_rev','credits'];
const DEF_RULES=[['CARREFOUR','courses'],['LECLERC','courses'],['AUCHAN','courses'],['LIDL','courses'],['INTERMARCHE','courses'],['ALDI','courses'],['MONOPRIX','courses'],['SUPER U','courses'],['TOTALENERGIES','transport'],['TOTAL','transport'],['ESSO','transport'],['SHELL','transport'],['SNCF','transport'],['PEAGE','transport'],['EDF','factures'],['ENGIE','factures'],['ORANGE','factures'],['FREE','factures'],['SFR','factures'],['BOUYGUES','factures'],['PHARMACIE','sante'],['DOCTOLIB','sante'],['NETFLIX','abos'],['SPOTIFY','abos'],['DISNEY','abos'],['AMAZON','shopping'],['LOYER','logement'],['ECHEANCE PRET','credits'],['CREDIT','credits'],['SALAIRE','salaire'],['CAF','aides'],['DGFIP','impots'],['IMPOT','impots']].map(([kw,cat])=>({kw,cat}));
const blank=()=>({v:2,accounts:[{id:'cc',name:'Compte courant',type:'courant',initial:0}],cats:clone(DEF_CATS).map(c=>({...c,budget:null})),rules:clone(DEF_RULES),ops:[],recs:[],prefs:{autolock:5,lastExport:''},gone:{}});

/* ================= récurrentes ================= */
const occDate=(r,m)=>m+'-'+pad(Math.min(r.day,+lastDay(m).slice(8)));
function occs(r,fromM,toDate){const out=[];let m=r.start,g=0;while(m<fromM&&g<2000){m=addM(m,r.every);g++}while(g++<2000){if(r.end&&m>r.end)break;const d=occDate(r,m);if(d>toDate)break;out.push([m,d]);m=addM(m,r.every)}return out}
const nextFrom=r=>r.done?addM(r.done,r.every):r.start;
/* montant d'une récurrente pour un mois (peut être changé pour un seul mois, 0 = rien ce mois-là) */
const ramt=(r,m)=>r.over&&Object.prototype.hasOwnProperty.call(r.over,m)?r.over[m]:r.amount;
/* budget d'une catégorie pour un mois : null = pas de limite ; un mois peut avoir ses propres montants */
const budOf=(c,m)=>{const q=S&&S.prefs.mbud&&S.prefs.mbud[m];return q&&Object.prototype.hasOwnProperty.call(q,c.id)?q[c.id]:(c.budget===undefined?null:c.budget)};
const ownBud=(c,m)=>{const q=S&&S.prefs.mbud&&S.prefs.mbud[m];return !!q&&Object.prototype.hasOwnProperty.call(q,c.id)};
const budCats=m=>S.cats.filter(c=>c.kind==='dep'&&budOf(c,m)!==null);
function genOcc(s,r,m,d){
  const A=ramt(r,m);if(!(A>0))return 0;
  const base='r-'+r.id+'-'+m,an=id=>(s.accounts.find(a=>a.id===id)||{name:'compte'}).name,gn=s.gone||{};if(gn['ops:'+base]||gn['ops:'+base+'-a'])return 0;
  if(r.type==='vir'){if(s.ops.some(o=>o.id===base+'-a'))return 0;s.ops.push({id:base+'-a',date:d,label:r.label||'Virement vers '+an(r.to),amount:-A,acc:r.acc,cat:'virement',link:base,rec:r.id},{id:base+'-b',date:d,label:r.label||'Virement depuis '+an(r.acc),amount:A,acc:r.to,cat:'virement',link:base,rec:r.id});return 1}
  if(s.ops.some(o=>o.id===base))return 0;s.ops.push({id:base,date:d,label:r.label,amount:r.type==='dep'?-A:A,acc:r.acc,cat:r.cat,rec:r.id});return 1;
}
function runRecurring(){const t=today();let n=0;S.recs.forEach(r=>{if(!r.active)return;const L=occs(r,nextFrom(r),t);L.slice(-120).forEach(([m,d])=>{n+=genOcc(S,r,m,d)});if(L.length)r.done=L[L.length-1][0]});return n}
function upcoming(fromDate,toDate,zero){const out=[];S.recs.forEach(r=>{if(!r.active)return;occs(r,nextFrom(r),toDate).forEach(([m,d])=>{const a=ramt(r,m);if(d>fromDate&&(a>0||zero))out.push({r,m,d,a})})});return out.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0)}
const recSign=(r,acc,a)=>{if(a===undefined)a=r.amount;return r.type==='rev'?(acc==null||r.acc===acc?a:0):r.type==='dep'?(acc==null||r.acc===acc?-a:0):(acc==null?0:(r.acc===acc?-a:0)+(r.to===acc?a:0))};

function norm(o){
  const b=blank();if(!o||typeof o!=='object')return b;
  const arr=x=>Array.isArray(x)?x:[];const n=x=>{const v=+x;return isFinite(v)?v:0};const str=x=>typeof x==='string'?x:(x==null?'':String(x));
  const ts=x=>{const v=Math.round(+x);return isFinite(v)&&v>0?v:0},U=x=>ts(x&&x.u)?{u:ts(x.u)}:{};
  const P=o.prefs&&typeof o.prefs==='object'?o.prefs:{},sy=P.sync&&typeof P.sync==='object'&&P.sync.owner&&P.sync.repo&&P.sync.token?P.sync:null;
  const legacy=!(+o.v>=2);  /* avant la version 2, un budget à 0 voulait dire « pas de budget » */
  const bud=x=>x===null||x===undefined||x===''||!isFinite(+x)||+x<0||(legacy&&+x===0)?null:r2(+x);
  const over=x=>{const r={};if(x&&typeof x==='object')Object.keys(x).filter(okm).slice(0,600).forEach(m=>{const v=+x[m];if(isFinite(v)&&v>=0&&v<=1e8)r[m]=r2(v)});return Object.keys(r).length?r:null};
  const mbud=x=>{const r={};if(x&&typeof x==='object')Object.keys(x).filter(okm).forEach(m=>{const q=x[m],w={};if(q&&typeof q==='object')Object.keys(q).forEach(k=>{w[str(k)]=bud(q[k])});if(Object.keys(w).length)r[m]=w});return Object.keys(r).length?r:null};
  const s={v:2,
    accounts:arr(o.accounts).filter(a=>a&&a.id).map(a=>({id:str(a.id),name:str(a.name)||'Compte',type:TYPES[a.type]?a.type:'autre',initial:r2(n(a.initial)),...U(a)})),
    cats:arr(o.cats).filter(c=>c&&c.id).map(c=>({id:str(c.id),name:str(c.name)||'Catégorie',kind:['dep','rev','int'].includes(c.kind)?c.kind:'dep',budget:c.kind==='dep'||!c.kind?bud(c.budget):null,...(c.ico?{ico:str(c.ico).slice(0,8)}:{}),...U(c)})),
    rules:Array.isArray(o.rules)?o.rules.filter(r=>r&&r.kw&&r.cat).map(r=>({kw:str(r.kw),cat:str(r.cat),...U(r)})):clone(DEF_RULES),
    ops:arr(o.ops).filter(x=>x&&x.id&&okd(x.date)).map(x=>{const r={id:str(x.id),date:x.date,label:str(x.label),amount:r2(n(x.amount)),acc:str(x.acc),cat:str(x.cat)||'divers'};if(x.link)r.link=str(x.link);if(x.note)r.note=str(x.note);if(x.rec)r.rec=str(x.rec);if(ts(x.u))r.u=ts(x.u);return r}),
    recs:arr(o.recs).filter(r=>r&&r.id).map(r=>({id:str(r.id),label:str(r.label),amount:Math.abs(r2(n(r.amount))),type:['dep','rev','vir'].includes(r.type)?r.type:'dep',cat:str(r.cat)||'divers',acc:str(r.acc),to:str(r.to),day:Math.min(31,Math.max(1,Math.round(n(r.day))||1)),every:[1,3,6,12].includes(+r.every)?+r.every:1,start:okm(r.start)?r.start:ym(today()),end:okm(r.end)?r.end:'',credit:!!r.credit,done:okm(r.done)?r.done:'',active:r.active!==false,...(n(r.capital)>0?{capital:r2(n(r.capital))}:{}),...(over(r.over)?{over:over(r.over)}:{}),...U(r)})),
    prefs:{autolock:[1,5,15,30].includes(+P.autolock)?+P.autolock:5,lastExport:str(P.lastExport),...(Array.isArray(P.notDup)&&P.notDup.length?{notDup:P.notDup.filter(x=>typeof x==='string').slice(-500)}:{}),...(P.name?{name:str(P.name).slice(0,40)}:{}),...(mbud(P.mbud)?{mbud:mbud(P.mbud)}:{}),...U(P),...(sy?{sync:{owner:str(sy.owner),repo:str(sy.repo),token:str(sy.token),path:str(sy.path)||'mes-comptes.json'}}:{})},
    gone:Object.fromEntries(Object.entries(o.gone&&typeof o.gone==='object'?o.gone:{}).filter(([k,v])=>k.includes(':')&&ts(v)).map(([k,v])=>[k,ts(v)]))};
  if(!s.cats.length)s.cats=clone(DEF_CATS).map(c=>({...c,budget:null}));
  for(const id of ENSURE)if(!s.cats.some(c=>c.id===id))s.cats.push({...clone(DEF_CATS.find(c=>c.id===id)),budget:null});
  return s;
}

/* ================= état ================= */
let S=null,CM={},V=null,dataKey=null,USER='',lastAct=Date.now(),pendingSave=null,saving=Promise.resolve(),saveErr=false;
const F={q:'',acc:'',cat:'',m:'',n:100,dup:false};
let BM=ym(today()),imp=null,histData=[],geo=null;
const catMap=()=>Object.fromEntries(S.cats.map(c=>[c.id,c]));
const kindOf=id=>(CM[id]||{kind:'dep'}).kind;
const catName=id=>(CM[id]||{name:'Sans catégorie'}).name;
const accName=id=>(S.accounts.find(a=>a.id===id)||{name:'Compte supprimé'}).name;
const accType=id=>(S.accounts.find(a=>a.id===id)||{}).type;
function ruleCat(label){const L=' '+nl(label).replace(/[^A-Z0-9]+/g,' ')+' ';for(const r of S.rules){const k=nl(r.kw).replace(/[^A-Z0-9]+/g,' ').trim();if(k&&CM[r.cat]&&L.includes(' '+k+' '))return r.cat}return null}
const guessCat=(label,amt)=>ruleCat(label)||(amt>=0?'autres_rev':'divers');

/* ================= calculs ================= */
function balances(upTo){const b={};S.accounts.forEach(a=>b[a.id]=a.initial||0);S.ops.forEach(o=>{if(o.acc in b&&(!upTo||o.date<=upTo))b[o.acc]+=o.amount});return b}
const sumB=b=>Object.values(b).reduce((t,v)=>t+v,0);
/* Réalisé = opérations datées jusqu'à aujourd'hui. Prévu = opérations notées à l'avance (date future). */
function monthStats(m){const t=today();let rev=0,dep=0,pRev=0,pDep=0;const byCat={},pByCat={};S.ops.forEach(o=>{if(ym(o.date)!==m)return;const k=kindOf(o.cat);if(k==='int')return;const fut=o.date>t;if(o.amount>=0){if(fut)pRev+=o.amount;else rev+=o.amount}else{if(fut)pDep-=o.amount;else dep-=o.amount}if(k==='dep'){const B=fut?pByCat:byCat;B[o.cat]=(B[o.cat]||0)-o.amount}});return{rev,dep,byCat,pRev,pDep,pByCat}}
function isRecLike(o){if(o.rec)return true;return S.recs.some(r=>r.active&&r.type!=='vir'&&r.acc===o.acc&&r.cat===o.cat&&Math.abs(Math.abs(o.amount)-r.amount)<=Math.max(1,r.amount*0.02))}
/* dépenses courantes (hors récurrentes et virements) d'un mois, pour un compte ou tous ; part : 'real' (passées), 'plan' (prévues), 'all' */
function varSpentP(m,acc,part){const t=today();let s=0;S.ops.forEach(o=>{if(ym(o.date)!==m||o.amount>=0||kindOf(o.cat)==='int'||(acc!=null&&o.acc!==acc))return;if(part==='real'&&o.date>t)return;if(part==='plan'&&o.date<=t)return;if(isRecLike(o))return;s-=o.amount});return s}
const varSpent=(m,acc)=>varSpentP(m,acc,'all');
const mainAcc=()=>(S.accounts.find(a=>a.type==='courant')||S.accounts[0]||{}).id;
function varAvg(acc){
  const cur=ym(today()),first=S.ops.reduce((mn,o)=>o.date<mn?o.date:mn,'9999-99-99');
  const ms=[1,2,3].map(k=>addM(cur,-k)).filter(m=>first<=m+'-05');
  if(ms.length)return{v:ms.reduce((s,m)=>s+varSpent(m,acc),0)/ms.length,how:ms.length>1?'moyenne de vos '+ms.length+' derniers mois':'votre dernier mois'};
  if(acc!=null&&acc!==mainAcc())return{v:0,how:'d’après vos budgets'};
  const rm={};S.recs.forEach(r=>{if(r.active&&r.type==='dep')rm[r.cat]=(rm[r.cat]||0)+r.amount/r.every});
  return{v:S.cats.filter(c=>c.kind==='dep').reduce((s,c)=>s+Math.max(0,(+c.budget||0)-(rm[c.id]||0)),0),how:'d’après vos budgets'};
}
/* reste probable de dépenses courantes sur un mois : moyenne habituelle − déjà dépensé − déjà prévu (jamais négatif) */
function varLeftFor(m,acc){
  if(acc==null&&S.accounts.length){const r={avg:0,spent:0,planned:0,left:0,how:varAvg().how};S.accounts.forEach(a=>{const x=varLeftFor(m,a.id);r.avg+=x.avg;r.spent+=x.spent;r.planned+=x.planned;r.left+=x.left});return r}
  const avg=varAvg(acc),spent=m===ym(today())?varSpentP(m,acc,'real'):0,planned=varSpentP(m,acc,'plan');return{avg:avg.v,how:avg.how,spent,planned,left:Math.max(0,avg.v-spent-planned)}}
/* ---- crédits : tout se calcule à partir de l'échéancier (1re mensualité, fréquence, dernière mensualité) ---- */
const mDiff=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5,7)-+a.slice(5,7));
function inDur(nm){if(nm<=0)return 'ce mois-ci';const y=Math.floor(nm/12),m=nm%12;return 'dans '+(y?y+' an'+(y>1?'s':''):'')+(y&&m?' et ':'')+(m?m+' mois':'')}
function creditInfo(r){
  const t=today(),M=r.amount,paid=occs(r,r.start,t).length,all=r.end?occs(r,r.start,'9999-12-31'):null;
  const tot=all?all.length:null,rest=all?Math.max(0,tot-paid):null,nx=occs(r,r.start,lastDay(addM(ym(t),24*r.every))).find(([,d])=>d>t);
  let rate=null,crd=null,bad=false;
  if(all&&r.capital>0&&tot>0){const T=M*tot;
    if(T>r.capital+0.5){const pv=x=>M*(1-Math.pow(1+x,-tot))/x;let lo=1e-9,hi=0.25;for(let i=0;i<120;i++){const mid=(lo+hi)/2;if(pv(mid)>r.capital)lo=mid;else hi=mid}rate=(lo+hi)/2;crd=rest>0?M*(1-Math.pow(1+rate,-rest))/rate:0}
    else if(T>=r.capital-0.5){rate=0;crd=rest*M}else bad=true}
  const annual=rate==null?null:Math.pow(1+rate,12/r.every)-1;
  return{M,paid,tot,rest,paidAmt:paid*M,totAmt:tot==null?null:tot*M,restAmt:rest==null?null:rest*M,next:nx?nx[1]:'',last:all&&all.length?all[all.length-1][1]:'',ended:!!all&&rest===0,rate,annual,crd,bad,interest:r.capital>0&&tot!=null&&!bad?tot*M-r.capital:null};
}
const credits=()=>S.recs.filter(r=>r.type==='dep'&&r.credit);
function recMonthly(){const cur=ym(today());let inc=0,fix=0,cred=0,sav=0;S.recs.forEach(r=>{if(!r.active||(r.end&&r.end<cur))return;const v=r.amount/r.every;if(r.type==='rev')inc+=v;else if(r.type==='dep'){fix+=v;if(r.credit)cred+=v}else if(accType(r.to)==='livret'&&accType(r.acc)!=='livret')sav+=v});return{inc,fix,cred,sav}}
const recLabel=r=>r.label||(r.type==='vir'?'Virement vers '+accName(r.to):catName(r.cat));
/* tout ce qui va encore bouger sur un compte (ou tous) entre demain et une date : récurrentes + opérations prévues */
function futureEvents(acc,toDate){
  const t=today(),ev=[];
  upcoming(t,toDate).forEach(x=>{const v=recSign(x.r,acc,x.a);if(acc==null&&x.r.type==='vir'){ev.push({d:x.d,label:recLabel(x.r),sub:accName(x.r.acc)+' → '+accName(x.r.to),v:0,amt:x.a,vir:true,kind:'rec',cat:'virement'});return}if(Math.abs(v)>0.004)ev.push({d:x.d,label:recLabel(x.r),sub:x.r.type==='vir'?accName(x.r.acc)+' → '+accName(x.r.to):accName(x.r.acc),v,kind:'rec',cat:x.r.type==='vir'?'virement':x.r.cat})});
  S.ops.forEach(o=>{if(o.date<=t||o.date>toDate||(acc!=null&&o.acc!==acc))return;
    if(acc==null&&o.link){if(o.amount>0)return;const p=S.ops.find(q=>q.link===o.link&&q.id!==o.id);ev.push({d:o.date,label:o.label,sub:accName(o.acc)+' → '+(p?accName(p.acc):'?'),v:0,amt:-o.amount,vir:true,kind:'plan',id:o.id,cat:o.cat});return}
    ev.push({d:o.date,label:o.label,sub:accName(o.acc),v:o.amount,kind:'plan',id:o.id,cat:o.cat})});
  return ev.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
}
/* prévision jusqu'à la fin du mois en cours, avec le point le plus bas (dépenses courantes réparties jour par jour) */
function fcMonth(acc){
  const t=today(),cur=ym(t),eom=lastDay(cur),b=balances(t),start=acc==null?sumB(b):(b[acc]||0);
  const ev=futureEvents(acc,eom),vl=varLeftFor(cur,acc);let inn=0,out=0;ev.forEach(e=>{if(e.v>0)inn+=e.v;else out+=e.v});
  const days=+eom.slice(8)-(+t.slice(8))+1,daily=vl.left/days;let bal=start,min=start,minD=t;
  for(let i=0;i<days;i++){const d=addDays(t,i);ev.forEach(e=>{if(e.d===d)bal+=e.v});bal-=daily;if(bal<min-0.004){min=bal;minD=d}}
  return{acc,start,ev,inn,out,vl,end:start+inn+out-vl.left,min,minD,eom};
}
function monthPlan(m){
  const t=today(),P={inR:0,inP:0,outR:0,outP:0,by:{}},g=id=>P.by[id]||(P.by[id]={s:0,pl:0});
  S.ops.forEach(o=>{if(ym(o.date)!==m||kindOf(o.cat)==='int')return;const fut=o.date>t;if(o.amount>=0)P[fut?'inP':'inR']+=o.amount;else P[fut?'outP':'outR']-=o.amount;if(kindOf(o.cat)==='dep')g(o.cat)[fut?'pl':'s']-=o.amount});
  upcoming(t,lastDay(m)).forEach(x=>{if(ym(x.d)!==m||x.r.type==='vir')return;if(x.r.type==='rev')P.inP+=x.a;else{P.outP+=x.a;g(x.r.cat).pl+=x.a}});
  let exp=0,rem=0;S.cats.filter(c=>c.kind==='dep').forEach(c=>{const x=g(c.id),b=budOf(c,m),u=Math.max(0,x.s)+Math.max(0,x.pl);x.b=b;x.exp=b===null?u:Math.max(b,u);if(b!==null)rem+=Math.max(0,b-u);exp+=x.exp});
  ['inR','inP','outR','outP'].forEach(k=>{P[k]=r2(P[k])});P.exp=r2(exp);P.rem=r2(rem);return P}
/* argent prévu sur tous les comptes à la fin du mois m, si tous les budgets sont dépensés */
function projBud(m){const cur=ym(today());if(m<cur)return null;let b=sumB(balances(today()));for(let k=cur,g=0;k<=m&&g<240;k=addM(k,1),g++){const P=monthPlan(k);b+=P.inP-P.outP-P.rem}return r2(b)}
function plan(){
  const t=today(),cur=ym(t),eom=lastDay(cur),R=recMonthly(),Va=varAvg(),ms=monthStats(cur),up=upcoming(t,eom),vl=varLeftFor(cur,null);
  let upIn=0,upOut=0,savUp=0;up.forEach(x=>{if(x.r.type==='rev')upIn+=x.a;else if(x.r.type==='dep')upOut+=x.a;else if(accType(x.r.to)==='livret'&&accType(x.r.acc)!=='livret')savUp+=x.a});
  const endMonth=ms.rev+upIn+ms.pRev-ms.dep-upOut-ms.pDep-vl.left;
  const savDone=S.ops.filter(o=>ym(o.date)===cur&&o.cat==='virement'&&o.amount>0&&accType(o.acc)==='livret'&&!(o.link&&S.ops.some(p=>p.link===o.link&&p.id!==o.id&&accType(p.acc)==='livret'))).reduce((s,o)=>s+o.amount,0);
  return{R,V:Va,ms,upIn,upOut,plIn:ms.pRev,plOut:ms.pDep,vl,varLeft:vl.left,endMonth,saved:savDone+savUp,capacity:R.inc-R.fix-Va.v};
}
/* courbe : 6 mois de prévision pour un compte (ou tous) */
function projection(acc){
  const t=today(),cur=ym(t),end=lastDay(addM(cur,5)),up=upcoming(t,end),b=balances(t);let bal=acc==null?sumB(b):(b[acc]||0);const out=[];
  for(let k=0;k<6;k++){const m=addM(cur,k);
    up.forEach(x=>{if(ym(x.d)===m)bal+=recSign(x.r,acc,x.a)});
    S.ops.forEach(o=>{if(o.date>t&&ym(o.date)===m&&(acc==null||o.acc===acc))bal+=o.amount});
    bal-=varLeftFor(m,acc).left;out.push({m,v:bal,f:true})}
  return out;
}

/* ================= coffre chiffré ================= */
async function saveVault(){if(!V)return;V.saved=new Date().toISOString();await Store.set('vault',V)}
async function encData(){return aesEnc(dataKey,te.encode(JSON.stringify(S)),aadFor(V.user))}
function save(){if(!S||(!dataKey&&!LIBRE))return;setStore('Enregistrement…');clearTimeout(pendingSave);pendingSave=setTimeout(()=>{pendingSave=null;flush()},400)}
const STORE_OK=LIBRE?'Enregistré sur cet appareil':'Chiffré et enregistré sur cet appareil';
function flush(){saving=saving.then(async()=>{if(!S||(!dataKey&&!LIBRE))return;try{const ch=stamp();if(LIBRE)await Store.set('libre',{app:'mon-budget',v:2,saved:new Date().toISOString(),data:clone(S)});else{V.data=await encData();await saveVault()}saveErr=false;setStore(STORE_OK);if(ch&&!LIBRE)markDirty()}catch(e){saveErr=true;setStore('Échec de l’enregistrement',true)}});return saving}
function inSave(fn){const p=saving.then(fn);saving=p.catch(()=>{});return p}
function setStore(t,warn){document.querySelectorAll('.store').forEach(e=>{e.textContent=t;e.classList.toggle('warn',!!warn)})}
async function createVault(user,pw,secretU8,rcCode,data,per){
  const aad=aadFor(user),dek=rand(32);
  const v={app:'mes-comptes',v:1,user,kdf:'PBKDF2-SHA256',pw:await wrapDek(pw,PW_ITER,dek,aad),rc:await wrapDek(normRc(rcCode),RC_ITER,dek,aad)};
  const key=await importDek(dek);dek.fill(0);
  v.mfa=await aesEnc(key,secretU8,aad);
  v.data=await aesEnc(key,te.encode(JSON.stringify(data)),aad);
  v.per=per||PERIOD;v.saved=new Date().toISOString();
  return{v,key};
}
function validVault(v){return v&&v.app==='mes-comptes'&&v.v===1&&v.user&&v.pw&&v.pw.salt&&v.rc&&v.mfa&&v.data}

/* ================= synchronisation entre appareils (GitHub) =================
   Chaque appareil garde son coffre chiffré. Avec la synchro, une COPIE CHIFFRÉE du coffre est rangée dans un
   dépôt GitHub privé de l'utilisateur. Chaque enregistrement (opération, compte…) porte sa date de modification (u) ;
   les suppressions laissent une trace (gone). La fusion garde la version la plus récente de chaque enregistrement. */
const COLS=['accounts','cats','rules','ops','recs'],SYNC_FILE='mes-comptes.json',SYNC_LS=PFX+'sync';
const rid=(c,r)=>c==='rules'?'kw:'+String(r.kw).toUpperCase().trim():r.id;
let SNAP=null,PAIR=null,PAIRCFG=null,OTHER=null,PAIRLINK='';
const syncSt={busy:false,again:false,timer:null,gen:0,kind:'',text:''};
function snapOf(st){const m=new Map();COLS.forEach(c=>st[c].forEach(r=>{const {u,...x}=r;m.set(c+':'+rid(c,r),JSON.stringify(x))}));const {u,sync,lastExport,...pr}=st.prefs||{};m.set('prefs',JSON.stringify(pr));return m}
function stamp(){
  if(!S)return false;const now=Date.now(),cur=snapOf(S);let ch=false;if(!S.gone)S.gone={};
  if(SNAP){const idx={};COLS.forEach(c=>{idx[c]=new Map(S[c].map(r=>[c+':'+rid(c,r),r]))});
    cur.forEach((j,k)=>{if(SNAP.get(k)===j)return;ch=true;if(k==='prefs'){S.prefs.u=now;return}const r=idx[k.slice(0,k.indexOf(':'))].get(k);if(r)r.u=now;delete S.gone[k]});
    SNAP.forEach((j,k)=>{if(k!=='prefs'&&!cur.has(k)){S.gone[k]=now;ch=true}})}
  SNAP=cur;return ch;
}
function mergeData(L,R){
  const gone={...(R.gone||{})};Object.entries(L.gone||{}).forEach(([k,t])=>{if(!(gone[k]>=t))gone[k]=t});
  const lim=Date.now()-400*864e5;Object.keys(gone).forEach(k=>{if(gone[k]<lim)delete gone[k]});
  const out={v:1,gone};
  COLS.forEach(c=>{const m=new Map();L[c].forEach(r=>m.set(c+':'+rid(c,r),r));R[c].forEach(r=>{const k=c+':'+rid(c,r),ex=m.get(k);if(!ex||(r.u||0)>(ex.u||0)||((r.u||0)===(ex.u||0)&&JSON.stringify(r)>JSON.stringify(ex)))m.set(k,r)});
    out[c]=[...m].filter(([k,r])=>{const g=gone[k];return !g||(!(c==='ops'&&r.rec)&&(r.u||0)>g)}).map(([,r])=>clone(r))});
  out.recs.forEach(r=>[L,R].forEach(st=>{const x=st.recs.find(y=>y.id===r.id);if(x&&x.done>r.done)r.done=x.done}));
  const pj=x=>{const {sync,lastExport,...r}=x||{};return JSON.stringify(r)},pu=x=>(x&&x.u)||0;
  out.prefs={...((pu(R.prefs)>pu(L.prefs)||(pu(R.prefs)===pu(L.prefs)&&pj(R.prefs)>pj(L.prefs)))?R.prefs:L.prefs)};const sy=L.prefs.sync||R.prefs.sync;if(sy)out.prefs.sync=sy;else delete out.prefs.sync;out.prefs.lastExport=L.prefs.lastExport||'';
  return out;
}
function canon(st){const o={};COLS.forEach(c=>{o[c]=st[c].map(r=>JSON.stringify(r)).sort()});o.gone=Object.keys(st.gone||{}).sort().map(k=>k+'='+st.gone[k]);const {sync,lastExport,...pr}=st.prefs||{};o.prefs=JSON.stringify(pr);return JSON.stringify(o)}
function syncLocal(){try{return JSON.parse(localStorage.getItem(SYNC_LS)||'{}')||{}}catch(e){return{}}}
function syncLocalSet(o){try{localStorage.setItem(SYNC_LS,JSON.stringify({...syncLocal(),...o}))}catch(e){}}
const syncCfg=()=>S&&S.prefs&&S.prefs.sync&&S.prefs.sync.token?S.prefs.sync:null;
const hm=d=>pad(d.getHours())+'h'+pad(d.getMinutes());
const devName=()=>window.matchMedia&&matchMedia('(pointer:coarse)').matches?'téléphone':'ordinateur';
const ghOwnerGuess=()=>/\.github\.io$/.test(location.hostname)?location.hostname.replace(/\.github\.io$/,''):'';
function syncErr(code,st){const e=new Error(code);e.code=code;e.st=st;return e}
function syncMsg(e){const c=e&&e.code||'net';return({net:'Pas de connexion à GitHub pour l’instant : la synchro reprendra toute seule.',auth:'Clé GitHub refusée ou expirée. Réglages → Synchronisation → « Changer la clé ».',perm:'La clé n’a pas le droit d’écrire dans ce dépôt : sur GitHub, donnez-lui l’accès « Contents : Read and write ».',norepo:'Dépôt introuvable : vérifiez votre nom GitHub, le nom du dépôt, et que la clé a bien accès à ce dépôt.',rate:'GitHub limite les demandes : nouvel essai dans quelques minutes.',format:'Le fichier sur GitHub n’est pas un coffre « Mes comptes ».',other:'Le coffre sur GitHub ne correspond pas à celui de cet appareil.'})[c]||('Erreur GitHub'+(e.st?' (code '+e.st+')':'')+' : nouvel essai plus tard.')}
async function gh(cfg,method,path,body){
  const sig=typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(25000):undefined;
  const r=await fetch('https://api.github.com/repos/'+encodeURIComponent(cfg.owner)+'/'+encodeURIComponent(cfg.repo)+path,{method,cache:'no-store',headers:Object.assign({'Authorization':'Bearer '+cfg.token,'Accept':'application/vnd.github+json'},body?{'Content-Type':'application/json'}:{}),body:body?JSON.stringify(body):undefined,signal:sig});
  let j=null;try{j=await r.json()}catch(e){}return{status:r.status,j};
}
async function readRemote(cfg){
  const r=await gh(cfg,'GET','/contents/'+encodeURIComponent(cfg.path));
  if(r.status===404){const q=await gh(cfg,'GET','');if(q.status===200)return{missing:true};if(q.status===401)throw syncErr('auth');throw syncErr('norepo')}
  if(r.status===401)throw syncErr('auth');
  if(r.status===403||r.status===429)throw syncErr(r.status===429||/rate limit/i.test(r.j&&r.j.message||'')?'rate':'perm',r.status);
  if(r.status!==200||!r.j||!r.j.sha)throw syncErr('http',r.status);
  let b64=r.j.encoding==='base64'?r.j.content||'':'';
  if(!b64){const bl=await gh(cfg,'GET','/git/blobs/'+r.j.sha);if(bl.status!==200||!bl.j)throw syncErr('http',bl.status);b64=bl.j.content||''}
  try{return{v:JSON.parse(td.decode(b64u8(b64.replace(/\s/g,'')))),sha:r.j.sha}}catch(e){throw syncErr('format')}
}
async function writeRemote(cfg,v,sha){
  const body={message:'Mes comptes : synchro depuis '+devName(),content:u8b64(te.encode(JSON.stringify(v)))};if(sha)body.sha=sha;
  const r=await gh(cfg,'PUT','/contents/'+encodeURIComponent(cfg.path),body);
  if((r.status===200||r.status===201)&&r.j&&r.j.content)return r.j.content.sha;
  if(r.status===409||r.status===422)return null;
  if(r.status===401)throw syncErr('auth');if(r.status===403||r.status===404)throw syncErr('perm',r.status);
  throw syncErr('http',r.status);
}
function setSync(kind,text){syncSt.kind=kind;syncSt.text=text;document.querySelectorAll('.syncst').forEach(e=>{e.textContent=text;e.classList.toggle('warn',kind==='warn'||kind==='other')});if(S&&view()==='reglages'&&kind==='other')rSync()}
function markDirty(){syncSt.gen++;syncLocalSet({dirty:true});syncSoon(4000)}
function syncSoon(ms){if(!syncCfg())return;clearTimeout(syncSt.timer);syncSt.timer=setTimeout(()=>syncNow(),ms||4000)}
function syncDone(sha,g0){syncLocalSet(Object.assign({sha,at:Date.now()},syncSt.gen===g0?{dirty:false}:{}))}
async function syncNow(){
  const cfg=syncCfg();if(!cfg||!S||!dataKey)return;
  if(syncSt.busy){syncSt.again=true;return}
  syncSt.busy=true;clearTimeout(syncSt.timer);const was=syncSt.kind;let news=false,secNews=false;
  try{
    if(navigator.onLine===false)throw syncErr('net');
    setSync('busy','Synchronisation…');
    for(let i=0;i<4;i++){
      if(pendingSave){clearTimeout(pendingSave);pendingSave=null}
      await flush();if(!S)return;
      const loc=syncLocal(),rem=await readRemote(cfg);if(!S)return;
      if(rem.missing){const g0=syncSt.gen,sha=await writeRemote(cfg,V,null);if(!sha)continue;syncDone(sha,g0);break}
      const rv=rem.v;if(!validVault(rv))throw syncErr('format');
      if(rem.sha===loc.sha){if(!loc.dirty){syncLocalSet({at:Date.now()});break}const g0=syncSt.gen,sha=await writeRemote(cfg,V,rem.sha);if(!sha)continue;syncDone(sha,g0);break}
      if(rv.user!==V.user)throw syncErr('other');
      let R;try{R=norm(JSON.parse(td.decode(await aesDec(dataKey,rv.data,aadFor(V.user)))))}catch(e){throw syncErr('other')}
      let push=false,g0=0;
      await inSave(async()=>{if(!S)return;stamp();const before=canon(S),M=norm(mergeData(S,R)),after=canon(M);
        if((rv.sec||0)>(V.sec||0)){['pw','rc','mfa','per','sec'].forEach(k=>{if(rv[k]!==undefined)V[k]=rv[k]});secNews=true}
        if(after!==before)news=true;
        S=M;CM=catMap();SNAP=snapOf(S);V.data=await encData();await saveVault();
        push=after!==canon(R)||(V.sec||0)>(rv.sec||0);g0=syncSt.gen});
      if(!S)return;
      if(!push){syncDone(rem.sha,g0);break}
      const sha=await writeRemote(cfg,V,rem.sha);if(!sha)continue;syncDone(sha,g0);break;
    }
    setSync('ok','Synchronisé à '+hm(new Date()));
    if(news){refocus(render);toast('Mis à jour avec vos autres appareils ✓')}
    if(secNews)setTimeout(()=>toast('Mot de passe ou code changé sur un autre appareil : il servira au prochain déverrouillage.'),news?3500:0);
  }catch(e){const k=e&&e.code==='other'?'other':(!e||!e.code||e.code==='net')?'off':'warn',m=syncMsg(e&&e.code?e:syncErr('net'));setSync(k,m);if(k!=='off'&&was!==k&&S)toast(m)}
  finally{syncSt.busy=false;if(syncSt.again){syncSt.again=false;syncSoon(1500)}}
}
/* lien « ajouter un appareil » : nom du dépôt + clé GitHub chiffrée avec le coffre ; il faut le mot de passe pour s'en servir */
const b64url=x=>x.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64url=x=>{x=String(x).replace(/-/g,'+').replace(/_/g,'/');while(x.length%4)x+='=';return x};
async function pairLink(){const c=syncCfg(),t=await aesEnc(dataKey,te.encode(c.token),aadFor(V.user)),w=V.pw;
  const f=['1',c.owner,c.repo,V.user,b64url(w.salt),String(w.iter),b64url(w.iv),b64url(w.ct),b64url(t.iv),b64url(t.ct)].map(x=>encodeURIComponent(x).replace(/\./g,'%2E'));
  return location.origin+location.pathname.replace(/[^/]*$/,'')+'#lien='+f.join('.');}
function readPair(){const h=location.hash;if(!h.startsWith('#lien='))return null;
  try{const f=h.slice(6).split('.').map(x=>decodeURIComponent(x));if(f[0]!=='1'||f.length!==10)return null;const [,owner,repo,user,salt,iter,iv,ct,tiv,tct]=f;
    return{owner,repo,user:normUser(user),w:{salt:unb64url(salt),iter:+iter||PW_ITER,iv:unb64url(iv),ct:unb64url(ct)},t:{iv:unb64url(tiv),ct:unb64url(tct)}}}catch(e){return null}}
/* cet appareil passe sur le coffre de GitHub ; ses propres données y sont ajoutées (rien n'est perdu) */
async function adoptRemote(cfg,rem,raw){
  const rv=rem.v,aad=aadFor(rv.user),key=await importDek(raw);raw.fill(0);
  const R=norm(JSON.parse(td.decode(await aesDec(key,rv.data,aad))));
  if(S)stamp();const M=norm(mergeData(R,S?clone(S):R));M.prefs.sync=cfg;
  const nv={...rv,data:await aesEnc(key,te.encode(JSON.stringify(M)),aad),saved:new Date().toISOString()};
  const sha=await writeRemote(cfg,nv,rem.sha);if(!sha)return 'Le coffre sur GitHub vient de changer : réessayez.';
  await Store.set('vault',nv);syncLocalSet({sha,dirty:false,at:Date.now()});V=nv;lsSet('mc-lastuser',nv.user);
  clearDom();gLogin('Cet appareil utilise maintenant le coffre synchronisé. Connectez-vous avec l’identifiant, le mot de passe et le code de votre autre appareil.');
}
function afterEnterSync(){
  if(PAIRCFG){const c=PAIRCFG;PAIRCFG=null;if(!S.prefs.sync||S.prefs.sync.token!==c.token){S.prefs.sync=c;save()}setTimeout(()=>toast('Synchronisation activée sur cet appareil ✓'),300)}
  else if(PAIR){const P=PAIR;PAIR=null;pairExisting(P)}
  if(syncCfg())syncSoon(500);
}
async function pairExisting(P){
  let token=null;if(P.user===V.user){try{token=td.decode(await aesDec(dataKey,P.t,aadFor(V.user)))}catch(e){}}
  if(token){S.prefs.sync={owner:P.owner,repo:P.repo,path:SYNC_FILE,token};save();syncLocalSet({sha:'',dirty:true});toast('Synchronisation activée sur cet appareil ✓');if(view()==='reglages')rReg();syncSoon(300);return}
  openModal('Cet appareil a son propre coffre','<p class="m0">Le lien vient du coffre de votre autre appareil, qui est différent de celui d’ici. Cet appareil peut <b>passer sur le coffre de votre autre appareil</b> : ses comptes et opérations y seront <b>ajoutés</b>, rien n’est perdu.</p><div class="frow"><label for="f-opw">Mot de passe de votre autre appareil</label><input id="f-opw" type="password" autocomplete="current-password"></div><p class="hint m0">Dépôt GitHub du lien : <b>'+esc(P.owner+'/'+P.repo)+'</b>. Ne continuez que si ce QR code vient de <b>votre propre</b> appareil. Ensuite, vous vous connecterez avec l’identifiant, le mot de passe et le code de l’autre appareil.</p>',
    ()=>{asyncOk(async()=>{let raw,cfg;try{raw=await unwrapDek(val('f-opw'),P.w,aadFor(P.user));const k=await importDek(raw);cfg={owner:P.owner,repo:P.repo,path:SYNC_FILE,token:td.decode(await aesDec(k,P.t,aadFor(P.user)))}}catch(e){return 'Mot de passe incorrect.'}
      let rem;try{rem=await readRemote(cfg)}catch(e){raw.fill(0);return syncMsg(e)}if(rem.missing||!validVault(rem.v)){raw.fill(0);return 'Aucun coffre sur GitHub pour l’instant : sur l’autre appareil, touchez « Synchroniser maintenant ».'}
      return adoptRemote(cfg,rem,raw)});return 'busy'},'Passer sur ce coffre');
}
function gPair(){
  const P=PAIR;
  showGate(head('Connecter cet appareil 🔄','Ce lien vient de votre autre appareil. Tapez votre mot de passe : vos comptes vont être récupérés, puis resteront synchronisés tout seuls.')+
    '<form id="g-form" class="frow" style="gap:12px" novalidate><div class="callout info">Dépôt GitHub : <b>'+esc(P.owner+'/'+P.repo)+'</b>. Ne continuez que si ce QR code vient de <b>votre propre</b> appareil.</div><div class="frow"><label for="g-user">Identifiant</label><input id="g-user" value="'+esc(P.user)+'" readonly></div><div class="frow"><label for="g-pw">Mot de passe</label><input id="g-pw" type="password" autocomplete="current-password"></div><p class="err" id="g-err"></p><button class="btn wide" type="submit" id="g-go">Récupérer mes comptes</button></form><div class="gfoot"><button class="lnk" type="button" data-g="welcome">Annuler</button></div>');
  setTimeout(()=>{const x=$('#g-pw');if(x)x.focus()},40);
  G.querySelector('#g-form').onsubmit=async e=>{e.preventDefault();if(guard.wait())return gErr('Trop d’essais : patientez '+guard.wait()+' s.');
    const pw=val('g-pw'),b=$('#g-go'),fail=t=>{b.disabled=false;b.textContent='Récupérer mes comptes';return gErr(t)};if(!pw)return gErr('Tapez votre mot de passe.');
    b.disabled=true;b.textContent='Vérification…';
    let key,cfg;try{const raw=await unwrapDek(pw,P.w,aadFor(P.user));key=await importDek(raw);raw.fill(0);cfg={owner:P.owner,repo:P.repo,path:SYNC_FILE,token:td.decode(await aesDec(key,P.t,aadFor(P.user)))}}catch(x){guard.fail();return fail('Mot de passe incorrect.')}
    guard.ok();b.textContent='Récupération sur GitHub…';
    let rem;try{rem=await readRemote(cfg)}catch(x){return fail(syncMsg(x))}
    if(rem.missing||!validVault(rem.v))return fail('Aucun coffre sur GitHub pour l’instant. Sur l’autre appareil, touchez « Synchroniser maintenant », puis réessayez.');
    let sec;try{sec=await aesDec(key,rem.v.mfa,aadFor(rem.v.user))}catch(x){return fail('Le coffre sur GitHub a changé depuis ce QR code : affichez-en un nouveau sur l’autre appareil.')}
    V=rem.v;await Store.set('vault',V);lsSet('mc-lastuser',V.user);syncLocalSet({sha:rem.sha,dirty:false,at:Date.now()});PAIRCFG=cfg;PAIR=null;LG={key,sec};gMfa()};
}

/* ================= écrans d'accès ================= */
const G=$('#gcard');let SU=null,LG=null,gateTimer=null;
function showGate(html,wide){clearInterval(gateTimer);$('#app').hidden=true;$('#gate').hidden=false;G.className='gcard'+(wide?' w':'');G.innerHTML=html;const f=G.querySelector('input:not([type=checkbox]):not([type=file])');if(f)setTimeout(()=>{const a=document.activeElement;if(!a||a===document.body||!G.contains(a))f.focus()},30)}
const dots=(n,of)=>'<div class="steps-dots" aria-label="Étape '+n+' sur '+of+'">'+Array.from({length:of},(_,i)=>'<i class="'+(i<n?'on':'')+'"></i>').join('')+'</div>';
const head=(t,sub)=>'<div class="glogo">'+LOGO+APPN+'</div><h1 class="gtitle">'+t+'</h1>'+(sub?'<p class="hint" style="margin:0">'+sub+'</p>':'');
function gWelcome(){
  showGate(head('Bienvenue 👋','Votre appli de comptes, privée : tout reste chiffré sur cet appareil. Rien n’est envoyé sur internet.')+
    '<button class="btn wide" type="button" data-g="setup">Première fois : créer mon accès</button>'+
    '<label class="btn ghost wide" for="g-vault">J’ai déjà l’appli sur un autre appareil</label><input type="file" id="g-vault" accept=".json,application/json" class="vh">'+
    '<p class="hint" style="margin:0">Deuxième bouton : choisissez le <b>fichier chiffré</b> téléchargé depuis l’autre appareil (Réglages → Télécharger le fichier chiffré), puis connectez-vous avec le même identifiant, le même mot de passe et le même code.</p><p class="err" id="g-err"></p>'+installBtn());
}
function gSetup1(recover){
  showGate((recover?'':dots(1,4))+head(recover?'Nouveau mot de passe':'Créer votre accès',recover?'Votre code de secours est bon. Choisissez un nouveau mot de passe.':'Choisissez un identifiant et un mot de passe. Il n’existe aucun moyen de récupérer le mot de passe sans le code de secours que vous recevrez à l’étape 3.')+
    '<form id="g-form" class="frow" style="gap:12px" novalidate>'+(recover?'':'<div class="frow"><label for="g-user">Identifiant</label><input id="g-user" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="40" placeholder="ex. dieu"></div>')+
    '<div class="frow"><label for="g-pw">Mot de passe</label><input id="g-pw" type="password" autocomplete="new-password" maxlength="200"><div class="meter2"><i id="g-meter"></i></div><span class="hint" id="g-pwtxt" style="margin:0">Au moins 10 caractères. Astuce : une phrase facile à retenir, ex. « MonChat-mange-3-croquettes ! »</span></div>'+
    '<div class="frow"><label for="g-pw2">Confirmer le mot de passe</label><input id="g-pw2" type="password" autocomplete="new-password" maxlength="200"></div>'+
    '<label class="chk"><input type="checkbox" id="g-show"> Afficher les mots de passe</label><p class="err" id="g-err"></p>'+
    '<div class="gfoot"><button class="btn ghost" type="button" data-g="'+(recover?'login':'welcome')+'">Retour</button><button class="btn" type="submit">Continuer</button></div></form>');
  G.querySelector('#g-form').onsubmit=e=>{e.preventDefault();
    const user=recover?SU.user:normUser(val('g-user')),pw=val('g-pw'),pw2=val('g-pw2');
    if(!recover&&!/^[a-z0-9._@-]{3,40}$/.test(user))return gErr('Identifiant : 3 à 40 caractères (lettres sans accent, chiffres, . _ - @).');
    if(pw.length<10)return gErr('Le mot de passe doit faire au moins 10 caractères.');
    if(pwScore(pw,user)<2)return gErr('Mot de passe trop facile à deviner : ajoutez des mots, des chiffres ou des symboles.');
    if(pw!==pw2)return gErr('Les deux mots de passe ne sont pas identiques.');
    SU=Object.assign(SU||{},{user,pw});
    if(recover)return gSetup2(true);
    gSetup2(false);
  };
}
function gErr(t){const e=$('#g-err');if(e)e.textContent=t;return false}
function gSetup2(recover){
  if(!SU.secret)SU.secret=rand(20);if(!SU.per)SU.per=PERIOD;const b32=b32enc(SU.secret),per=SU.per,an=appName(per),uri=otpUri(b32,SU.user,per);
  showGate((recover?'':dots(2,4))+head(per>=120?'Second code (toutes les heures)':'Second code (toutes les 30 secondes)','À chaque ouverture, en plus du mot de passe, l’appli demandera un code à 6 chiffres affiché par une appli d’authentification sur votre téléphone. Choisissez laquelle :')+
    perSeg('g-per',per)+
    '<div class="callout"><b>Sur votre téléphone Android :</b><ol class="gsteps" style="margin-top:6px">'+authSteps(per)+'</ol></div>'+
    '<div class="qr">'+qrSvg(uri)+'</div>'+
    (per>=120?'<a class="btn ghost wide" href="'+esc(uri)+'">Vous êtes sur le téléphone ? Ajouter directement dans Aegis</a>':'')+
    '<details><summary class="lnk" style="display:inline">Le scan ne marche pas ? Saisie manuelle</summary><p class="hint">Dans '+an+', choisissez la saisie manuelle de la clé, puis recopiez :</p><div class="secret">'+esc(b32.match(/.{1,4}/g).join(' '))+'</div><dl class="params" style="margin-top:8px"><dt>Nom</dt><dd>Mes comptes ('+esc(SU.user)+')</dd><dt>Type</dt><dd>TOTP (basé sur l’heure)</dd><dt>Algorithme</dt><dd>SHA1</dd><dt>Chiffres</dt><dd>6</dd><dt>Période</dt><dd>'+per+' secondes</dd></dl></details>'+
    '<form id="g-form" class="frow" style="gap:12px" novalidate><div class="frow"><label for="g-code">Code affiché par '+an+'</label><input id="g-code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000000"></div><p class="hint" style="margin:0" id="g-left"></p><p class="err" id="g-err"></p>'+
    '<div class="gfoot"><button class="btn ghost" type="button" data-g="'+(recover?'login':'setup')+'">Retour</button><button class="btn" type="submit">Vérifier</button></div></form>',true);
  const tick=()=>{const e=$('#g-left');if(e)e.textContent=per>=120?leftTxt(per)+' Si votre appli affiche un code qui change toutes les 30 secondes, elle ne gère pas les codes d’une heure : utilisez Aegis, ou choisissez l’option 30 s.':leftTxt(per)};tick();gateTimer=setInterval(tick,30000);
  G.querySelector('#g-form').onsubmit=async e=>{e.preventDefault();
    if(!(await totpOk(SU.secret,val('g-code'),per)))return gErr('Code incorrect. Vérifiez que vous tapez le code de « Mes comptes » dans '+an+', et que l’heure du téléphone et de cet appareil est juste.');
    if(recover)return finishRecover();
    SU.rc=b32enc(rand(20));gSetup3();
  };
}
function gSetup3(){
  showGate(dots(3,4)+head('Votre code de secours','Si vous oubliez votre mot de passe ou perdez votre téléphone, ce code est le <b>seul</b> moyen de rouvrir l’appli.')+
    '<div class="secret big">'+esc(fmtRc(SU.rc))+'</div>'+
    '<div class="callout warn">Recopiez-le <b>sur papier</b> et rangez-le en lieu sûr (pas dans le téléphone). Sans lui, un mot de passe oublié = données perdues.</div>'+
    '<button class="btn sm ghost" type="button" data-g="copy-rc">Copier le code</button>'+
    '<label class="chk"><input type="checkbox" id="g-ok"> J’ai recopié mon code de secours et je l’ai rangé.</label><p class="err" id="g-err"></p>'+
    '<div class="gfoot"><span></span><button class="btn" type="button" data-g="setup4">Continuer</button></div>',true);
}
function gSetup4(){
  showGate(dots(4,4)+head('Vos données','Dernière étape. Par quoi voulez-vous commencer ?')+
    '<button class="btn wide" type="button" data-g="start-blank">Partir de zéro</button>'+
    '<label class="btn ghost wide" for="g-old">Reprendre la sauvegarde de l’ancienne appli</label><input type="file" id="g-old" accept=".json,application/json" class="vh">'+
    '<p class="hint" style="margin:0">Pour le 2<sup>e</sup> bouton : dans l’ancienne appli (sur Claude), allez dans Réglages → « Télécharger une sauvegarde », puis choisissez ce fichier ici. Seuls les comptes, opérations, récurrentes et catégories sont repris (la bourse a maintenant sa propre appli).</p><p class="err" id="g-err"></p>');
}
async function finishSetup(data){
  showGate(head('Création du coffre…')+'<p class="busy">Chiffrement de vos données (quelques secondes)…</p>');
  try{const {v,key}=await createVault(SU.user,SU.pw,SU.secret,SU.rc,data,SU.per);await Store.set('vault',v);V=v;dataKey=key;USER=v.user;S=norm(data);lsSet('mc-lastuser',SU.user);SU=null;
    try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
    enterApp(true);toast('Votre coffre est créé. Commencez par vos comptes dans Réglages.');location.hash='#reglages';
  }catch(e){gSetup4();gErr('Erreur pendant la création : '+(e&&e.message||e))}
}
function gLogin(msg,typed){
  LG=null;const w=guard.wait();
  showGate(head('Bonjour 👋','Ouvrez votre coffre pour voir vos comptes.')+(PAIR?'<div class="callout info">🔄 Lien de synchronisation reçu : connectez-vous pour l’activer sur cet appareil.</div>':'')+
    '<form id="g-form" class="frow" style="gap:12px" novalidate><div class="frow"><label for="g-user">Identifiant</label><input id="g-user" autocomplete="username" autocapitalize="none" spellcheck="false" value="'+esc(typed||lsGet('mc-lastuser')||'')+'"></div>'+
    '<div class="frow"><label for="g-pw">Mot de passe</label><input id="g-pw" type="password" autocomplete="current-password"></div><p class="err" id="g-err">'+esc(msg||'')+'</p>'+
    '<button class="btn wide" type="submit" id="g-go"'+(w?' disabled':'')+'>'+(w?'Patientez '+w+' s':'Continuer')+'</button></form>'+
    '<div class="gfoot"><button class="lnk" type="button" data-g="recover">Mot de passe oublié ou téléphone perdu ?</button>'+installBtn(true)+'</div>');
  if(typed||lsGet('mc-lastuser'))setTimeout(()=>{const p=$('#g-pw');if(p)p.focus()},40);
  if(w){gateTimer=setInterval(()=>{const s=guard.wait(),b=$('#g-go');if(!b)return;if(s){b.textContent='Patientez '+s+' s';b.disabled=true}else{b.textContent='Continuer';b.disabled=false;clearInterval(gateTimer)}},1000)}
  G.querySelector('#g-form').onsubmit=async e=>{e.preventDefault();if(guard.wait())return;
    const user=normUser(val('g-user')),pw=val('g-pw');if(!user||!pw)return gErr('Indiquez votre identifiant et votre mot de passe.');
    $('#g-go').disabled=true;$('#g-go').textContent='Vérification…';
    let key=null;
    try{const raw=await unwrapDek(pw,V.pw,aadFor(V.user));if(user!==V.user){raw.fill(0);throw 0}key=await importDek(raw);raw.fill(0)}catch(x){key=null}
    if(!key){guard.fail();return gLogin('Identifiant ou mot de passe incorrect.'+(guard.get().f>=3?' Après 5 erreurs, l’appli impose une attente.':''),val('g-user'))}
    try{const sec=await aesDec(key,V.mfa,aadFor(V.user));LG={key,sec};lsSet('mc-lastuser',user);gMfa()}catch(x){gLogin('Coffre endommagé. Importez un fichier chiffré de sauvegarde.')}
  };
}
function gMfa(){
  let tries=0;
  showGate(head('Code de sécurité','Ouvrez '+appName(V.per)+' sur votre téléphone et tapez le code de « Mes comptes ».')+
    '<form id="g-form" class="frow" style="gap:12px" novalidate><input id="g-code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="7" placeholder="000000" aria-label="Code à 6 chiffres"><p class="hint" style="margin:0" id="g-left"></p><p class="err" id="g-err"></p>'+
    '<button class="btn wide" type="submit" id="g-go">Ouvrir</button></form><div class="gfoot"><button class="lnk" type="button" data-g="login">Retour</button><button class="lnk" type="button" data-g="recover">Téléphone perdu ?</button></div>');
  const t=()=>{const e=$('#g-left');if(e)e.textContent=leftTxt(V.per)};t();gateTimer=setInterval(t,30000);
  const inp=$('#g-code');inp.addEventListener('input',()=>{if(inp.value.replace(/\D/g,'').length===6)G.querySelector('#g-form').requestSubmit()});
  G.querySelector('#g-form').onsubmit=async e=>{e.preventDefault();if(!LG)return gLogin();
    if(!(await totpOk(LG.sec,inp.value,V.per))){tries++;guard.fail();inp.value='';if(tries>=3||guard.wait())return gLogin('Trop de codes incorrects. Recommencez.');return gErr('Code incorrect. Vérifiez l’heure de votre téléphone.')}
    $('#g-go').disabled=true;$('#g-go').textContent='Ouverture…';
    try{const raw=await aesDec(LG.key,V.data,aadFor(V.user));S=norm(JSON.parse(td.decode(raw)));dataKey=LG.key;USER=V.user;LG.sec.fill(0);LG=null;guard.ok();enterApp()}catch(x){gLogin('Impossible de lire les données. Importez un fichier chiffré de sauvegarde.')}
  };
}
function gRecover(){
  showGate(head('Code de secours','Tapez le code de secours noté lors de la création (8 groupes de 4 caractères). Vous choisirez ensuite un nouveau mot de passe et une nouvelle appli de code.')+
    '<form id="g-form" class="frow" style="gap:12px" novalidate><div class="frow"><label for="g-rc">Code de secours</label><input id="g-rc" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD-EFGH-…" style="font-family:ui-monospace,Menlo,Consolas,monospace"></div><p class="err" id="g-err"></p>'+
    '<div class="gfoot"><button class="btn ghost" type="button" data-g="login">Retour</button><button class="btn" type="submit" id="g-go">Vérifier</button></div></form>');
  G.querySelector('#g-form').onsubmit=async e=>{e.preventDefault();if(guard.wait())return gErr('Trop d’essais : patientez '+guard.wait()+' s.');
    const code=normRc(val('g-rc'));if(code.length<20)return gErr('Ce code est trop court.');
    $('#g-go').disabled=true;$('#g-go').textContent='Vérification…';
    try{const raw=await unwrapDek(code,V.rc,aadFor(V.user));SU={user:V.user,dekRaw:raw,recover:true,per:V.per||PERIOD};guard.ok();gSetup1(true)}catch(x){guard.fail();$('#g-go').disabled=false;$('#g-go').textContent='Vérifier';gErr('Code de secours incorrect.')}
  };
}
async function finishRecover(){
  showGate(head('Mise à jour du coffre…')+'<p class="busy">Chiffrement…</p>');
  const aad=aadFor(V.user),raw=SU.dekRaw,key=await importDek(raw);
  V.pw=await wrapDek(SU.pw,PW_ITER,raw,aad);
  SU.rc=b32enc(rand(20));V.rc=await wrapDek(SU.rc,RC_ITER,raw,aad);raw.fill(0);
  V.mfa=await aesEnc(key,SU.secret,aad);V.per=SU.per||PERIOD;V.sec=Date.now();
  const d=await aesDec(key,V.data,aad);S=norm(JSON.parse(td.decode(d)));dataKey=key;USER=V.user;await saveVault();syncLocalSet({dirty:true});
  const rc=SU.rc;SU=null;
  showGate(head('C’est réparé','Nouveau mot de passe et nouveau code enregistrés. Voici votre <b>nouveau</b> code de secours (l’ancien ne marche plus) :')+'<div class="secret big">'+esc(fmtRc(rc))+'</div><div class="callout warn">Recopiez-le sur papier avant de continuer.</div><button class="btn wide" type="button" data-g="enter">Ouvrir mes comptes</button>',true);
}
async function importVaultFile(file,errSel){
  try{const v=JSON.parse(await file.text());if(!validVault(v))throw 0;return v}catch(e){const el=$(errSel);if(el)el.textContent='Ce fichier n’est pas un fichier chiffré de « Mes comptes ».';return null}
}
let deferredInstall=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;document.querySelectorAll('[data-g="install"]').forEach(b=>b.hidden=false);const i=$('#inst');if(i)i.hidden=false});
const installBtn=(sm)=>'<button class="'+(sm?'lnk':'btn ghost wide')+'" type="button" data-g="install"'+(deferredInstall?'':' hidden')+'>Installer l’appli sur cet appareil</button>';
async function doInstall(){if(!deferredInstall)return;deferredInstall.prompt();try{await deferredInstall.userChoice}catch(e){}deferredInstall=null;document.querySelectorAll('[data-g="install"]').forEach(b=>b.hidden=true);const i=$('#inst');if(i)i.hidden=true}

G.addEventListener('click',async e=>{const b=e.target.closest('[data-g]');if(!b)return;const g=b.dataset.g;
  if(g==='setup'){SU={};gSetup1(false)}else if(g==='welcome'){SU=null;PAIR=null;gWelcome()}else if(g==='login'){SU=null;gLogin()}else if(g==='recover')gRecover();
  else if(g==='copy-rc'){try{await navigator.clipboard.writeText(fmtRc(SU.rc));b.textContent='Copié'}catch(x){b.textContent='Copie impossible : recopiez à la main'}}
  else if(g==='setup4'){if(!checked('g-ok'))return gErr('Cochez la case pour confirmer que vous avez noté le code.');gSetup4()}
  else if(g==='start-blank')finishSetup(blank());
  else if(g==='enter')enterApp();
  else if(g==='install')doInstall();
});
G.addEventListener('change',async e=>{const el=e.target;
  if(el.name==='g-per'&&SU){SU.per=+el.value;gSetup2(!!SU.recover);return}
  if(el.id==='g-show'){['g-pw','g-pw2'].forEach(id=>{const i=$('#'+id);if(i)i.type=el.checked?'text':'password'})}
  else if(el.id==='g-vault'){const f=el.files[0];el.value='';if(!f)return;const v=await importVaultFile(f,'#g-err');if(!v)return;V=v;await Store.set('vault',v);lsSet('mc-lastuser',v.user);syncLocalSet({sha:'',dirty:true});gLogin()}
  else if(el.id==='g-bk'){const f=el.files[0];el.value='';if(!f)return;try{S=await readBackup(f);location.hash='#accueil';await flush();enterApp();setTimeout(()=>toast('Sauvegarde reprise ✓'),300)}catch(x){S=null;gErr(x.message)}}
  else if(el.id==='g-old'){const f=el.files[0];el.value='';if(!f)return;try{const o=JSON.parse(await f.text());if(!o||!Array.isArray(o.accounts))throw 0;finishSetup(norm(o))}catch(x){gErr('Ce fichier n’est pas une sauvegarde de l’ancienne appli.')}}
});
G.addEventListener('input',e=>{if(e.target.id==='g-pw'&&$('#g-meter')){const sc=pwScore(e.target.value,SU&&SU.user||normUser(val('g-user')));const m=$('#g-meter');m.style.width=(e.target.value?(sc+1)*20:0)+'%';m.style.background=sc>=3?'var(--brand)':sc>=2?'var(--acc-fill)':'var(--neg-fill)';$('#g-pwtxt').textContent=e.target.value?'Solidité : '+PW_TXT[sc]:'Au moins 10 caractères.'}});

/* ================= entrer / verrouiller ================= */
function enterApp(){
  clearInterval(gateTimer);$('#gate').hidden=true;$('#app').hidden=false;G.innerHTML='';
  CM=catMap();lastAct=Date.now();SNAP=snapOf(S);
  const n=runRecurring();if(n){save();setTimeout(()=>toast(n+' opération'+(n>1?'s récurrentes ajoutées':' récurrente ajoutée')+' depuis votre dernière visite'),400)}
  render();setStore(STORE_OK);if(!LIBRE)afterEnterSync();
}
async function lock(reason){
  if(!S||LIBRE)return;if(pendingSave){clearTimeout(pendingSave);pendingSave=null;await flush()}else await saving;
  if(S&&syncCfg()&&syncLocal().dirty&&navigator.onLine!==false){try{await Promise.race([syncNow(),sleep(6000)])}catch(e){}}
  if(!S)return;clearDom();gLogin(reason||'');
}
function clearDom(){
  S=null;dataKey=null;CM={};imp=null;histData=[];geo=null;HACC=null;SNAP=null;clearTimeout(syncSt.timer);syncSt.kind='';syncSt.text='';closeModal();setMore(false);$('#toast').hidden=true;document.title=APPN;
  ['sync-box','cr-sum','cr-list','cr-done','a-credits','h-hello','h-accsel','h-total','h-sub','h-kpis','a-accs','a-plan','a-cats','a-up','a-last','o-tot','o-list','o-acc','o-cat','o-m','rc-sum','rc-list','rc-up','b-sum','b-plan','b-cats','b-6m','b-rev','imp','r-accs','r-rules','sec-kv','s-hist','last-export'].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML=''});
  $('#o-q').value='';Object.assign(F,{q:'',acc:'',cat:'',m:'',n:100});
}
['pointerdown','keydown','wheel','touchstart'].forEach(ev=>addEventListener(ev,()=>{lastAct=Date.now()},{passive:true}));
setInterval(()=>{if(S&&!LIBRE&&Date.now()-lastAct>(S.prefs.autolock||5)*60e3)lock('Verrouillée automatiquement après '+S.prefs.autolock+' min sans utilisation.')},10000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S){if(!LIBRE&&Date.now()-lastAct>(S.prefs.autolock||5)*60e3)lock('Verrouillée automatiquement.');else{tick();syncSoon(600)}}});
setInterval(()=>{if(S&&syncCfg()&&document.visibilityState==='visible'&&!syncSt.busy)syncNow()},60000);
addEventListener('online',()=>{if(S)syncSoon(800)});

/* ================= interface : outils ================= */
let undoFn=null,toastT=null;
function toast(msg,undo){$('#tmsg').textContent=msg;undoFn=undo||null;$('#tundo').hidden=!undo;$('#toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{$('#toast').hidden=true;undoFn=null},7000)}
function commit(msg,fn,silent){const prev=JSON.stringify(S);fn();CM=catMap();render();save();if(msg)toast(msg,silent?null:()=>{if(!S)return;S=JSON.parse(prev);CM=catMap();render();save();toast('Modification annulée')})}
let mOk=null,mLast=null;
function openModal(title,body,ok,okLabel,danger,info){mLast=document.activeElement;const cb=$('#mform [data-act="m-close"]');if(cb)cb.hidden=!!info;$('#mtitle').textContent=title;$('#mbody').innerHTML=body;$('#merr').textContent='';const b=$('#mok');b.textContent=okLabel||'Enregistrer';b.className='btn'+(danger?' danger':'');b.disabled=false;mOk=ok;$('#modal').hidden=false;setTimeout(()=>{if($('#mform').contains(document.activeElement))return;($('#mbody input:not([type=radio]):not([type=checkbox]):not([disabled]),#mbody select')||b).focus()},30)}
function closeModal(){$('#modal').hidden=true;mOk=null;$('#mbody').innerHTML='';if(mLast&&mLast.focus&&document.contains(mLast))mLast.focus()}
function ask(title,text,okLabel,fn){openModal(title,'<p style="margin:0">'+text+'</p>',()=>{fn()},okLabel,true)}
const val=id=>{const e=document.getElementById(id);return e?e.value:''};
const checked=id=>{const e=document.getElementById(id);return !!(e&&e.checked)};
function focusSel(el){if(!el||el===document.body||!el.dataset)return null;if(el.id)return '#'+CSS.escape(el.id);if(el.dataset.bud!==undefined)return '[data-bud="'+CSS.escape(el.dataset.bud)+'"]';if(el.dataset.act)return '[data-act="'+CSS.escape(el.dataset.act)+'"]'+(el.dataset.id!==undefined?'[data-id="'+CSS.escape(el.dataset.id)+'"]':'');return null}
function refocus(fn){setTimeout(()=>{if(!S)return;const sel=focusSel(document.activeElement);fn();if(sel){const n=document.querySelector(sel);if(n)n.focus()}},0)}
const empty=t=>'<p class="empty">'+t+'</p>';
const kpi=(l,v,sub,tone,ico)=>'<div class="kpi'+(tone?' t-'+tone:'')+'">'+(ico?'<span class="kico" aria-hidden="true">'+ico+'</span>':'')+'<span class="kl">'+l+'</span><b>'+v+'</b><small>'+(sub||'')+'</small></div>';
const hashN=t=>[...String(t)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
function catIco(id,sm){const c=CM[id],k=c?c.kind:'dep',e=(c&&c.ico)||CAT_E[id],col=k==='rev'?'c1':k==='int'?'':['c3','c2',''][hashN(id)%3];return '<span class="bub'+(sm?' sm':'')+(col?' '+col:'')+'" aria-hidden="true">'+(e||esc((catName(id).trim()[0]||'?').toUpperCase()))+'</span>'}
function accIco(type,sm){const a=ACC_E[type]||ACC_E.autre;return '<span class="bub'+(sm?' sm':'')+(a[1]?' '+a[1]:'')+'" aria-hidden="true">'+a[0]+'</span>'}
function dayLabel(d){const t=today();if(d===t)return 'Aujourd’hui';if(d===addDays(t,-1))return 'Hier';if(d===addDays(t,1))return 'Demain';const x=new Date(d+'T12:00:00');return DAYS[x.getDay()]+' '+x.getDate()+' '+MOIS[x.getMonth()]+(d.slice(0,4)!==t.slice(0,4)?' '+d.slice(0,4):'')}
const badge=d=>'<span class="dbadge" aria-hidden="true"><b>'+(+d.slice(8,10))+'</b><small>'+MC[+d.slice(5,7)-1]+'</small></span>';
function hello(){const h=new Date().getHours(),n=LIBRE?String(S&&S.prefs.name||'').trim():String(USER||'').split(/[._@-]/)[0];return (h>=18||h<5?'Bonsoir':'Bonjour')+(n?' '+n[0].toUpperCase()+n.slice(1):'')+' 👋'}
function updTheme(){const d=!!(window.UI&&UI.dark());document.querySelectorAll('[data-act="theme"]').forEach(b=>{b.innerHTML=d?ICON_SUN:ICON_MOON;const l=d?'Passer en mode clair':'Passer en mode sombre';b.setAttribute('aria-label',l);b.title=l})}
function syncUi(){if(!window.UI)return;const u=UI.get();document.querySelectorAll('[name=ui-theme]').forEach(r=>r.checked=r.value===u.theme);document.querySelectorAll('[name=ui-size]').forEach(r=>r.checked=r.value===u.size)}
function setMore(open){const m=$('#more'),b=$('#more-btn');if(!m)return;m.hidden=!open;if(b)b.setAttribute('aria-expanded',open?'true':'false');if(open){const f=m.querySelector('a,button');if(f)setTimeout(()=>f.focus(),20)}}
const accOpts=sel=>S.accounts.map(a=>'<option value="'+esc(a.id)+'"'+(a.id===sel?' selected':'')+'>'+esc(a.name)+'</option>').join('');
const catOptsAll=sel=>[['dep','Dépenses'],['rev','Revenus'],['int','Mouvements internes']].map(([k,l])=>'<optgroup label="'+l+'">'+S.cats.filter(c=>c.kind===k).map(c=>'<option value="'+esc(c.id)+'"'+(c.id===sel?' selected':'')+'>'+esc(c.name)+'</option>').join('')+'</optgroup>').join('');
function catOpts(t,sel){return S.cats.filter(c=>c.kind===t||c.kind==='int'||c.id===sel).map(c=>'<option value="'+esc(c.id)+'"'+(c.id===sel?' selected':'')+'>'+esc(c.name)+'</option>').join('')}
const recDesc=r=>(r.every===1?'le '+r.day+' de chaque mois':EVERY[r.every]+', le '+r.day)+(r.end?' · jusqu’en '+mLabel(r.end):'');
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document.body,{childList:true,subtree:true});

/* ================= rendu ================= */
const VIEWS=['accueil','operations','recurrentes','credits','budget','importer','reglages'];
const view=()=>{const h=location.hash.slice(1);return VIEWS.includes(h)?h:'accueil'};
function render(){
  if(!S)return;const v=view();
  document.querySelectorAll('.view').forEach(s=>s.hidden=s.id!=='v-'+v);
  document.querySelectorAll('[data-nav]').forEach(a=>{const on=a.dataset.nav===v;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  const mb=$('#more-btn');if(mb)mb.classList.toggle('on',['recurrentes','credits','importer','reglages'].includes(v));
  document.title=({accueil:'Accueil',operations:'Opérations',recurrentes:'Récurrentes',credits:'Mes crédits',budget:'Budget',importer:'Importer un relevé',reglages:'Réglages'})[v]+' · '+APPN;updTheme();
  if(v!=='operations')F.dup=false;
  ({accueil:rHome,operations:rOps,recurrentes:rRec,credits:rCredits,budget:rBudget,importer:rImport,reglages:rReg})[v]();
  if(v!==lastView){lastView=v;const sec=$('#v-'+v);if(sec&&!reduceMotion()){sec.classList.remove('anim');void sec.offsetWidth;sec.classList.add('anim');clearTimeout(animT);animT=setTimeout(()=>sec.classList.remove('anim'),1400)}if(v==='accueil')countUp($('#h-total'),sumB(balances(today())))}
}
/* petits mouvements : apparition des pages, chiffres qui défilent */
let lastView='',animT=0;
const reduceMotion=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
function countUp(el,to){if(!el||reduceMotion())return;const id=Math.random(),t0=performance.now(),D=700,from=to*0.6;el._cu=id;el.setAttribute('aria-label',eur(to));
  const step=t=>{if(el._cu!==id)return;const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);el.textContent=eur(k<1?from+(to-from)*e:to);if(k<1)requestAnimationFrame(step);else{el._cu=0;el.removeAttribute('aria-label')}};requestAnimationFrame(step)}
/* anneau : part du budget du mois utilisée */
function ring(p,over){const v=Math.max(0,Math.min(1,p))*100;return '<svg class="ring'+(over?' over':'')+'" viewBox="0 0 36 36" aria-hidden="true"><circle class="rt" cx="18" cy="18" r="15.9" pathLength="100"/><circle class="rv" cx="18" cy="18" r="15.9" pathLength="100" stroke-dasharray="'+v.toFixed(1)+' 100"/></svg>'}
const byDateDesc=(a,b)=>a.date<b.date?1:a.date>b.date?-1:0;
/* ---- anti-doublons ---- */
const normL=s=>nl(String(s||'')).replace(/[^A-Z0-9]/g,'');
function simLabel(a,b){const x=normL(a),y=normL(b);return !!x&&!!y&&(x===y||(x.length>3&&y.includes(x))||(y.length>3&&x.includes(y)))}
const dDiff=(a,b)=>Math.abs((new Date(a+'T12:00')-new Date(b+'T12:00'))/864e5);
/* opérations qui ressemblent à x : même compte, même montant, à 3 jours près (et même libellé pour les petits montants) */
function dupOps(x,exceptId){return S.ops.filter(o=>o.id!==exceptId&&o.acc===x.acc&&Math.abs(o.amount-x.amount)<0.005&&dDiff(o.date,x.date)<=3&&(Math.abs(x.amount)>=10||simLabel(o.label,x.label)))}
/* récurrente qui ajoutera déjà cette opération */
function dupRecFor(x){return upcoming(addDays(x.date,-4),addDays(x.date,4)).filter(u=>u.r.type!=='vir'&&u.r.acc===x.acc&&Math.abs((u.r.type==='dep'?-u.a:u.a)-x.amount)<0.005)}
/* récurrentes en double : même type, même compte, même montant (à 1 % près), même jour (à 3 jours près) ou même nom */
function isRecDup(a,b){if(a.id===b.id||a.type!==b.type||a.acc!==b.acc||(a.type==='vir'&&a.to!==b.to)||a.every!==b.every)return false;const cur=ym(today());if((a.end&&a.end<cur)||(b.end&&b.end<cur))return false;
  return Math.abs(a.amount-b.amount)<=Math.max(0.01,a.amount*0.01)&&(Math.abs(a.day-b.day)<=3||simLabel(a.label,b.label))}
function recDups(){const L=S.recs.filter(r=>r.active),out=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(isRecDup(L[i],L[j]))out.push([L[i],L[j]]);return out}
function dupPairs(){const ign=new Set(S.prefs.notDup||[]),by={},out=[];S.ops.forEach((o,i)=>{const k=o.acc+'|'+Math.round(o.amount*100);(by[k]||(by[k]=[])).push(o)});
  Object.values(by).forEach(L=>{if(L.length<2)return;L.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length&&dDiff(L[i].date,L[j].date)<=3;j++){const a=L[i],b=L[j];if(Math.abs(a.amount)<10&&!simLabel(a.label,b.label))continue;const key=[a.id,b.id].sort().join('|');if(!ign.has(key))out.push({a,b,key})}});return out}
const opLine=o=>'« '+o.label+' » '+sgn(o.amount)+' le '+frD(o.date)+(S.accounts.length>1?' sur '+accName(o.acc):'');
const recLine=r=>'« '+recLabel(r)+' » '+eur(r.amount)+' le '+r.day+(r.every===1?' de chaque mois':'')+(S.accounts.length>1?' ('+accName(r.acc)+')':'');
let DUPOK='';
/* renvoie un avertissement la première fois ; la 2e fois (même saisie), on laisse passer */
function dupCheck(sig,x,again){const D1=dupOps(x),D2=dupRecFor(x);if(!D1.length&&!D2.length){DUPOK='';return null}if(DUPOK===sig)return null;DUPOK=sig;
  return '⚠️ '+(D1.length?'Déjà notée ? '+opLine(D1[0])+'.':'La récurrente « '+recLabel(D2[0].r)+' » ajoutera déjà '+sgn(D2[0].r.type==='dep'?-D2[0].a:D2[0].a)+' le '+frD(D2[0].d)+' : inutile de la noter.')+' '+again}
function recDupCheck(sig,x,again){const D=S.recs.filter(r=>r.active&&isRecDup(r,x));if(!D.length){DUPOK='';return null}if(DUPOK===sig)return null;DUPOK=sig;return '⚠️ Une récurrente semblable existe déjà : '+recLine(D[0])+'. '+again}
/* solde du compte après chaque opération (et après chaque récurrente à venir jusqu'à « upTo ») */
function runBal(acc,upTo){const it=[];S.ops.forEach((o,i)=>{if(o.acc===acc)it.push({k:o.id,d:o.date,v:o.amount,i})});
  upcoming(today(),upTo,true).forEach(x=>{const v=x.r.type==='vir'?(x.r.acc===acc?-x.a:x.r.to===acc?x.a:0):x.r.acc===acc?(x.r.type==='dep'?-x.a:x.a):0;if(x.r.acc===acc||(x.r.type==='vir'&&x.r.to===acc))it.push({k:'p-'+x.r.id+'-'+x.m,d:x.d,v,i:1e9})});
  it.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.i-b.i);let b=(S.accounts.find(a=>a.id===acc)||{}).initial||0;const M={};it.forEach(e=>{b+=e.v;M[e.k]=r2(b)});return M}
function opRows(L,full,bal){
  let h='<ul class="olist">',last='';const multi=S.accounts.length>1;const B=k=>bal&&bal[k]!==undefined?'<small class="bal">solde '+eur(bal[k])+'</small>':'';
  L.forEach(o=>{if(o.date!==last){last=o.date;h+='<li class="oday">'+dayLabel(o.date)+'</li>'}
    const meta=[catName(o.cat)];if(full||multi)meta.push(accName(o.acc));
    if(o.plan){h+='<li class="orow plan"><button class="omain" type="button" data-act="rec-month" data-id="'+esc(o.plan)+'" data-m="'+esc(o.m)+'" title="Changer le montant">'+catIco(o.cat)+'<span class="otx"><b>'+esc(o.label)+'</b><small><span class="chip gr">prévu'+(o.own?' · ce mois-ci':'')+'</span> '+esc(meta.join(' · '))+'</small></span><span class="num">'+(o.amount?sgn(o.amount):'0 €')+B(o.id)+'</span></button></li>';return}
    h+='<li class="orow"><button class="omain" type="button" data-act="op-edit" data-id="'+esc(o.id)+'" title="Modifier">'+catIco(o.cat)+'<span class="otx"><b>'+esc(o.label)+'</b><small>'+(o.date>today()?'<span class="chip plan">📌 prévue</span> ':'')+(o.rec?'<span class="chip rec">'+ICON_R+' auto</span> ':'')+esc(meta.join(' · '))+'</small>'+(o.note?'<small class="note">'+esc(o.note)+'</small>':'')+'</span><span class="num '+cls(o.amount)+'">'+sgn(o.amount)+B(o.id)+'</span></button><button class="ib" type="button" data-act="op-del" data-id="'+esc(o.id)+'" aria-label="Supprimer « '+esc(o.label)+' »" title="Supprimer">'+ICON_D+'</button></li>'});
  return h+'</ul>';
}
/* liste « à venir » : récurrentes (auto) et opérations notées à l'avance (prévues) */
function evRows(L,max,emptyMsg){
  if(!L.length)return empty(emptyMsg);
  return L.slice(0,max).map(e=>{const tag=e.kind==='plan'?'<span class="chip plan">📌 prévue</span> ':'<span class="chip rec">'+ICON_R+' auto</span> ';
    const amt=e.vir?'<span class="num">'+eur(e.amt)+'</span>':'<span class="num '+cls(e.v)+'">'+sgn(e.v)+'</span>';
    const inner=badge(e.d)+'<span class="otx"><span class="vh">'+frD(e.d)+' : </span><b>'+esc(e.label)+'</b><small>'+tag+esc(e.sub)+'</small></span>'+amt;
    return e.id?'<button class="uprow btnrow" type="button" data-act="op-edit" data-id="'+esc(e.id)+'" title="Modifier">'+inner+'</button>':'<div class="uprow">'+inner+'</div>'}).join('')+(L.length>max?'<p class="hint">… et '+(L.length-max)+(L.length-max>1?' autres.':' autre.')+'</p>':'');
}
const recEvents=(from,to)=>upcoming(from,to).map(x=>({d:x.d,label:recLabel(x.r),sub:x.r.type==='vir'?accName(x.r.acc)+' → '+accName(x.r.to):accName(x.r.acc),v:recSign(x.r,undefined,x.a),amt:x.a,vir:x.r.type==='vir',kind:'rec'}));
function planHTML(){
  const P=plan(),mn=MOIS[+ym(today()).slice(5,7)-1],more=P.endMonth-P.saved,vl=P.vl;
  if(!P.R.inc&&!P.ms.rev&&!P.plIn&&!S.recs.length)return '<p style="margin:0">Pour estimer ce que vous pouvez mettre de côté, l’appli doit connaître vos revenus. Ajoutez votre salaire et vos autres revenus réguliers dans <a href="#recurrentes">Récurrentes</a>, ou saisissez les opérations du mois.</p><p class="hint">Le calcul se met ensuite à jour tout seul à chaque opération.</p>';
  let h=P.endMonth>=0?'<span class="hint" style="margin:0">En '+mn+', une fois toutes les dépenses à venir payées, il devrait vous rester environ</span><p class="big md">'+eur0(P.endMonth)+'</p><p style="margin:0">'+(P.saved>0?'Déjà prévu vers votre épargne : <b>'+eur0(P.saved)+'</b>. '+(more>=1?'Vous pourriez encore mettre de côté <b class="pos">'+eur0(more)+'</b>.':'C’est déjà tout ce qui reste : n’en mettez pas plus.'):'C’est la somme que vous pouvez mettre de côté ce mois-ci.')+'</p>'
    :'<div class="callout warn"><b>Attention :</b> en comptant toutes les dépenses à venir, il manquera environ <b>'+eur0(-P.endMonth)+'</b> à la fin de '+mn+'. Mieux vaut ne rien mettre de côté ce mois-ci et surveiller les dépenses.</div>';
  const inc=P.upIn+P.plIn,outF=P.upOut+P.plOut,parts=[];if(P.upOut>0.004)parts.push(eur0(P.upOut)+' de prélèvements récurrents');if(P.plOut>0.004)parts.push(eur0(P.plOut)+' de dépenses notées à l’avance');
  h+='<div class="eq"><div><span>Reçu ce mois</span><b class="num pos">'+sgn(P.ms.rev)+'</b></div>'+(inc>0.004?'<div><span>Revenus encore attendus'+(P.plIn>0.004?'<small>dont '+eur0(P.plIn)+' notés à l’avance</small>':'')+'</span><b class="num pos">'+sgn(inc)+'</b></div>':'')+
    '<div><span>Déjà dépensé</span><b class="num neg">'+sgn(-P.ms.dep)+'</b></div>'+(outF>0.004?'<div><span>Prélèvements et dépenses prévus<small>'+parts.join(' + ')+'</small></span><b class="num neg">'+sgn(-outF)+'</b></div>':'')+
    '<div><span>Dépenses courantes encore probables<small>courses, essence, sorties… habituellement '+eur0(vl.avg)+' par mois ('+esc(vl.how)+'), déjà '+eur0(vl.spent)+' dépensés'+(vl.planned>0.5?' et '+eur0(vl.planned)+' notés à l’avance':'')+(S.accounts.length>1?' — calculé compte par compte':'')+'</small></span><b class="num neg">'+sgn(-P.varLeft)+'</b></div><div class="tot"><span>Reste prévu fin '+mn+'</span><b class="num '+cls(P.endMonth)+'">'+sgn(P.endMonth)+'</b></div></div>';
  h+='<p class="hint" style="margin-top:.8rem">Un mois habituel : revenus réguliers '+eur0(P.R.inc)+' − charges fixes '+eur0(P.R.fix)+(P.R.cred?' (dont crédits '+eur0(P.R.cred)+')':'')+' − dépenses courantes '+eur0(P.V.v)+' = <b class="'+cls(P.capacity)+'">'+sgn0(P.capacity)+' par mois</b> d’épargne possible. Gardez une petite marge pour les imprévus.</p>';
  return h;
}
let HACC=null;
function rHome(){
  const t=today(),cur=ym(t),b=balances(t),bank=sumB(b),ms=monthStats(cur),bud=budCats(cur).reduce((s,c)=>s+budOf(c,cur),0),hasB=budCats(cur).length>0,mn=MOIS[+cur.slice(5,7)-1],pl=plan(),G=fcMonth(null),FC={};
  S.accounts.forEach(a=>FC[a.id]=fcMonth(a.id));const risky=S.accounts.filter(a=>FC[a.id].min<-0.5),nEv=G.ev.length,used=ms.dep+ms.pDep;
  const hh=$('#h-hello');if(hh)hh.textContent=hello();
  {const ht=$('#h-total');ht._cu=0;ht.removeAttribute('aria-label');ht.textContent=eur(bank)}
  $('#h-sub').textContent=S.accounts.length+' compte'+(S.accounts.length>1?'s':'')+' · au '+frD(t);
  $('#h-kpis').innerHTML=kpi('Fin '+mn+' prévue',eur0(G.end),risky.length?'<span class="neg">⚠️ '+(risky.length>1?risky.length+' comptes':'1 compte')+' à découvert ou bientôt</span>':(nEv?'après '+nEv+' opération'+(nEv>1?'s':'')+' à venir':'')+(G.vl.left>0.5?(nEv?' et ':'après ')+'≈ '+eur0(G.vl.left)+' de dépenses courantes':''),'brand','🗓️')+
    kpi('Dépensé en '+mn,eur(ms.dep),hasB?(used>bud?'<span class="neg">'+eur0(used-bud)+' au-dessus du budget'+(ms.pDep>0.004?' (prévus compris)':'')+'</span>':'reste '+eur0(bud-used)+' sur '+eur0(bud)+(ms.pDep>0.004?' (prévus déduits)':' de budget')):(ms.pDep>0.004?'+ '+eur0(ms.pDep)+' déjà prévus':''),'neg',hasB?ring(bud>0?used/bud:(used>0?1:0),used>bud+0.004):'💸')+
    kpi('Reçu en '+mn,eur(ms.rev),'solde du mois : <span class="'+cls(ms.rev-ms.dep)+'">'+sgn(ms.rev-ms.dep)+'</span>','pos','💰')+
    kpi('À mettre de côté',pl.endMonth>=0?eur0(pl.endMonth):'<span class="neg">'+eur0(0)+'</span>',pl.endMonth>=0?'estimation pour '+mn:'<span class="neg">manque prévu : '+eur0(-pl.endMonth)+'</span>','acc','🐷');
  rHist();
  $('#a-accs').innerHTML=S.accounts.length?S.accounts.map(a=>{const F=FC[a.id];return '<button class="row" type="button" data-act="acc-fc" data-id="'+esc(a.id)+'" title="Voir la prévision de ce compte"><span class="rl">'+accIco(a.type)+'<span><b>'+esc(a.name)+'</b><small>'+TYPES[a.type]+'</small></span></span><span class="r"><span class="num '+(b[a.id]<0?'neg':'')+'">'+eur(b[a.id])+'</span><small>fin '+MC[+cur.slice(5,7)-1]+' ≈ <b class="'+(F.end<0?'neg':'')+'">'+eur0(F.end)+'</b></small>'+(F.start<-0.5?'<small class="neg warn">⚠️ à découvert</small>':F.min<-0.5?'<small class="neg warn">⚠️ découvert vers le '+frDs(F.minD)+'</small>':'')+'</span></button>'}).join(''):empty('Aucun compte. Ajoutez votre premier compte avec le bouton « + Compte ».');
  $('#a-plan').innerHTML=planHTML();
  $('#a-mt').textContent='Dépenses de '+mn;
  const cats=Object.entries(ms.byCat).filter(([,v])=>v>0.004).sort((x,y)=>y[1]-x[1]);const mx=Math.max(1,...cats.map(c=>c[1]));
  $('#a-cats').innerHTML=cats.length?'<div class="bars">'+cats.map(([id,v])=>'<button class="bar" type="button" data-act="filter" data-id="cat:'+esc(id)+'|m:'+cur+'" title="Voir les opérations"><span class="bl">'+catIco(id,true)+'<span class="t">'+esc(catName(id))+'</span></span><span class="bt"><i style="width:'+(v/mx*100).toFixed(1)+'%"></i></span><span class="bv">'+eur(v)+'</span></button>').join('')+'</div>':empty('Aucune dépense ce mois-ci pour l’instant.');
  const cl=credits().map(r=>({r,c:creditInfo(r)})).filter(x=>!x.c.ended),cp=$('#a-credits-p');
  if(cp){cp.hidden=!cl.length;if(cl.length){const rest=cl.reduce((s2,x)=>s2+(x.c.restAmt||0),0),le=cl.map(x=>x.c.last).filter(Boolean).sort().pop();$('#a-credits').innerHTML='<b class="num neg">'+eur(rest)+'</b> encore à rembourser sur '+cl.length+' crédit'+(cl.length>1?'s':'')+(le?' · plus aucun crédit en '+MOIS[+le.slice(5,7)-1]+' '+le.slice(0,4):'')}}
  $('#a-up').innerHTML=evRows(futureEvents(null,addDays(t,30)),8,'Rien de prévu dans les 30 prochains jours. Ajoutez vos récurrentes (salaire, loyer…) ou notez une dépense à l’avance avec « + Prévoir ».');
  const last=[...S.ops].filter(o=>o.date<=t).sort(byDateDesc).slice(0,6);
  $('#a-last').innerHTML=last.length?opRows(last,false):empty('Aucune opération. Cliquez sur « + Opération » en haut, ou importez un relevé de votre banque.');
}
/* courbe de l'accueil : tous les comptes ou un seul */
function rHist(){
  const t=today(),cur=ym(t),acc=HACC&&S.accounts.some(a=>a.id===HACC)?HACC:null;HACC=acc;
  const val=bb=>acc==null?sumB(bb):(bb[acc]||0);
  histData=[];for(let k=-11;k<0;k++){const m=addM(cur,k);histData.push({m,v:val(balances(lastDay(m)))})}
  histData.push({m:cur,v:val(balances(t)),today:true});projection(acc).forEach(p=>histData.push(p));
  const sel=$('#h-accsel');if(sel)sel.innerHTML=S.accounts.length>1?[['','Tous les comptes'],...S.accounts.map(a=>[a.id,a.name])].map(([id,l])=>{const on=(id||null)===acc;return '<button type="button" data-act="hacc" data-id="'+esc(id)+'" aria-pressed="'+on+'"'+(on?' class="on"':'')+'>'+esc(l)+'</button>'}).join(''):'';
  const sv=$('#s-hist');if(sv)sv.setAttribute('aria-label','Argent '+(acc?'sur le compte « '+accName(acc)+' »':'total sur vos comptes')+', mois par mois, et prévision des 6 prochains mois');
  drawHist();
}
/* fiche « prévision » d'un compte : chaque mouvement prévu jusqu'à la fin du mois */
function accFcForm(id){
  const a=S.accounts.find(x=>x.id===id);if(!a)return;const F=fcMonth(id),mn=MOIS[+F.eom.slice(5,7)-1],t=today();
  let h='<div class="fctop"><div><span class="lbl">Aujourd’hui</span><b class="num'+(F.start<0?' neg':'')+'">'+eur(F.start)+'</b></div><span class="fcarrow" aria-hidden="true">→</span><div><span class="lbl">Fin '+mn+' (prévu)</span><b class="num'+(F.end<0?' neg':'')+'">'+eur(F.end)+'</b></div></div>';
  if(F.start<-0.5)h+='<div class="callout warn">⚠️ <b>Ce compte est déjà à découvert</b> ('+eur0(F.start)+'). '+(F.end<-0.5?'D’après la prévision, il le sera encore fin '+mn+' (≈ '+eur0(F.end)+') : pensez à faire un virement vers ce compte.':'D’après la prévision, il devrait redevenir positif d’ici la fin du mois.')+(F.min<F.start-0.5?' Point le plus bas : ≈ <b>'+eur0(F.min)+'</b> vers le '+frD(F.minD)+'.':'')+'</div>';
  else if(F.min<-0.5)h+='<div class="callout warn">⚠️ <b>Risque de découvert</b> : ce compte pourrait descendre à environ <b>'+eur0(F.min)+'</b> vers le <b>'+frD(F.minD)+'</b>. Pensez à faire un virement avant cette date, ou à décaler une dépense.</div>';
  else if(F.min<F.start-0.5&&F.minD!==t)h+='<p class="hint m0">Point le plus bas du mois : environ <b>'+eur0(F.min)+'</b> vers le '+frD(F.minD)+'.</p>';
  h+='<div class="eq"><div><span>Sur le compte aujourd’hui</span><b class="num">'+eur(F.start)+'</b></div>'+
    (F.ev.length?F.ev.map(e=>'<div><span>'+frDs(e.d)+' · '+esc(e.label)+'<small>'+(e.kind==='plan'?'📌 notée à l’avance':'🔁 opération récurrente')+'</small></span><b class="num '+cls(e.v)+'">'+sgn(e.v)+'</b></div>').join(''):'<div><span>Aucune opération prévue d’ici la fin du mois</span><b></b></div>')+
    '<div><span>Dépenses courantes encore probables<small>'+(F.vl.avg>0.5?'courses, essence, sorties… habituellement '+eur0(F.vl.avg)+' par mois sur ce compte ('+esc(F.vl.how)+'), déjà '+eur0(F.vl.spent)+' dépensés'+(F.vl.planned>0.5?' et '+eur0(F.vl.planned)+' notés à l’avance':''):'pas de dépenses courantes habituelles sur ce compte')+'</small></span><b class="num neg">'+sgn(-F.vl.left)+'</b></div>'+
    '<div class="tot"><span>Fin '+mn+' (prévu)</span><b class="num'+(F.end<0?' neg':'')+'">'+eur(F.end)+'</b></div></div>'+
    '<div class="btns"><button class="btn sm" type="button" data-act="op-plan" data-id="'+esc(id)+'">+ Prévoir une dépense</button><button class="btn sm ghost" type="button" data-act="filter" data-id="acc:'+esc(id)+'">Voir les opérations</button></div>'+
    '<p class="hint m0">Pour trouver le point le plus bas, les dépenses courantes sont réparties sur les jours qui restent. Une dépense notée à l’avance est déduite des dépenses courantes probables : elle n’est jamais comptée deux fois.</p>';
  openModal('Prévision : '+a.name,h,()=>{},'Fermer',false,true);
}
function niceStep(x){const p=Math.pow(10,Math.floor(Math.log10(x||1)));const f=x/p;return(f<=1?1:f<=2?2:f<=5?5:10)*p}
function drawHist(){
  const s=$('#s-hist');if(!s)return;const W=s.clientWidth,H=s.clientHeight;if(!S||!W||!H||histData.length<2){s.innerHTML='';geo=null;return}
  const k=(parseFloat(getComputedStyle(document.documentElement).fontSize)||16)/16;
  const narrow=W<560,m={l:4,r:Math.round((narrow?56:74)*k),t:Math.round(44*k),b:Math.round(30*k)},n=histData.length,iT=Math.max(0,histData.findIndex(d=>d.today));
  const vals=histData.map(d=>d.v);let lo=Math.min(...vals),hi=Math.max(...vals);
  if(lo>=0)lo=Math.max(0,lo-(hi-lo)*0.8);if(hi-lo<1){hi+=100;lo-=100}
  const st=niceStep((hi-lo)/4);lo=Math.floor(lo/st)*st;hi=Math.ceil(hi/st)*st;
  const iw=W-m.l-m.r,ih=H-m.t-m.b,bot=m.t+ih,X=i=>m.l+iw*i/(n-1),Y=v=>m.t+ih*(1-(v-lo)/(hi-lo));
  const P=histData.map((d,i)=>[X(i),Y(d.v)]),f1=v=>v.toFixed(1);
  const path=(a,z)=>{let p='M'+f1(P[a][0])+','+f1(P[a][1]);for(let i=a+1;i<=z;i++){const [x0,y0]=P[i-1],[x1,y1]=P[i],c=(x1-x0)/2;p+=' C'+f1(x0+c)+','+f1(y0)+' '+f1(x1-c)+','+f1(y1)+' '+f1(x1)+','+f1(y1)}return p};
  const sol=path(0,iT),fc=iT<n-1?path(iT,n-1):'';
  const areaS=sol+' L'+f1(X(iT))+','+bot+' L'+f1(X(0))+','+bot+' Z',areaF=fc?fc+' L'+f1(X(n-1))+','+bot+' L'+f1(X(iT))+','+bot+' Z':'';
  let g='';for(let v=lo;v<=hi+st/2;v+=st){const y=f1(Y(v)),z=Math.abs(v)<st/1e6&&lo<0;g+='<line class="'+(z?'zl':'gl')+'" x1="'+m.l+'" x2="'+(W-m.r)+'" y1="'+y+'" y2="'+y+'"/><text class="tk'+(z?' z':'')+'" x="'+(W-m.r+8*k).toFixed(1)+'" y="'+(+y+4*k).toFixed(1)+'">'+esc(fCmp.format(Math.abs(v)<st/1e6?0:v))+' €</text>'}
  const stp=narrow?3:(n>16&&W<900?2:1);let x='';
  histData.forEach((d,i)=>{if((i-iT)%stp!==0&&i!==iT)return;if(i!==iT&&Math.abs(i-iT)<stp)return;x+='<text class="tk'+(i===iT?' b':'')+'" x="'+f1(X(i))+'" y="'+f1(H-8*k)+'" text-anchor="'+(i===0?'start':i===n-1?'end':'middle')+'">'+(i===iT?'auj.':MC[+d.m.slice(5,7)-1])+'</text>'});
  const [tx,ty]=P[iT],[ex,ey]=P[n-1];
  let lab='<line class="tl" x1="'+f1(tx)+'" x2="'+f1(tx)+'" y1="'+(m.t-10*k).toFixed(1)+'" y2="'+bot+'"/>';
  if(fc&&ex-tx>120*k)lab+='<text class="tk" x="'+f1(tx+8*k)+'" y="'+f1(bot-8*k)+'">prévision →</text>';
  lab+='<circle class="halo" cx="'+f1(tx)+'" cy="'+f1(ty)+'" r="13"/><circle class="dot" cx="'+f1(tx)+'" cy="'+f1(ty)+'" r="6.5"/><text class="lv" x="'+f1(tx-14)+'" y="'+f1(ty-16*k)+'" text-anchor="end">'+esc(eur0(histData[iT].v))+' aujourd’hui</text>';
  if(fc){lab+='<circle class="dot f" cx="'+f1(ex)+'" cy="'+f1(ey)+'" r="5.5"/>';if(ex-tx>160*k)lab+='<text class="lv f" x="'+f1(ex-4)+'" y="'+f1(ey-16*k)+'" text-anchor="end">≈ '+esc(eur0(histData[n-1].v))+' fin '+MC[+histData[n-1].m.slice(5,7)-1]+'</text>'}
  s.innerHTML='<defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--brand);stop-opacity:.30"/><stop offset="1" style="stop-color:var(--brand);stop-opacity:0"/></linearGradient></defs>'+g+(areaF?'<path class="area f" d="'+areaF+'"/>':'')+'<path d="'+areaS+'" fill="url(#gArea)"/><path class="line" d="'+sol+'"/>'+(fc?'<path class="line f" d="'+fc+'"/>':'')+x+lab+
    '<g id="tipg" visibility="hidden" pointer-events="none"><line id="tipl" class="tipl"/><circle id="tipc" class="tipc" r="6"/><rect id="tipr" class="tipr" rx="12"/><text id="tip1" class="tipt"/><text id="tip2" class="tipt b"/><text id="tip3" class="tipt"/></g>';
  geo={l:m.l,step:iw/(n-1),n,P,W,H,t:m.t,bot,iT,k};
}
function showTip(i){
  if(!geo||!$('#tipg'))return;const d=histData[i],[x,y]=geo.P[i],prev=i>0?histData[i-1]:null,k=geo.k;
  const l1=d.today?'Aujourd’hui ('+frD(today())+')':(d.f?'Prévu fin ':'Fin ')+mLabel(d.m),l2=eur(d.v),l3=prev?(d.today?'depuis fin '+MC[+prev.m.slice(5,7)-1]+' : ':'sur le mois : ')+sgn(d.v-prev.v):'';
  $('#tip1').textContent=l1;$('#tip2').textContent=l2;$('#tip3').textContent=l3;
  const w=Math.max($('#tip1').getComputedTextLength(),$('#tip2').getComputedTextLength(),$('#tip3').getComputedTextLength())+26*k,h=(l3?74:54)*k;
  let bx=x+16;if(bx+w>geo.W-4)bx=x-16-w;if(bx<4)bx=4;let by=Math.min(Math.max(4,y-h-14),geo.H-h-4);
  const set=(id,a)=>{const e=$('#'+id);for(const q in a)e.setAttribute(q,a[q])};
  set('tipl',{x1:x,x2:x,y1:geo.t-6,y2:geo.bot});set('tipc',{cx:x,cy:y});set('tipr',{x:bx,y:by,width:w,height:h});
  set('tip1',{x:bx+13*k,y:by+21*k});set('tip2',{x:bx+13*k,y:by+43*k});set('tip3',{x:bx+13*k,y:by+63*k});
  $('#tipg').setAttribute('visibility','visible');
}
{const sh=$('#s-hist');const mv=e=>{if(!geo)return;const r=sh.getBoundingClientRect();let i=Math.round((e.clientX-r.left-geo.l)/geo.step);showTip(Math.max(0,Math.min(geo.n-1,i)))};sh.addEventListener('pointermove',mv);sh.addEventListener('pointerdown',mv);sh.addEventListener('pointerleave',()=>{const g=$('#tipg');if(g)g.setAttribute('visibility','hidden')})}
const roHist=new ResizeObserver(()=>drawHist());roHist.observe($('#f-hist'));

function rOps(){
  if(F.acc&&!S.accounts.some(a=>a.id===F.acc))F.acc='';if(F.cat&&!CM[F.cat])F.cat='';
  const bt=balances(today());
  $('#o-accs').innerHTML=S.accounts.length>1?[['','Tous les comptes',sumB(bt)],...S.accounts.map(a=>[a.id,a.name,bt[a.id]||0])].map(([id,n,v])=>'<button type="button" class="accchip'+(F.acc===id?' on':'')+'" data-act="o-acc" data-id="'+esc(id)+'" aria-pressed="'+(F.acc===id)+'"><span>'+esc(n)+'</span><b class="num '+cls(v)+'">'+eur(v)+'</b></button>').join(''):'';
  const cm=ym(today()),months=[...new Set([...S.ops.map(o=>ym(o.date)),...Array.from({length:13},(_,k)=>addM(cm,k))])].sort().reverse();
  $('#o-acc').innerHTML='<option value="">Tous les comptes</option>'+accOpts(F.acc);
  $('#o-cat').innerHTML='<option value="">Toutes les catégories</option>'+catOptsAll(F.cat);
  $('#o-m').innerHTML='<option value="">Tous les mois</option>'+months.map(m=>'<option value="'+m+'"'+(m===F.m?' selected':'')+'>'+mLabel(m)+'</option>').join('');
  $('#o-acc').value=F.acc;$('#o-cat').value=F.cat;$('#o-m').value=F.m;if($('#o-q').value!==F.q)$('#o-q').value=F.q;
  rOpsList();
}
function rOpsList(){
  if(!S)return;const q=nl(F.q.trim());
  const IX={};S.ops.forEach((o,i)=>{IX[o.id]=i});const D=dupPairs(),RD=recDups();
  $('#o-dup').innerHTML=F.dup?'':(D.length||RD.length?'<div class="callout warn dupbox">⚠️ <span><b>'+(D.length?D.length+' doublon'+(D.length>1?'s':'')+' possible'+(D.length>1?'s':''):'')+(D.length&&RD.length?' et ':'')+(RD.length?RD.length+' récurrente'+(RD.length>1?'s':'')+' en double':'')+'</b> : même montant, même compte, à quelques jours d’écart.</span> '+(D.length?'<button class="btn sm" type="button" data-act="dup-show">Vérifier</button>':'<a class="btn sm" href="#recurrentes">Voir les récurrentes</a>')+'</div>':'');
  if(F.dup){$('#o-tot').innerHTML='<button class="lnk" type="button" data-act="dup-hide">← Retour à toutes les opérations</button>';
    $('#o-list').innerHTML=D.length?'<h2 style="margin-bottom:.3rem">Doublons possibles</h2><p class="hint" style="margin-top:0">Supprimez celle en trop (🗑), ou touchez « Ce n’est pas un doublon ».</p>'+D.map(p=>'<div class="duppair">'+opRows([p.a,p.b].sort(byDateDesc),true)+'<button class="lnk" type="button" data-act="notdup" data-id="'+esc(p.key)+'">Ce n’est pas un doublon</button></div>').join(''):empty('Plus aucun doublon possible 👍');return}
  const L=S.ops.filter(o=>(!F.acc||o.acc===F.acc)&&(!F.cat||o.cat===F.cat)&&(!F.m||ym(o.date)===F.m)&&(!q||nl(o.label+' '+(o.note||'')+' '+catName(o.cat)).includes(q)||fin(Math.abs(o.amount)).includes(F.q.trim()))).sort((a,b)=>byDateDesc(a,b)||IX[b.id]-IX[a.id]);
  const t=today(),cur=ym(t),pm=F.m||cur,PL=!q&&pm>=cur?upcoming(t,lastDay(pm),true).filter(x=>ym(x.d)===pm&&(!F.acc||x.r.acc===F.acc||(x.r.type==='vir'&&x.r.to===F.acc))&&(!F.cat||(x.r.type==='vir'?'virement':x.r.cat)===F.cat)).map(x=>({id:'p-'+x.r.id+'-'+x.m,date:x.d,label:recLabel(x.r),amount:x.r.type==='rev'?x.a:x.r.type==='dep'?-x.a:(F.acc&&x.r.to===F.acc?x.a:-x.a),cat:x.r.type==='vir'?'virement':x.r.cat,acc:x.r.acc,plan:x.r.id,m:x.m,own:!!(x.r.over&&Object.prototype.hasOwnProperty.call(x.r.over,x.m))})):[];
  const plS=PL.reduce((a,o)=>a+(o.cat==='virement'&&!F.acc?0:o.amount),0);
  let inn=0,out=0;L.forEach(o=>{if(o.amount>=0)inn+=o.amount;else out-=o.amount});
  $('#o-tot').innerHTML='<span><b>'+L.length+'</b> opération'+(L.length>1?'s':'')+'</span><span>Entrées <b class="pos">'+sgn(inn)+'</b></span><span>Sorties <b class="neg">'+sgn(-out)+'</b></span><span>Différence <b class="'+cls(inn-out)+'">'+sgn(inn-out)+'</b></span>'+(PL.length?'<span class="gr">Encore prévu (récurrentes) : <b>'+sgn(plS)+'</b></span>':'')+(F.acc||F.cat||F.m||F.q?'<button class="lnk" type="button" data-act="filter" data-id="">Effacer les filtres</button>':'');
  const LL=PL.length?[...PL,...L].sort(byDateDesc):L,bal=F.acc?runBal(F.acc,lastDay(pm>cur?pm:cur)):null;
  if(F.acc){const bt=balances(t)[F.acc]||0,be=bal?Object.entries(bal).length:0,endB=(()=>{let v=S.ops.filter(o=>o.acc===F.acc&&o.date<=lastDay(pm)).reduce((s2,o)=>s2+o.amount,(S.accounts.find(a=>a.id===F.acc)||{}).initial||0);upcoming(t,lastDay(pm)).forEach(x=>{if(x.r.type==='vir')v+=x.r.acc===F.acc?-x.a:x.r.to===F.acc?x.a:0;else if(x.r.acc===F.acc)v+=x.r.type==='dep'?-x.a:x.a});return r2(v)})();
    $('#o-tot').insertAdjacentHTML('afterbegin','<span>Solde aujourd’hui <b class="'+cls(bt)+'">'+eur(bt)+'</b></span>'+(pm>=cur?'<span>Prévu fin '+MOIS[+pm.slice(5,7)-1]+' <b class="'+cls(endB)+'">'+eur(endB)+'</b></span>':''))}
  $('#o-list').innerHTML=LL.length?opRows(LL.slice(0,F.n+PL.length),true,bal)+(PL.length?'<p class="hint">En gris : les récurrentes encore à venir. Touchez-en une pour changer son montant (ce mois-là ou tous les mois).</p>':'')+(L.length>F.n?'<button class="btn ghost loadmore" type="button" data-act="ops-more">Afficher toutes les opérations ('+(L.length-F.n)+' de plus)</button>':''):empty(S.ops.length?'Aucune opération ne correspond à ces filtres.':'Aucune opération pour l’instant. Ajoutez-en une ou importez un relevé.');
}
function rRec(){
  const R=recMonthly(),t=today();
  $('#rc-sum').innerHTML=kpi('Revenus réguliers',eur(R.inc),'par mois','pos','💼')+kpi('Charges fixes',eur(R.fix),R.cred?'dont crédits '+eur(R.cred):'par mois','neg','🏠')+kpi('Reste après charges fixes','<span class="'+cls(R.inc-R.fix)+'">'+sgn(R.inc-R.fix)+'</span>','avant courses, essence, sorties…','brand','⚖️')+kpi('Épargne programmée',eur(R.sav),'par mois vers vos livrets','acc','🐷');
  const groups=[['Revenus',r=>r.type==='rev'],['Charges fixes',r=>r.type==='dep'&&!r.credit],['Crédits',r=>r.type==='dep'&&r.credit],['Virements et épargne',r=>r.type==='vir']];
  const row=r=>{const hz=lastDay(addM(ym(t),13*r.every)),L=occs(r,nextFrom(r),hz),nx=L.find(([,d])=>d>t)||L[0],over=r.end&&!nx;
    let prog='';if(r.credit&&r.end){const c=creditInfo(r);prog='<div class="prog"><div class="bt"><i class="g" style="width:'+(c.tot?c.paid/c.tot*100:0).toFixed(1)+'%"></i></div><small>'+c.paid+' échéance'+(c.paid>1?'s':'')+' payée'+(c.paid>1?'s':'')+' sur '+c.tot+' · reste <b>'+eur(c.restAmt)+'</b> à rembourser · <a href="#credits">détails</a></small></div>'}
    const v=r.type==='rev'?r.amount:-r.amount;
    return '<div class="rrow'+(r.active&&!over?'':' off')+'">'+catIco(r.type==='vir'?'virement':r.cat)+'<div><span class="nm">'+esc(r.label||catName(r.cat))+'</span><small>'+esc(recDesc(r))+' · '+esc(r.type==='vir'?accName(r.acc)+' → '+accName(r.to):accName(r.acc)+' · '+catName(r.cat))+'</small><small>'+(!r.active?'En pause':over?'Terminée':'Prochaine : '+frD(nx[1])+(ramt(r,nx[0])!==r.amount?' ('+eur(ramt(r,nx[0]))+')':''))+'</small>'+ownList(r)+'</div><span class="num '+(r.type==='vir'?'':cls(v))+'">'+(r.type==='vir'?eur(r.amount):sgn(v))+'</span><span class="act"><button class="ib" type="button" data-act="rec-edit" data-id="'+esc(r.id)+'" aria-label="Modifier" title="Modifier">'+ICON_E+'</button><button class="ib" type="button" data-act="rec-del" data-id="'+esc(r.id)+'" aria-label="Supprimer" title="Supprimer">'+ICON_D+'</button></span>'+prog+'</div>'};
  const RD=recDups();$('#rc-dup').innerHTML=RD.length?'<div class="callout warn dupbox">⚠️ <span><b>Récurrentes en double ?</b> '+RD.map(([a,b])=>recLine(a)+' et '+recLine(b)).join(' · ')+'. Supprimez celle en trop (🗑) pour ne pas compter deux fois la même dépense.</span></div>':'';
  $('#rc-list').innerHTML=S.recs.length?groups.map(([g,f])=>{const L=S.recs.filter(f);return L.length?'<h2 class="gh">'+g+'</h2>'+L.map(row).join(''):''}).join(''):empty('Aucune opération récurrente. Ajoutez votre salaire, votre loyer, vos abonnements et vos crédits avec le bouton « + Nouvelle opération récurrente ». Astuce : en créant une opération, cochez « Répéter automatiquement ».');
  $('#rc-up').innerHTML=evRows(recEvents(t,addDays(t,60)),14,'Aucune échéance prévue. Ajoutez vos opérations récurrentes (salaire, loyer, crédits…) avec le bouton « + Nouvelle récurrente ».');
}
function rCredits(){
  const t=today(),L=credits().map(r=>({r,c:creditInfo(r)})),cur=L.filter(x=>!x.c.ended),fin=L.filter(x=>x.c.ended),noEnd=cur.filter(x=>x.c.tot==null);
  const restT=cur.reduce((s,x)=>s+(x.c.restAmt||0),0),paidT=cur.reduce((s,x)=>s+x.c.paidAmt,0),monthT=cur.filter(x=>x.r.active).reduce((s,x)=>s+x.r.amount/x.r.every,0);
  const lastEnd=cur.filter(x=>x.c.last).map(x=>x.c.last).sort().pop()||'';
  $('#cr-sum').innerHTML=cur.length?kpi('Reste à rembourser',eur(restT),noEnd.length?'<span class="neg">sans compter '+noEnd.length+' crédit'+(noEnd.length>1?'s':'')+' sans date de fin</span>':'sur '+cur.length+' crédit'+(cur.length>1?'s':'')+' en cours','neg','🏦')+kpi('Mensualités',eur(monthT),'par mois au total','acc','📆')+kpi('Déjà remboursé',eur(paidT),'sur les crédits en cours','pos','✅')+kpi('Plus aucun crédit',lastEnd?MOIS[+lastEnd.slice(5,7)-1]+' '+lastEnd.slice(0,4):'—',lastEnd?inDur(mDiff(ym(t),ym(lastEnd))):'ajoutez les dates de fin','brand','🎉'):'';
  const card=({r,c})=>{
    const pct=c.tot?Math.round(c.paid/c.tot*100):0,head='<div class="crhead">'+catIco('credits')+'<div class="crname"><b>'+esc(r.label||'Crédit')+'</b><small>'+esc(accName(r.acc))+' · '+esc(recDesc(r))+(r.active?'':' · en pause')+'</small></div><span class="num crm">'+eur(r.amount)+'<small>'+(r.every===1?'par mois':'par échéance')+'</small></span></div>';
    if(c.tot==null)return '<div class="panel crcard">'+head+'<div class="callout warn" style="margin-top:.9rem">Pour savoir combien il reste à payer, indiquez la <b>date de la dernière mensualité</b> (ou le nombre de mensualités). <button class="lnk" type="button" data-act="rec-edit" data-id="'+esc(r.id)+'">Compléter</button></div><p class="hint">Déjà payé depuis la 1re mensualité ('+frD(occDate(r,r.start))+') : <b>'+c.paid+'</b> × '+eur(r.amount)+' = '+eur(c.paidAmt)+'.</p></div>';
    return '<div class="panel crcard">'+head+
      '<div class="crbar" role="img" aria-label="'+pct+' % remboursé"><i style="width:'+(c.tot?c.paid/c.tot*100:0).toFixed(1)+'%"></i></div><p class="crpct"><b>'+pct+' %</b> remboursé · '+c.paid+' mensualité'+(c.paid>1?'s':'')+' payée'+(c.paid>1?'s':'')+' sur '+c.tot+'</p>'+
      '<div class="eq">'+
        (r.capital>0?'<div><span>Montant emprunté</span><b class="num">'+eur(r.capital)+'</b></div>':'')+
        '<div><span>Total à rembourser<small>'+c.tot+' × '+eur(r.amount)+(c.interest!=null&&c.interest>0.5?' · dont environ '+eur0(c.interest)+' d’intérêts et frais':'')+'</small></span><b class="num">'+eur(c.totAmt)+'</b></div>'+
        '<div><span>Déjà remboursé</span><b class="num pos">'+eur(c.paidAmt)+'</b></div>'+
        '<div class="tot"><span>Reste à rembourser<small>'+c.rest+' mensualité'+(c.rest>1?'s':'')+' · dernière le '+frD(c.last)+' ('+inDur(mDiff(ym(t),ym(c.last)))+')</small></span><b class="num neg">'+eur(c.restAmt)+'</b></div>'+
      '</div>'+
      (c.crd!=null&&c.rest>0?'<p class="hint">💡 Pour le rembourser en une fois aujourd’hui, il faudrait environ <b>'+eur0(c.crd)+'</b> (capital restant dû'+(c.annual>0.0005?', taux estimé '+(c.annual*100).toFixed(1).replace('.',',')+' % par an':'')+'). C’est une estimation : votre banque vous donnera le chiffre exact, avec d’éventuels frais.</p>':'')+
      (c.bad?'<p class="hint neg">Le montant emprunté est plus grand que le total des mensualités : vérifiez les chiffres.</p>':'')+
      (r.capital>0?'':'<p class="hint">Ajoutez le <b>montant emprunté</b> pour voir le coût du crédit et ce qu’il faudrait pour le solder. <button class="lnk" type="button" data-act="rec-edit" data-id="'+esc(r.id)+'">Ajouter</button></p>')+
      '<div class="btns" style="margin-top:.6rem"><span class="hint m0" style="flex:1">'+(c.next?'Prochaine mensualité : '+frD(c.next):'')+'</span><button class="btn sm ghost" type="button" data-act="rec-edit" data-id="'+esc(r.id)+'">Modifier</button></div></div>';
  };
  $('#cr-list').innerHTML=cur.length?cur.map(card).join(''):'<div class="panel">'+empty('Aucun crédit en cours. Touchez « + Ajouter un crédit » pour suivre un prêt auto, un prêt perso ou un crédit immobilier.')+'</div>';
  $('#cr-done').innerHTML=fin.length?'<details class="panel"><summary class="lnk" style="display:inline">Crédits terminés ('+fin.length+')</summary>'+fin.map(({r,c})=>'<div class="uprow">'+badge(c.last)+'<span class="otx"><b>'+esc(r.label||'Crédit')+'</b><small>Terminé le '+frD(c.last)+' · '+c.tot+' × '+eur(r.amount)+'</small></span><span class="num">'+eur(c.totAmt)+'</span></div>').join('')+'</details>':'';
}
let BSC=null;  /* les budgets tapés valent pour « tous les mois » ou « seulement ce mois-ci » */
function setBud(c,m,v){const mb=S.prefs.mbud||(S.prefs.mbud={});
  if(BSC&&BSC.v==='month'){const q=mb[m]||(mb[m]={});if(v===(c.budget===undefined?null:c.budget))delete q[c.id];else q[c.id]=v;if(!Object.keys(q).length)delete mb[m]}
  else{c.budget=v;if(mb[m]){delete mb[m][c.id];if(!Object.keys(mb[m]).length)delete mb[m]}}
  if(!Object.keys(mb).length)delete S.prefs.mbud}
function rBudget(){
  const t=today(),cur=ym(t),fut=BM>cur,isCur=BM===cur,P=monthPlan(BM),ms=monthStats(BM),deps=S.cats.filter(c=>c.kind==='dep'),buds=budCats(BM),mn=MOIS[+BM.slice(5,7)-1];
  const own=S.prefs.mbud&&S.prefs.mbud[BM]?Object.keys(S.prefs.mbud[BM]).length:0;if(!BSC||BSC.m!==BM)BSC={m:BM,v:own?'month':'all'};
  $('#bm-label').textContent=mLabel(BM);
  const bud=r2(buds.reduce((s2,c)=>s2+budOf(c,BM),0)),U=c=>Math.max(0,P.by[c.id]?P.by[c.id].s:0)+Math.max(0,P.by[c.id]?P.by[c.id].pl:0);
  const spent=r2(buds.reduce((s2,c)=>s2+Math.max(0,P.by[c.id]?P.by[c.id].s:0),0)),used=r2(buds.reduce((s2,c)=>s2+U(c),0)),planned=r2(used-spent),pe=projBud(BM);
  const dim=+lastDay(BM).slice(8),dleft=isCur?dim-(+t.slice(8))+1:0,sc=Math.max(bud,used)||1;
  const wS=Math.min(spent,bud)/sc*100,wP=Math.max(0,Math.min(planned,bud-spent))/sc*100,pOver=Math.max(0,used-bud)/sc*100;
  const projBox=pe===null?'':'<div class="callout proj"><span class="hint m0">Sur vos comptes fin '+mLabel(BM)+'</span><b class="num '+cls(pe)+'">'+eur(pe)+'</b><span class="hint m0">si vous dépensez tous vos budgets'+(fut?' d’ici là':'')+'</span></div>';
  if(fut)$('#b-sum').innerHTML='<div class="callout info m0" style="margin-bottom:.9rem!important">🔮 <b>Prévision</b> : '+mn+' n’est pas encore arrivé.</div><div class="kpis k3">'+kpi('Rentrées prévues',eur0(P.inP),'récurrentes','pos','💶')+kpi('Dépenses prévues',eur0(P.outP+P.rem),'budgets + récurrentes','neg','🧾')+kpi('Reste prévu',(P.inP-P.outP-P.rem>=0?'+':'')+eur0(P.inP-P.outP-P.rem),'en '+mn,'brand','⚖️')+'</div>'+projBox;
  else $('#b-sum').innerHTML='<div class="ph" style="margin:0"><div><span class="hint" style="margin:0">Dépensé en '+mn+'</span><p class="big md" style="margin:4px 0 0">'+eur(ms.dep)+'</p>'+(P.outP>0.004?'<span class="hint" style="margin:0">+ <b>'+eur(P.outP)+'</b> encore prévus</span>':'')+'</div><div style="text-align:right"><span class="hint" style="margin:0">Budget prévu</span><p class="num" style="font-size:1.5rem;margin:.3rem 0 0">'+(buds.length?eur(bud):'—')+'</p></div></div>'+
   (buds.length?'<div class="meter" role="img" aria-label="'+(bud?Math.round(used/bud*100):100)+' % du budget utilisé ou déjà prévu"><i style="width:'+wS.toFixed(1)+'%;background:var(--brand)"></i><i class="pl" style="width:'+wP.toFixed(1)+'%"></i><i style="width:'+pOver.toFixed(1)+'%;background:var(--neg-fill)"></i></div><p style="margin:0">'+(used<=bud?'Il reste <b class="pos">'+eur(bud-used)+'</b>'+(planned>0.004?' une fois le prévu payé':'')+(isCur&&dleft>0&&bud-used>0.004?', soit environ <b>'+eur((bud-used)/dleft)+'</b> par jour.':'.'):'Budget dépassé de <b class="neg">'+eur(used-bud)+'</b>.')+'</p>':'<p class="hint">Aucun budget. Tapez un montant dans la case de droite de chaque catégorie.</p>')+(isCur?projBox:'');
  $('#b-plan-t').textContent=fut?'Le mois en un coup d’œil':'Combien mettre de côté ?';
  if(fut){const row=(l,v,sub,c)=>'<div><span>'+l+(sub?'<small>'+sub+'</small>':'')+'</span><b class="num '+(c||'')+'">'+sgn(v)+'</b></div>';
    $('#b-plan').innerHTML='<div class="eq">'+row('Rentrées prévues',P.inP,'salaire, aides… (récurrentes)','pos')+row('Dépenses déjà prévues',-P.outP,'loyer, abonnements… (récurrentes)')+row('Budgets des dépenses courantes',-P.rem,'ce qu’il reste dans vos budgets')+'<div class="tot"><span>Reste prévu en '+mn+'</span><b class="num '+cls(P.inP-P.outP-P.rem)+'">'+sgn(P.inP-P.outP-P.rem)+'</b></div></div>'}
  else $('#b-plan').innerHTML=planHTML();
  const head='<div class="seg bscope" role="radiogroup" aria-label="Les budgets tapés valent pour">'+[['all','Tous les mois'],['month','Seulement '+mn]].map(([k,l])=>'<label><input type="radio" name="b-scope" value="'+k+'"'+(BSC.v===k?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div>'+
    (own?'<p class="callout m0" style="margin:.6rem 0!important;font-size:.9rem">📌 '+mLabel(BM)+' a ses propres budgets ('+own+'). <button class="lnk" type="button" data-act="bud-reset">Revenir aux budgets habituels</button></p>':'');
  $('#b-cats').innerHTML=deps.length?head+deps.map(c=>{const x=P.by[c.id]||{s:0,pl:0},sp=Math.max(0,x.s),pp=Math.max(0,x.pl),bu=budOf(c,BM),u=sp+pp,over=bu!==null&&u>bu+0.004,base=bu!==null&&bu>0?Math.max(bu,u):(u||1),w=sp/base*100,w2=pp/base*100;
    const main=fut?eur(bu===null?u:Math.max(bu,u)):eur(sp);
    const sub=fut?(bu===null?(pp>0.004?'prévu · pas de budget':'pas de budget'):over?eur0(u)+' prévus : dépasse de '+eur0(u-bu):bu===0?'budget 0 € 👍':pp>0.004?eur0(pp)+' déjà prévus · budget':'budget'):((pp>0.004?'+ '+eur0(pp)+' prévus · ':'')+(bu===null?'pas de budget':over?'dépassé de '+eur0(u-bu):bu===0?'rien dépensé 👍':'reste '+eur0(bu-u)));
    return '<div class="brow"><button class="nm" type="button" data-act="cat-edit" data-id="'+esc(c.id)+'">'+catIco(c.id,true)+'<span class="t">'+esc(c.name)+(ownBud(c,BM)?' 📌':'')+'</span></button><span class="bt"><i class="'+(over?'':bu!==null?'g':'b')+'" style="width:'+w.toFixed(1)+'%"></i><i class="pl" style="width:'+w2.toFixed(1)+'%"></i></span><button class="bv '+(over?'neg':'')+'" type="button" data-act="filter" data-id="cat:'+esc(c.id)+'|m:'+BM+'" title="Voir les opérations">'+main+'<small>'+sub+'</small></button><input inputmode="decimal" data-bud="'+esc(c.id)+'" value="'+(bu===null?'':fin(bu))+'" placeholder="illimité" aria-label="Budget '+esc(c.name)+' ('+(BSC.v==='month'?'seulement '+mLabel(BM):'tous les mois')+')"></div>'}).join(''):empty('Aucune catégorie de dépenses.');
  const months=[];for(let k=-5;k<=0;k++)months.push(addM(fut?cur:BM,k));const st=months.map(m=>({m,...monthStats(m)}));const mx=Math.max(1,...st.map(x=>Math.max(x.rev,x.dep)));
  $('#b-6m').innerHTML='<div class="bars">'+st.map(x=>'<div><button class="mhead" type="button" data-act="filter" data-id="m:'+x.m+'" title="Voir les opérations du mois"><b>'+mLabel(x.m)+'</b><span class="num '+cls(x.rev-x.dep)+'">'+sgn(x.rev-x.dep)+'</span></button><div class="bar"><span class="bl hint" style="margin:0">Revenus</span><span class="bt"><i class="p" style="width:'+(x.rev/mx*100).toFixed(1)+'%"></i></span><span class="bv">'+eur0(x.rev)+'</span></div><div class="bar"><span class="bl hint" style="margin:0">Dépenses</span><span class="bt"><i style="width:'+(x.dep/mx*100).toFixed(1)+'%"></i></span><span class="bv">'+eur0(x.dep)+'</span></div></div>').join('')+'</div>';
  $('#b-rev').innerHTML=S.cats.filter(c=>c.kind==='rev').map(c=>'<button class="row" type="button" data-act="cat-edit" data-id="'+esc(c.id)+'"><span class="rl">'+catIco(c.id,true)+'<span>'+esc(c.name)+'</span></span><span class="num pos">'+eur(S.ops.filter(o=>o.cat===c.id&&ym(o.date)===BM).reduce((s2,o)=>s2+o.amount,0))+'</span></button>').join('');
}

/* ================= import CSV ================= */
function impGuess(){
  const h=imp.header.map(nl),cols=imp.header.length,body=imp.rows.slice(0,30);
  const find=re=>h.findIndex(x=>re.test(x)&&!/DATE/.test(x));
  let date=h.findIndex(x=>/DATE/.test(x)&&/OPER/.test(x));if(date<0)date=h.findIndex(x=>/DATE/.test(x));
  let label=find(/LIBELL|DESCRI|INTITUL|DETAIL|LABEL|MOTIF|NATURE|OPERATION/);
  const amt=find(/MONTANT|AMOUNT|SOMME|VALEUR EN/),deb=find(/DEBIT/),cre=find(/CREDIT/);
  const score=(i,f)=>body.filter(r=>f(r[i])).length;
  if(date<0){let b=-1;for(let i=0;i<cols;i++){const s=score(i,parseDate);if(s>b){b=s;date=i}}}
  if(label<0){let b=-1;for(let i=0;i<cols;i++){if(i===date)continue;const s=body.reduce((t,r)=>t+(isNaN(parseAmount(r[i]))?String(r[i]||'').length:0),0);if(s>b){b=s;label=i}}}
  let a=amt;if(a<0&&deb<0){let b=-1;for(let i=0;i<cols;i++){if(i===date||i===label)continue;const s=score(i,v=>!isNaN(parseAmount(v)));if(s>b){b=s;a=i}}}
  imp.map={date,label,amt:Math.max(a,0),deb:Math.max(deb,0),cre:Math.max(cre,0),mode:(amt<0&&deb>=0&&cre>=0)?'two':'one',inv:false};
}
async function loadCSV(file){
  if(!file)return;if(file.size>15e6){toast('Fichier trop gros (plus de 15 Mo).');return}
  const buf=await file.arrayBuffer();let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){t=new TextDecoder('windows-1252').decode(buf)}
  t=t.replace(/^﻿/,'');const sep=detectSep(t),rows=parseCSV(t,sep);
  if(rows.length<1){toast('Ce fichier ne contient aucune ligne lisible.');return}
  const cnt=rows.slice(0,40).map(r=>r.filter(c=>c!=='').length),mx=Math.max(...cnt);
  let hi=-1;for(let i=0;i<Math.min(rows.length,40);i++){if(cnt[i]>=Math.max(2,mx-1)&&rows[i].some(c=>/date/i.test(c))&&!rows[i].some(c=>parseDate(c))){hi=i;break}}
  let header,data;
  if(hi>=0){header=rows[hi].map((c,i)=>c||'Colonne '+(i+1));data=rows.slice(hi+1)}
  else{const first=rows.findIndex(r=>r.some(c=>parseDate(c)));data=rows.slice(Math.max(0,first));header=Array.from({length:mx},(_,i)=>'Colonne '+(i+1))}
  const w=Math.max(header.length,...data.slice(0,50).map(r=>r.length));while(header.length<w)header.push('Colonne '+(header.length+1));
  imp={name:file.name,header,rows:data,acc:S.accounts[0]?S.accounts[0].id:''};impGuess();rImport();
}
function impCompute(){
  const M=imp.map,acc=imp.acc,keys=new Set(S.ops.filter(o=>o.acc===acc).map(o=>o.date+'|'+r2(o.amount).toFixed(2)+'|'+nl(o.label).replace(/\s+/g,' ').trim()));
  const gen=S.ops.filter(o=>o.acc===acc&&o.rec),used=new Set();const ok=[],dup=[],recDup=[];let bad=0;
  imp.rows.forEach(r=>{const date=parseDate(r[M.date]);let amount;
    if(M.mode==='two'){const d=parseAmount(r[M.deb]),c=parseAmount(r[M.cre]);amount=!isNaN(d)&&d!==0?-Math.abs(d):(!isNaN(c)?Math.abs(c):NaN)}else amount=parseAmount(r[M.amt]);
    if(M.inv)amount=-amount;const label=String(r[M.label]||'').replace(/\s+/g,' ').trim();
    if(!date||!isFinite(amount)||amount===0){bad++;return}
    const o={date,label:label||'Opération importée',amount:r2(amount)};
    if(keys.has(o.date+'|'+o.amount.toFixed(2)+'|'+nl(o.label))){dup.push(o);return}
    const g=gen.find(x=>!used.has(x.id)&&Math.abs(x.amount-o.amount)<0.005&&Math.abs((Date.parse(x.date)-Date.parse(o.date))/864e5)<=6);
    if(g){used.add(g.id);recDup.push(o);return}ok.push(o)});
  return{ok,dup,recDup,bad};
}
function rImport(){
  const box=$('#imp');
  if(!S.accounts.length){box.innerHTML='<h1>Importer un relevé bancaire</h1><p>Créez d’abord un compte dans <a href="#reglages">Réglages</a>.</p>';return}
  if(!imp){box.innerHTML='<h1 style="margin-bottom:20px">Importer un relevé bancaire</h1><div class="grid2"><div class="panel"><h2 style="margin-bottom:12px">Comment faire</h2><ol class="steps"><li><b>Sur le site de votre banque</b>, ouvrez l’historique des opérations du compte.</li><li>Cherchez <b>Télécharger</b> ou <b>Exporter</b>, choisissez la période et le format <b>CSV</b> (parfois appelé « tableur » ou « Excel CSV »).</li><li>Choisissez le fichier ici. Il est lu sur cet appareil uniquement, rien n’est envoyé.</li><li>Vérifiez l’aperçu : les opérations déjà présentes, y compris celles créées par vos récurrentes, sont ignorées.</li></ol></div><div class="panel drop" id="drop"><h2>Choisir le fichier</h2><label class="btn" for="f-csv">Choisir le fichier CSV</label><input type="file" id="f-csv" accept=".csv,.txt,text/csv" class="vh"><p class="hint">Vous pouvez aussi glisser le fichier dans ce cadre. Formats acceptés : CSV avec ; ou , ou tabulation, dates JJ/MM/AAAA ou AAAA-MM-JJ.</p></div></div>';return}
  if(!S.accounts.some(a=>a.id===imp.acc))imp.acc=S.accounts[0].id;
  const M=imp.map,co=sel=>imp.header.map((h,i)=>'<option value="'+i+'"'+(i===sel?' selected':'')+'>'+esc(h)+'</option>').join('');
  box.innerHTML='<div class="ph"><h1>Vérifier l’import</h1><button class="btn ghost" type="button" data-act="imp-cancel">Changer de fichier</button></div><div class="panel" style="margin-top:16px"><p class="hint" style="margin:0 0 14px">Fichier : <b>'+esc(imp.name)+'</b> · '+imp.rows.length+' lignes lues. Si les colonnes ne sont pas les bonnes, corrigez-les ci-dessous.</p>'+
   '<div class="map"><div class="frow"><label for="m-acc">Importer dans le compte</label><select id="m-acc">'+accOpts(imp.acc)+'</select></div><div class="frow"><label for="m-date">Colonne de la date</label><select id="m-date">'+co(M.date)+'</select></div><div class="frow"><label for="m-label">Colonne du libellé</label><select id="m-label">'+co(M.label)+'</select></div>'+
   '<div class="frow"><label for="m-mode">Le montant est…</label><select id="m-mode"><option value="one"'+(M.mode==='one'?' selected':'')+'>dans une seule colonne (+ et −)</option><option value="two"'+(M.mode==='two'?' selected':'')+'>séparé en Débit et Crédit</option></select></div>'+
   '<div class="frow"'+(M.mode==='one'?'':' hidden')+'><label for="m-amt">Colonne du montant</label><select id="m-amt">'+co(M.amt)+'</select></div><div class="frow"'+(M.mode==='two'?'':' hidden')+'><label for="m-deb">Colonne Débit (sorties)</label><select id="m-deb">'+co(M.deb)+'</select></div><div class="frow"'+(M.mode==='two'?'':' hidden')+'><label for="m-cre">Colonne Crédit (entrées)</label><select id="m-cre">'+co(M.cre)+'</select></div>'+
   '<label class="chk"><input type="checkbox" id="m-inv"'+(M.inv?' checked':'')+'> Inverser les signes (à cocher si vos dépenses apparaissent en bleu ci-dessous)</label></div><div id="imp-prev"></div></div>';
  rImpPrev();
}
function rImpPrev(){
  const R=impCompute(),L=R.ok.slice(0,12),pl=(n,w)=>n+' '+w+(n>1?'s':'');
  $('#imp-prev').innerHTML='<p style="margin:0 0 10px"><b>'+pl(R.ok.length,'opération')+'</b> à importer'+(R.dup.length?' · '+R.dup.length+' déjà présente'+(R.dup.length>1?'s':''):'')+(R.recDup.length?' · '+R.recDup.length+' déjà créée'+(R.recDup.length>1?'s':'')+' par vos récurrentes':'')+(R.bad?' · '+pl(R.bad,'ligne')+' sans date ou montant':'')+(R.dup.length||R.recDup.length||R.bad?' (ignorées)':'')+'</p>'+
   (L.length?'<div class="scroll"><table class="tbl stack"><thead><tr><th>Date</th><th>Libellé</th><th>Catégorie devinée</th><th class="r">Montant</th></tr></thead><tbody>'+L.map(o=>'<tr><td class="nw">'+frD(o.date)+'</td><td>'+esc(o.label)+'</td><td><span class="chip">'+esc(catName(guessCat(o.label,o.amount)))+'</span></td><td class="r num '+cls(o.amount)+'">'+sgn(o.amount)+'</td></tr>').join('')+'</tbody></table></div>'+(R.ok.length>12?'<p class="hint">… et '+(R.ok.length-12)+' autres.</p>':''):'<p class="empty">Rien à importer avec ces réglages. Vérifiez les colonnes choisies.</p>')+
   '<button class="btn" type="button" data-act="imp-go" style="margin-top:14px"'+(R.ok.length?'':' disabled')+'>Importer '+pl(R.ok.length,'opération')+'</button>';
}

/* ================= réglages ================= */
function rReg(){
  const b=balances(today());
  if(!LIBRE)$('#sec-kv').innerHTML='<dt>Identifiant</dt><dd>'+esc(USER)+'</dd><dt>Second code</dt><dd>'+((V.per||PERIOD)>=120?'Aegis, change toutes les heures':'Microsoft Authenticator, change toutes les 30 secondes')+'</dd><dt>Dernier enregistrement</dt><dd>'+esc(fmtAt(V.saved))+'</dd>';
  if(!LIBRE)$('#r-autolock').value=String(S.prefs.autolock||5);
  if(LIBRE){const ni=$('#r-name');if(ni&&document.activeElement!==ni)ni.value=S.prefs.name||'';$('#bk-last').textContent=S.prefs.lastExport?'Dernière sauvegarde téléchargée le '+fmtAt(S.prefs.lastExport)+'.':'Aucune sauvegarde pour l’instant : pensez-y, vos chiffres ne sont que sur cet appareil.'}
  else $('#last-export').textContent=S.prefs.lastExport?'Dernier fichier chiffré téléchargé le '+fmtAt(S.prefs.lastExport)+'.':'Aucun fichier chiffré téléchargé pour l’instant : pensez-y, c’est aussi votre sauvegarde.';
  $('#r-accs').innerHTML=S.accounts.length?S.accounts.map(a=>'<button class="row" type="button" data-act="acc-edit" data-id="'+esc(a.id)+'"><span class="rl">'+accIco(a.type)+'<span><b>'+esc(a.name)+'</b><small>'+TYPES[a.type]+' · solde de départ '+eur(a.initial)+'</small></span></span><span class="num '+(b[a.id]<0?'neg':'')+'">'+eur(b[a.id])+'</span></button>').join(''):empty('Aucun compte.');
  $('#r-cat').innerHTML=catOptsAll('');
  $('#r-rules').innerHTML=S.rules.length?S.rules.map((r,i)=>'<span class="rule"><b>'+esc(r.kw)+'</b> → '+esc(catName(r.cat))+'<button class="ib" type="button" data-act="rule-del" data-id="'+i+'" aria-label="Supprimer la règle '+esc(r.kw)+'" title="Supprimer">×</button></span>').join(''):empty('Aucune règle.');
  $('#inst').hidden=!deferredInstall;
  $('#ver').textContent=(LIBRE?APPN+' · version ':'Version ')+APPV+' · fonctionne aussi sans internet.';syncUi();if(!LIBRE)rSync();
}

function ghHelp(){
  const o=ghOwnerGuess(),tok='https://github.com/settings/personal-access-tokens/new?name=Mes+applis&description=Synchro+Mes+comptes+et+Mes+mots+de+passe&expires_in=366&contents=write'+(o?'&target_name='+encodeURIComponent(o):''),
    repo='https://github.com/new?name=mes-donnees&visibility=private&description=Copies+chiffr%C3%A9es+de+mes+applis';
  return '<details class="ghhelp"><summary class="lnk" style="display:inline">Comment préparer GitHub ? (5 minutes, une seule fois)</summary><ol class="steps" style="margin-top:.8rem;font-size:.95rem">'+
  '<li><b>Créer le dossier privé.</b> <a class="btn sm ghost" href="'+repo+'" target="_blank" rel="noopener">Ouvrir GitHub : nouveau dépôt</a><br>Vérifiez : nom <b>mes-donnees</b>, case <b>Private</b> cochée, et cochez <b>Add a README file</b>. Puis <b>Create repository</b>.</li>'+
  '<li><b>Créer la clé.</b> <a class="btn sm ghost" href="'+tok+'" target="_blank" rel="noopener">Ouvrir GitHub : nouvelle clé</a><br>La page est déjà remplie (nom, durée d’un an, permission <b>Contents : Read and write</b>). Il reste à choisir, dans <b>Repository access</b> : <b>Only select repositories</b> → <b>mes-donnees</b>.</li>'+
  '<li>Touchez <b>Generate token</b>, puis copiez la clé : elle commence par <b>github_pat_</b> et ne s’affiche qu’une fois. Collez-la ici, dans « Activer la synchronisation ».</li>'+
  '<li>Dans un an, GitHub vous préviendra par e-mail avant l’expiration : il suffira de créer une nouvelle clé et de la coller dans « Changer la clé ».</li></ol></details>';
}
function rSync(){
  const box=$('#sync-box');if(!box||!S)return;const c=syncCfg(),loc=syncLocal();
  document.querySelectorAll('.side .syncst').forEach(e=>{e.hidden=!c;if(c&&!e.textContent)e.textContent=syncSt.text||'Synchro activée'});
  if(!c){box.innerHTML='<p class="m0">Vos comptes se mettent à jour <b>tout seuls</b> sur le PC et le téléphone, grâce à un dossier privé de votre GitHub. Seule une copie <b>chiffrée</b> y est envoyée : même GitHub ne peut pas la lire.</p><div class="btns" style="margin:.9rem 0 .4rem"><button class="btn sm" type="button" data-act="sync-setup">Activer la synchronisation</button></div>'+ghHelp();return}
  box.innerHTML='<dl class="kv"><dt>Dépôt GitHub</dt><dd>'+esc(c.owner+'/'+c.repo)+' (privé)</dd><dt>État</dt><dd class="syncst'+(syncSt.kind==='warn'||syncSt.kind==='other'?' warn':'')+'">'+esc(syncSt.text||(loc.at?'Synchronisé le '+fmtAt(new Date(loc.at).toISOString()):'Pas encore synchronisé'))+'</dd></dl>'+
    (syncSt.kind==='other'?'<div class="callout warn" style="margin-top:.8rem">Le coffre sur GitHub ne correspond pas à celui de cet appareil. <button class="lnk" type="button" data-act="sync-resolve">Régler le problème</button></div>':'')+
    '<div class="btns" style="margin-top:.9rem"><button class="btn sm" type="button" data-act="sync-now">Synchroniser maintenant</button><button class="btn sm ghost" type="button" data-act="sync-pair">📱 Ajouter un appareil</button><button class="btn sm ghost" type="button" data-act="sync-setup">Changer la clé</button><button class="btn sm ghost danger" type="button" data-act="sync-off">Arrêter sur cet appareil</button></div>'+
    '<p class="hint">Pour un nouvel appareil : touchez « Ajouter un appareil », puis visez le QR code avec l’appareil photo du nouvel appareil. La synchro se fait à l’ouverture, après chaque modification et toutes les minutes.</p>';
}
function syncForm(){
  const c=syncCfg()||{};
  openModal(c.token?'Changer la clé GitHub':'Activer la synchronisation','<p class="hint m0">Remplissez avec ce que vous avez préparé sur GitHub.</p>'+ghHelp()+
    '<div class="two"><div class="frow"><label for="f-gho">Votre nom GitHub</label><input id="f-gho" autocapitalize="none" autocomplete="off" spellcheck="false" value="'+esc(c.owner||ghOwnerGuess())+'"></div><div class="frow"><label for="f-ghr">Nom du dépôt privé</label><input id="f-ghr" autocapitalize="none" autocomplete="off" spellcheck="false" value="'+esc(c.repo||'mes-donnees')+'"></div></div>'+
    '<div class="frow"><label for="f-ght">Clé d’accès GitHub</label><input id="f-ght" type="password" autocomplete="off" spellcheck="false" placeholder="github_pat_…"></div>'+
    '<p class="hint m0">La clé est rangée dans votre coffre chiffré. Elle ne sert qu’à parler avec GitHub.</p>',
    ()=>{const owner=val('f-gho').trim(),repo=val('f-ghr').trim(),token=val('f-ght').trim()||c.token||'';
      if(!/^[A-Za-z0-9-]{1,39}$/.test(owner))return 'Nom GitHub invalide (lettres, chiffres et tirets).';if(!/^[A-Za-z0-9._-]{1,100}$/.test(repo))return 'Nom de dépôt invalide.';if(token.length<20)return 'Collez la clé d’accès créée sur GitHub (elle commence par github_pat_).';
      asyncOk(async()=>syncConnect({owner,repo,token,path:SYNC_FILE}));return 'busy'},c.token?'Enregistrer':'Activer');
}
async function syncConnect(cfg){
  let rem;try{rem=await readRemote(cfg)}catch(e){return syncMsg(e)}
  if(!rem.missing){let same=false;const rv=rem.v;if(validVault(rv)&&rv.user===V.user){try{await aesDec(dataKey,rv.data,aadFor(V.user));same=true}catch(e){}}if(!same){setTimeout(()=>otherForm(cfg,rem),80);return}}
  S.prefs.sync=cfg;await flush();syncLocalSet({sha:'',dirty:true});rReg();toast('Synchronisation activée ✓');syncSoon(100);
}
function otherForm(cfg,rem){
  OTHER={cfg,rem};const rv=rem.v||{};
  openModal('Un autre coffre est déjà sur GitHub','<p class="m0">Le dépôt <b>'+esc(cfg.owner+'/'+cfg.repo)+'</b> contient déjà un coffre « Mes comptes » qui ne vient pas de cet appareil (identifiant <b>'+esc(rv.user||'?')+'</b>, enregistré le '+esc(fmtAt(rv.saved))+').</p>'+
    '<p class="m0"><b>Le plus courant</b> : utiliser celui de GitHub. Les comptes et opérations de cet appareil y sont <b>ajoutés</b>, rien n’est perdu.</p><div class="frow"><label for="f-opw">Mot de passe de ce coffre (celui de votre autre appareil)</label><input id="f-opw" type="password" autocomplete="current-password"></div>'+
    '<details><summary class="lnk" style="display:inline">Autre choix : remplacer le coffre de GitHub par celui d’ici</summary><p class="hint">Vos autres appareils devront ensuite être reconnectés avec « Ajouter un appareil ».</p><button class="btn sm ghost danger" type="button" data-act="sync-overwrite">Remplacer celui de GitHub</button></details>',
    ()=>{asyncOk(async()=>{if(!validVault(rv))return 'Ce fichier n’est pas un coffre « Mes comptes » : utilisez plutôt « Remplacer celui de GitHub ».';let raw;try{raw=await unwrapDek(val('f-opw'),rv.pw,aadFor(rv.user))}catch(e){return 'Mot de passe incorrect.'}return adoptRemote(cfg,rem,raw)});return 'busy'},'Utiliser celui de GitHub');
}
async function pairForm(){
  let link;try{link=await pairLink()}catch(e){toast('Impossible de créer le lien.');return}PAIRLINK=link;
  openModal('📱 Ajouter un appareil','<ol class="steps"><li>Sur le nouvel appareil, ouvrez l’<b>appareil photo</b> et visez ce QR code.</li><li>Touchez le lien qui apparaît : l’appli s’ouvre.</li><li>Tapez votre <b>mot de passe</b>, puis le <b>code</b> de votre appli de codes. C’est tout !</li></ol><div class="qr qrbig">'+qrSvg(link,'L')+'</div>'+
    '<div class="btns" style="justify-content:center"><button class="btn sm ghost" type="button" data-act="pair-copy">Copier le lien</button>'+(navigator.share?'<button class="btn sm ghost" type="button" data-act="pair-share">Envoyer le lien</button>':'')+'</div>'+
    '<div class="callout warn">Avec ce QR code <b>et</b> votre mot de passe, on peut ouvrir votre coffre : ne le montrez à personne d’autre.</div>',()=>{},'Fermer',false,true);
}
/* ================= formulaires ================= */
function repFields(r){
  const mode=r&&r.end?'date':(r&&r.credit?'count':'none');
  return '<div class="two"><div class="frow"><label for="f-every">Fréquence</label><select id="f-every">'+[[1,'Tous les mois'],[3,'Tous les 3 mois'],[6,'Tous les 6 mois'],[12,'Tous les ans']].map(([v,l])=>'<option value="'+v+'"'+((r&&r.every||1)===v?' selected':'')+'>'+l+'</option>').join('')+'</select></div>'+
    '<div class="frow"><label for="f-endm">Jusqu’à quand ?</label><select id="f-endm"><option value="none"'+(mode==='none'?' selected':'')+'>Sans date de fin</option><option value="count"'+(mode==='count'?' selected':'')+'>Un nombre de fois</option><option value="date"'+(mode==='date'?' selected':'')+'>Jusqu’à une date</option></select></div></div>'+
    '<div class="frow" id="r-endn"'+(mode==='count'?'':' hidden')+'><label for="f-endn">Nombre d’échéances (en comptant la première)</label><input id="f-endn" inputmode="numeric" placeholder="ex. 48"></div>'+
    '<div class="frow" id="r-endd"'+(mode==='date'?'':' hidden')+'><label for="f-endd">Date de la dernière échéance</label><input id="f-endd" type="date" value="'+(r&&r.end?esc(occDate(r,r.end)):'')+'"></div>'+
    '<label class="chk" id="r-credit"'+(r&&r.type&&r.type!=='dep'?' hidden':'')+'><input type="checkbox" id="f-credit"'+(r&&r.credit?' checked':'')+'> C’est le remboursement d’un crédit (prêt auto, prêt perso, crédit immobilier…)</label>'+
    '<div class="frow" id="r-cap"'+(r&&r.credit?'':' hidden')+'><label for="f-capital">Montant emprunté (facultatif)</label><input id="f-capital" inputmode="decimal" autocomplete="off" placeholder="ex. 8 000" value="'+(r&&r.capital?esc(fin(r.capital)):'')+'"><p class="hint m0">Ce que la banque vous a prêté au départ. Sert à calculer le coût du crédit et ce qu’il faudrait pour le rembourser en avance.</p></div>';
}
function readRep(startM,type){
  const every=+val('f-every')||1,mode=val('f-endm');let end='';
  if(mode==='count'){const n=parseInt(val('f-endn'),10);if(!(n>=1&&n<=600))return 'Indiquez le nombre d’échéances (ex. 48).';end=addM(startM,(n-1)*every)}
  else if(mode==='date'){const d=val('f-endd');if(!okd(d))return 'Choisissez la date de la dernière échéance.';end=ym(d);if(end<startM)return 'La dernière échéance doit être après la première.'}
  const credit=type==='dep'&&checked('f-credit'),cs=val('f-capital').trim(),capital=credit&&cs?parseAmount(cs):0;
  if(credit&&cs&&!(capital>0))return 'Montant emprunté : tapez un nombre (ex. 8 000), ou laissez vide.';
  return{every,end,credit,capital:capital>0?r2(capital):0};
}
const typeSeg=t=>'<div class="seg" role="radiogroup" aria-label="Type d’opération">'+[['dep','Dépense'],['rev','Revenu'],['vir','Virement entre mes comptes']].map(([k,l])=>'<label><input type="radio" name="f-type" value="'+k+'"'+(k===t?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div>';
function baseFields(t,f,dateLabel){
  return '<div class="two"><div class="frow"><label for="f-amt">Montant (€)</label><input id="f-amt" inputmode="decimal" autocomplete="off" placeholder="ex. 45,90" value="'+esc(f.amt)+'"></div><div class="frow"><label for="f-date">'+dateLabel+'</label><input id="f-date" type="date" value="'+esc(f.date)+'"></div></div>'+
    '<div class="frow"><label for="f-label">Libellé</label><input id="f-label" maxlength="120" placeholder="ex. Courses Carrefour" value="'+esc(f.label)+'"></div>'+
    '<div class="frow" id="r-fcat"'+(t==='vir'?' hidden':'')+'><label for="f-cat">Catégorie</label><select id="f-cat">'+catOpts(t==='vir'?'dep':t,f.cat)+'</select></div>'+
    '<div class="two"><div class="frow"><label for="f-acc" id="l-acc">'+(t==='vir'?'Depuis le compte':'Compte')+'</label><select id="f-acc">'+accOpts(f.acc)+'</select></div><div class="frow" id="r-acc2"'+(t==='vir'?'':' hidden')+'><label for="f-acc2">Vers le compte</label><select id="f-acc2">'+accOpts(f.to)+'</select></div></div>';
}
function readBase(zero){
  const t=(document.querySelector('[name=f-type]:checked')||{}).value||'dep',amt=parseAmount(val('f-amt')),date=val('f-date'),label=val('f-label').trim(),acc=val('f-acc'),to=val('f-acc2'),cat=val('f-cat');
  if(zero?!(amt>=0)||val('f-amt').trim()==='':!(amt>0))return zero?'Indiquez un montant (0 si rien pour l’instant).':'Indiquez un montant supérieur à 0 (ex. 45,90).';if(!okd(date))return 'Choisissez une date.';if(t==='vir'&&to===acc)return 'Choisissez deux comptes différents pour un virement.';
  return{t,amt:r2(amt),date,label,acc,to,cat};
}
function needAcc(){if(S.accounts.length)return true;toast('Créez d’abord un compte (onglet Réglages).');location.hash='#reglages';return false}
function removeOp(id){const o=S.ops.find(x=>x.id===id);if(!o)return;S.ops=S.ops.filter(x=>x.id!==id&&!(o.link&&x.link===o.link))}
function opForm(id,preset){
  if(!needAcc())return;
  let o=id?S.ops.find(x=>x.id===id):null,t='dep',f={amt:'',date:today(),label:'',cat:'courses',acc:S.accounts[0].id,to:(S.accounts[1]||S.accounts[0]).id,note:''};
  if(o){const p=o.link?S.ops.find(x=>x.link===o.link&&x.id!==o.id):null;
    if(p){const from=o.amount<0?o:p,to=o.amount<0?p:o;t='vir';f={amt:fin(Math.abs(o.amount)),date:o.date,label:from.label,cat:'virement',acc:from.acc,to:to.acc,note:from.note||''}}
    else{t=o.amount<0?'dep':'rev';f={amt:fin(Math.abs(o.amount)),date:o.date,label:o.label,cat:o.cat,acc:o.acc,to:f.to,note:o.note||''}}}
  if(!o&&preset){if(preset.acc&&S.accounts.some(a=>a.id===preset.acc))f.acc=preset.acc;if(preset.future)f.date=addDays(today(),1);
    if(preset.t)t=preset.t;if(preset.amt)f.amt=preset.amt;if(preset.label)f.label=preset.label;if(preset.date&&okd(preset.date))f.date=preset.date;if(preset.cat&&CM[preset.cat])f.cat=preset.cat;else if(t==='rev'){const c=S.cats.find(x=>x.kind==='rev');if(c)f.cat=c.id}}
  const rec=o&&o.rec?S.recs.find(r=>r.id===o.rec):null;
  openModal(o?'Modifier l’opération':(preset&&preset.future?'Prévoir une dépense':'Nouvelle opération'),
    (rec?'<div class="callout" style="margin:0">Cette opération vient de la récurrente « '+esc(rec.label||catName(rec.cat))+' ». Les changements ici ne concernent que cette fois-ci. <button class="lnk" type="button" data-act="rec-edit" data-id="'+esc(rec.id)+'">Modifier toutes les prochaines</button></div>':'')+
    typeSeg(t)+baseFields(t,f,'Date')+'<p class="callout info mnote" id="h-fut"'+(f.date>today()?'':' hidden')+'>📌 <b>Opération prévue</b> : la date est dans le futur. Elle compte dès maintenant dans la prévision de son compte, et entrera dans le solde le jour venu.</p><div class="frow"><label for="f-note">Note (facultatif)</label><input id="f-note" maxlength="200" value="'+esc(f.note)+'"></div>'+
    (o?'<button type="button" class="btn sm ghost danger" data-act="op-del" data-id="'+esc(o.id)+'" style="justify-self:start">Supprimer cette opération</button>':'')+
    (o?'':'<label class="chk"><input type="checkbox" id="f-rep"> Répéter automatiquement (salaire, loyer, abonnement, crédit…)</label><div class="repbox" id="r-rep" hidden>'+repFields(null)+'</div>'),
  ()=>{
    const B=readBase();if(typeof B==='string')return B;const note=val('f-note').trim(),rep=!o&&checked('f-rep');let R=null;
    if(rep){R=readRep(ym(B.date),B.t);if(typeof R==='string')return R}
    const again='Touchez « '+$('#mok').textContent+' » pour enregistrer quand même.';
    if(!o&&rep){const w=recDupCheck('rf|'+B.t+'|'+B.acc+'|'+B.amt+'|'+B.date,{id:'',type:B.t,acc:B.acc,to:B.to||'',amount:B.amt,day:+B.date.slice(8),every:R.every,end:R.end,label:B.label||catName(B.cat)},again);if(w)return w}
    else if(!o&&B.t!=='vir'){const w=dupCheck('of|'+B.acc+'|'+B.amt+'|'+B.date+'|'+B.t,{acc:B.acc,amount:B.t==='dep'?-B.amt:B.amt,date:B.date,label:B.label||catName(B.cat)},again);if(w)return w}
    commit(rep?'Opération récurrente créée':(o?'Opération modifiée':'Opération ajoutée'),()=>{
      if(rep){const r={id:uid(),label:B.label||(B.t==='vir'?'':catName(B.cat)),amount:B.amt,type:B.t,cat:B.t==='vir'?'virement':B.cat,acc:B.acc,to:B.t==='vir'?B.to:'',day:+B.date.slice(8),every:R.every,start:ym(B.date),end:R.end,credit:R.credit,done:'',active:true};S.recs.push(r);runRecurring();if(note){const g=S.ops.find(x=>x.id==='r-'+r.id+'-'+r.start||x.id==='r-'+r.id+'-'+r.start+'-a');if(g)g.note=note}return}
      if(o)removeOp(o.id);
      if(B.t==='vir'){const link=uid(),a={id:uid(),date:B.date,label:B.label||'Virement vers '+accName(B.to),amount:-B.amt,acc:B.acc,cat:'virement',link},b2={id:uid(),date:B.date,label:B.label||'Virement depuis '+accName(B.acc),amount:B.amt,acc:B.to,cat:'virement',link};if(o&&o.rec){a.rec=o.rec;b2.rec=o.rec}if(note)a.note=note;S.ops.push(a,b2)}
      else{const x={id:o&&!o.link?o.id:uid(),date:B.date,label:B.label||catName(B.cat),amount:B.t==='dep'?-B.amt:B.amt,acc:B.acc,cat:B.cat};if(o&&o.rec&&!o.link)x.rec=o.rec;if(note)x.note=note;S.ops.push(x)}
    });
  });
}
/* ---- saisie rapide : montant, puis une catégorie = c'est enregistré ---- */
function qaPrefs(){try{return JSON.parse(lsGet(PFX+'qa')||'{}')||{}}catch(e){return{}}}
function topCats(kind,n){const since=addDays(today(),-120),cnt={};S.ops.forEach(o=>{if(o.date>=since&&kindOf(o.cat)===kind)cnt[o.cat]=(cnt[o.cat]||0)+1});
  return S.cats.filter(c=>c.kind===kind).map((c,i)=>({c,k:(cnt[c.id]||0)*100-i})).sort((a,b)=>b.k-a.k).slice(0,n).map(x=>x.c)}
function qaCats(kind){const L=topCats(kind,7),rest=S.cats.filter(c=>c.kind===kind&&!L.includes(c));
  return L.map(c=>'<label class="qcat"><input type="radio" name="q-cat" value="'+esc(c.id)+'"><span>'+catIco(c.id)+'<b>'+esc(c.name)+'</b></span></label>').join('')+
    (rest.length?'<label class="qcat qmore"><select id="q-other" aria-label="Autre catégorie"><option value="">Autre…</option>'+rest.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select><span aria-hidden="true"><span class="bub">⋯</span><b>Autre…</b></span></label>':'')}
function quickAdd(){
  if(!needAcc())return;const P=qaPrefs(),t=P.t==='rev'?'rev':'dep',acc=S.accounts.some(a=>a.id===P.acc)?P.acc:mainAcc(),td=today(),yd=addDays(td,-1);
  openModal('Nouvelle opération',
    '<div class="seg qtype" role="radiogroup" aria-label="Type">'+[['dep','Dépense'],['rev','Rentrée d’argent']].map(([k,l])=>'<label><input type="radio" name="q-type" value="'+k+'"'+(k===t?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div>'+
    '<label class="qamt"><span class="vh">Montant en euros</span><input id="q-amt" inputmode="decimal" autocomplete="off" placeholder="0,00" size="6" aria-describedby="q-hint"><span class="qeur" aria-hidden="true">€</span></label>'+
    '<p class="hint m0 qhint" id="q-hint">Tapez le montant, puis touchez une catégorie : c’est enregistré.</p>'+
    '<div class="qcats" id="q-cats" role="radiogroup" aria-label="Catégorie">'+qaCats(t)+'</div>'+
    '<div class="qrow"><div class="pills" role="radiogroup" aria-label="Date">'+[[td,'Aujourd’hui'],[yd,'Hier']].map(([d,l],i)=>'<label><input type="radio" name="q-day" value="'+d+'"'+(i===0?' checked':'')+'><span>'+l+'</span></label>').join('')+'<input type="radio" name="q-day" value="other" class="vh" tabindex="-1" aria-hidden="true"><input type="date" id="q-date" class="qdate" value="'+td+'" aria-label="Autre date"></div>'+
    (S.accounts.length>1?'<div class="pills" role="radiogroup" aria-label="Compte">'+S.accounts.map(a=>'<label><input type="radio" name="q-acc" value="'+esc(a.id)+'"'+(a.id===acc?' checked':'')+'><span>'+esc(a.name)+'</span></label>').join('')+'</div>':'')+'</div>'+
    '<input id="q-label" maxlength="120" placeholder="Magasin ou note (facultatif)" aria-label="Libellé (facultatif)">'+
    '<div class="qlinks"><button class="lnk" type="button" data-act="qa-more">Plus d’options (répéter, virement…)</button></div>',
    ()=>qaSave(),'Ajouter');
  setTimeout(()=>{const a=$('#q-amt');if(a)a.focus()},60);
}
function qaRead(){const tx=val('q-amt').trim(),amt=parseAmount(tx),t=(document.querySelector('[name=q-type]:checked')||{}).value||'dep',
  cat=(document.querySelector('[name=q-cat]:checked')||{}).value||val('q-other'),dd=(document.querySelector('[name=q-day]:checked')||{}).value,date=dd==='other'?val('q-date'):dd,
  acc=(document.querySelector('[name=q-acc]:checked')||{}).value||mainAcc();return{tx,amt,t,cat,date,acc,label:val('q-label').trim()}}
function qaSave(){const q=qaRead();
  if(!(q.amt>0)){const a=$('#q-amt');if(a){a.focus();a.classList.remove('shake');void a.offsetWidth;a.classList.add('shake')}return 'Tapez d’abord le montant (ex. 12,50).'}
  if(!q.cat)return 'Touchez une catégorie.';if(!okd(q.date))return 'Choisissez une date.';
  lsSet(PFX+'qa',JSON.stringify({t:q.t,acc:q.acc}));
  const x={id:uid(),date:q.date,label:q.label||catName(q.cat),amount:q.t==='dep'?-r2(q.amt):r2(q.amt),acc:q.acc,cat:q.cat};
  {const w=dupCheck('qa|'+x.acc+'|'+x.amount+'|'+x.date,x,'Touchez « Ajouter » pour l’ajouter quand même.');if(w)return w}
  commit((q.t==='dep'?'Dépense':'Rentrée')+' ajoutée : '+eur(q.amt)+' · '+catName(q.cat),()=>{S.ops.push(x)});
}
function recForm(id,preset){
  if(!needAcc())return;closeModal();
  const r=id?S.recs.find(x=>x.id===id):null,t=r?r.type:'dep',isCr=r?r.credit:!!(preset&&preset.credit);
  const f=r?{amt:fin(r.amount),date:occDate(r,r.start),label:r.label,cat:r.cat,acc:r.acc,to:r.to||(S.accounts[1]||S.accounts[0]).id}:{amt:'',date:today(),label:'',cat:isCr&&CM.credits?'credits':'logement',acc:(S.accounts.find(a=>a.type==='courant')||S.accounts[0]).id,to:(S.accounts[1]||S.accounts[0]).id};
  openModal(r?(isCr?'Modifier le crédit':'Modifier l’opération récurrente'):(isCr?'Nouveau crédit':'Nouvelle opération récurrente'),
    (isCr?'<p class="callout info mnote">💡 Crédit commencé il y a longtemps ? Mettez la date de la <b>toute première mensualité</b> : l’appli compte ce qui est déjà remboursé, sans ajouter d’anciennes opérations.</p>':'')+
    typeSeg(t)+baseFields(t,f,isCr?'Première mensualité':'Première échéance')+'<div class="repbox">'+repFields(r||{type:t,credit:isCr})+'</div>'+
    (r?'<label class="chk"><input type="checkbox" id="f-active"'+(r.active?' checked':'')+'> Active (décochez pour la mettre en pause)</label><p class="hint" style="margin:0">Les changements s’appliquent aux prochaines échéances ; les opérations déjà passées ne bougent pas.</p>':'<label class="chk" id="r-back" hidden><input type="checkbox" id="f-back"> Créer aussi les opérations des échéances déjà passées</label><p class="hint" id="h-back" style="margin:0" hidden>Laissez décoché si ces opérations sont déjà dans votre historique (saisies ou importées).</p>'),
  ()=>{
    const B=readBase(true);if(typeof B==='string')return B;const start=ym(B.date),R=readRep(start,B.t);if(typeof R==='string')return R;
    if(!r){const w=recDupCheck('rf|'+B.t+'|'+B.acc+'|'+B.amt+'|'+B.date,{id:'',type:B.t,acc:B.acc,to:B.to||'',amount:B.amt,day:+B.date.slice(8),every:R.every,end:R.end,label:B.label||catName(B.cat)},'Touchez « '+$('#mok').textContent+' » pour la créer quand même.');if(w)return w}
    commit(r?'Opération récurrente modifiée':'Opération récurrente créée',()=>{
      const x={id:r?r.id:uid(),label:B.label||(B.t==='vir'?'':catName(B.cat)),amount:B.amt,type:B.t,cat:B.t==='vir'?'virement':B.cat,acc:B.acc,to:B.t==='vir'?B.to:'',day:+B.date.slice(8),every:R.every,start,end:R.end,credit:R.credit,done:r?r.done:'',active:r?checked('f-active'):true};if(R.credit&&R.capital>0)x.capital=R.capital;
      if(r&&start<r.start){const P=occs(x,x.start,today()).filter(([m])=>m<r.start);if(P.length){const lm=P[P.length-1][0];if(!x.done||lm>x.done)x.done=lm}}
      if(!r&&B.date<today()&&!checked('f-back')){const L=occs(x,x.start,today());if(L.length)x.done=L[L.length-1][0]}
      if(r)S.recs[S.recs.findIndex(y=>y.id===r.id)]=x;else S.recs.push(x);
      runRecurring();
    });
  });
  updBack();
}
function updBack(){const rb=$('#r-back');if(!rb)return;const past=val('f-date')&&val('f-date')<today();rb.hidden=!past;$('#h-back').hidden=!past}
function ownList(r){const cur=ym(today()),L=Object.keys(r.over||{}).filter(m=>m>=cur).sort();return L.length?'<small>📌 '+L.slice(0,4).map(m=>MOIS[+m.slice(5,7)-1]+(m.slice(0,4)!==cur.slice(0,4)?' '+m.slice(0,4):'')+' : '+eur0(r.over[m])).join(' · ')+(L.length>4?'…':'')+'</small>':''}
function recMonthForm(id,m){
  const r=S.recs.find(x=>x.id===id);if(!r||!okm(m))return;const own=!!(r.over&&Object.prototype.hasOwnProperty.call(r.over,m)),d=occDate(r,m);
  openModal(recLabel(r)+' · '+mLabel(m),
    '<p class="m0">Prévue le <b>'+frD(d)+'</b>. Montant habituel : <b>'+eur(r.amount)+'</b>.</p>'+
    '<div class="frow"><label for="f-amt">Montant pour '+mLabel(m)+' (€)</label><input id="f-amt" inputmode="decimal" autocomplete="off" value="'+esc(fin(ramt(r,m)))+'"><p class="hint m0">0 = rien ce mois-là (ex. pas de pellets en été).</p></div>'+
    '<div class="frow"><span class="lab">Ce montant vaut pour :</span><div class="seg" role="radiogroup" aria-label="Pour quels mois ?">'+[['month','Seulement '+mLabel(m)],['all','Tous les mois']].map(([k,l])=>'<label><input type="radio" name="rx-scope" value="'+k+'"'+(k==='month'?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div></div>'+
    (own?'<button class="btn sm ghost" type="button" data-act="rec-month-reset" data-id="'+esc(r.id)+'" data-m="'+m+'" style="justify-self:start">Remettre le montant habituel ('+eur0(r.amount)+')</button>':'')+
    '<button class="lnk" type="button" data-act="rec-edit" data-id="'+esc(r.id)+'" style="justify-self:start">Modifier la date, la catégorie ou le nom…</button>',
    ()=>{const tx=val('f-amt').trim(),a=parseAmount(tx);if(tx===''||!(a>=0))return 'Indiquez un montant (0 si rien ce mois-là).';const sc=(document.querySelector('[name=rx-scope]:checked')||{}).value||'month',A=r2(a);
      commit(sc==='month'?'Montant de '+mLabel(m)+' enregistré':'Montant habituel enregistré',()=>{const x=S.recs.find(y=>y.id===id);if(!x)return;x.over=x.over||{};if(sc==='all'){x.amount=A;delete x.over[m]}else if(A===x.amount)delete x.over[m];else x.over[m]=A;if(!Object.keys(x.over).length)delete x.over;runRecurring()})});
}
function accForm(id){
  const a=id?S.accounts.find(x=>x.id===id):null,n=a?S.ops.filter(o=>o.acc===a.id).length:0;
  openModal(a?'Modifier le compte':'Nouveau compte',
    '<div class="frow"><label for="f-an">Nom du compte</label><input id="f-an" maxlength="60" placeholder="ex. Compte courant Crédit Agricole" value="'+(a?esc(a.name):'')+'"></div>'+
    '<div class="frow"><label for="f-at">Type</label><select id="f-at">'+Object.entries(TYPES).map(([k,l])=>'<option value="'+k+'"'+(a&&a.type===k?' selected':'')+'>'+l+'</option>').join('')+'</select></div>'+
    '<div class="frow"><label for="f-ai">Solde de départ (€)</label><input id="f-ai" inputmode="decimal" placeholder="ex. 1250,00 (mettre - devant si à découvert)" value="'+(a?fin(a.initial):'')+'"><p class="hint" style="margin:0">L’argent présent sur ce compte au moment où vous commencez à le suivre, avant la première opération enregistrée ici.</p></div>'+
    (a?'<button type="button" class="btn sm ghost danger" data-act="acc-del" data-id="'+esc(a.id)+'" style="justify-self:start">Supprimer ce compte'+(n?' et ses '+n+' opérations':'')+'</button>':''),
  ()=>{const name=val('f-an').trim(),type=val('f-at'),ini=val('f-ai').trim()===''?0:parseAmount(val('f-ai'));
    if(!name)return 'Donnez un nom au compte.';if(!isFinite(ini))return 'Le solde de départ doit être un nombre (ex. 1250,00).';
    commit(a?'Compte modifié':'Compte ajouté',()=>{if(a)Object.assign(S.accounts.find(x=>x.id===a.id),{name,type,initial:r2(ini)});else S.accounts.push({id:uid(),name,type,initial:r2(ini)})})});
}
function catForm(id){
  const c=id?S.cats.find(x=>x.id===id):null,prot=c&&PROTECT.includes(c.id);
  openModal(c?'Modifier la catégorie':'Nouvelle catégorie',
    '<div class="frow"><label for="f-cn">Nom</label><input id="f-cn" maxlength="40" value="'+(c?esc(c.name):'')+'" placeholder="ex. Animaux"></div>'+
    '<div class="frow"><label for="f-ck">Type</label><select id="f-ck"'+(prot?' disabled':'')+'><option value="dep"'+(c&&c.kind==='dep'?' selected':'')+'>Dépense</option><option value="rev"'+(c&&c.kind==='rev'?' selected':'')+'>Revenu</option>'+(c&&c.kind==='int'?'<option value="int" selected>Mouvement interne</option>':'')+'</select></div>'+
    '<div class="frow"><label for="f-cb">Budget habituel par mois (€, dépenses)</label><input id="f-cb" inputmode="decimal" placeholder="illimité" value="'+(c&&c.budget!==null&&c.budget!==undefined?fin(c.budget):'')+'"><p class="hint m0">Vide = pas de limite · 0 = rien à dépenser.</p></div>'+
    (c&&!prot?'<button type="button" class="btn sm ghost danger" data-act="cat-del" data-id="'+esc(c.id)+'" style="justify-self:start">Supprimer cette catégorie</button>':''),
  ()=>{const name=val('f-cn').trim(),kind=prot?c.kind:val('f-ck'),bs=val('f-cb').trim(),bu=bs===''?null:parseAmount(bs);
    if(!name)return 'Donnez un nom à la catégorie.';if(bu!==null&&!(bu>=0))return 'Le budget doit être un nombre positif (ou vide).';const B=kind==='dep'&&bu!==null?r2(bu):null;
    commit(c?'Catégorie modifiée':'Catégorie ajoutée',()=>{if(c)Object.assign(S.cats.find(x=>x.id===c.id),{name,kind,budget:B});else S.cats.push({id:'c'+uid(),name,kind,budget:B})})});
}
/* ----- sécurité depuis les réglages ----- */
function pwForm(){
  openModal('Changer le mot de passe','<div class="frow"><label for="f-old">Mot de passe actuel</label><input id="f-old" type="password" autocomplete="current-password"></div><div class="frow"><label for="f-new">Nouveau mot de passe</label><input id="f-new" type="password" autocomplete="new-password"></div><div class="frow"><label for="f-new2">Confirmer le nouveau</label><input id="f-new2" type="password" autocomplete="new-password"></div><p class="hint" style="margin:0">Au moins 10 caractères. '+(syncCfg()?'Avec la synchronisation, le nouveau mot de passe servira aussi sur vos autres appareils, dès leur prochain déverrouillage.':'Sur vos autres appareils, l’ancien mot de passe restera valable jusqu’à ce que vous y importiez un nouveau fichier chiffré.')+'</p>',
  ()=>{const o=val('f-old'),n=val('f-new'),n2=val('f-new2');if(n.length<10)return 'Le nouveau mot de passe doit faire au moins 10 caractères.';if(pwScore(n,USER)<2)return 'Nouveau mot de passe trop facile à deviner.';if(n!==n2)return 'Les deux nouveaux mots de passe ne sont pas identiques.';
    asyncOk(async()=>{let raw;try{raw=await unwrapDek(o,V.pw,aadFor(V.user))}catch(e){return 'Mot de passe actuel incorrect.'}V.pw=await wrapDek(n,PW_ITER,raw,aadFor(V.user));raw.fill(0);V.sec=Date.now();await saveVault();markDirty();toast('Mot de passe changé.')});return 'busy'},'Changer');
}
let NS=null;
let NSper=PERIOD;
const mfBox=per=>{const b32=b32enc(NS);return '<div class="callout"><ol class="gsteps">'+authSteps(per)+'</ol></div><div class="qr">'+qrSvg(otpUri(b32,USER,per))+'</div><details><summary class="lnk" style="display:inline">Saisie manuelle</summary><div class="secret" style="margin-top:8px">'+esc(b32.match(/.{1,4}/g).join(' '))+'</div><p class="hint">TOTP · SHA1 · 6 chiffres · période '+per+' secondes</p></details><div class="frow"><label for="f-code">Code affiché par '+appName(per)+'</label><input id="f-code" class="code" inputmode="numeric" maxlength="7" autocomplete="one-time-code"></div>'};
function mfaForm(){
  NS=rand(20);NSper=V.per||PERIOD;
  openModal('Changer d’appli de code','<p class="hint" style="margin:0">Choisissez l’appli, scannez le QR code, puis tapez le code affiché. L’ancien code ne marchera plus.</p>'+perSeg('f-per',NSper)+'<div id="mf-box" class="mbody">'+mfBox(NSper)+'</div>',
  ()=>{asyncOk(async()=>{if(!(await totpOk(NS,val('f-code'),NSper)))return 'Code incorrect.';V.mfa=await aesEnc(dataKey,NS,aadFor(V.user));V.per=NSper;NS.fill(0);NS=null;V.sec=Date.now();await saveVault();markDirty();rReg();toast('Nouvelle appli de code enregistrée : '+appName(V.per)+'.')});return 'busy'},'Valider');
}
function rcForm(){
  openModal('Nouveau code de secours','<p class="hint" style="margin:0">L’ancien code de secours ne marchera plus. Confirmez avec votre mot de passe.</p><div class="frow"><label for="f-old">Mot de passe</label><input id="f-old" type="password" autocomplete="current-password"></div>',
  ()=>{asyncOk(async()=>{let raw;try{raw=await unwrapDek(val('f-old'),V.pw,aadFor(V.user))}catch(e){return 'Mot de passe incorrect.'}const rc=b32enc(rand(20));V.rc=await wrapDek(rc,RC_ITER,raw,aadFor(V.user));raw.fill(0);V.sec=Date.now();await saveVault();markDirty();
    setTimeout(()=>openModal('Votre nouveau code de secours','<div class="secret big">'+esc(fmtRc(rc))+'</div><div class="callout warn">Recopiez-le sur papier et rangez-le. Il remplace l’ancien.</div>',()=>{},'C’est noté'),50)});return 'busy'},'Générer');
}
function asyncOk(fn){const b=$('#mok');b.disabled=true;const old=b.textContent;b.textContent='Patientez…';fn().then(r=>{if(typeof r==='string'){$('#merr').textContent=r;b.disabled=false;b.textContent=old}else closeModal()}).catch(e=>{$('#merr').textContent='Erreur : '+(e&&e.message||e);b.disabled=false;b.textContent=old})}
async function exportVault(){
  if(LIBRE){await flush();S.prefs.lastExport=new Date().toISOString();await flush();download('mon-budget-sauvegarde-'+today()+'.json',JSON.stringify({app:'mon-budget',format:'comptes',v:2,exported:new Date().toISOString(),data:S}),'application/json');toast('Sauvegarde téléchargée (dossier Téléchargements). Gardez-la en lieu sûr.');rReg();return}
  await flush();S.prefs.lastExport=new Date().toISOString();await flush();
  download('mes-comptes-chiffre-'+today()+'.json',JSON.stringify(V),'application/json');toast('Fichier chiffré téléchargé (dossier Téléchargements).');rReg();
}
async function importVaultIn(file){
  if(LIBRE){let N;try{N=await readBackup(file)}catch(e){toast(e.message);return}
    ask('Reprendre cette sauvegarde ?','Elle contient '+N.ops.length+' opération'+(N.ops.length>1?'s':'')+' et '+N.accounts.length+' compte'+(N.accounts.length>1?'s':'')+'. Elle va remplacer tout ce qui est dans l’appli sur cet appareil.','Remplacer',()=>commit('Sauvegarde reprise',()=>{S=N;runRecurring()}));return}
  let v;try{v=JSON.parse(await file.text());if(!validVault(v))throw 0}catch(e){toast('Ce fichier n’est pas un fichier chiffré de « Mes comptes ».');return}
  let other=null;if(v.user===V.user){try{const d=await aesDec(dataKey,v.data,aadFor(v.user));other=norm(JSON.parse(td.decode(d)))}catch(e){other=null}}
  openModal('Importer ce fichier chiffré ?','<p style="margin:0">Fichier enregistré le <b>'+esc(fmtAt(v.saved))+'</b> pour l’identifiant <b>'+esc(v.user)+'</b>.</p>'+
    (other?'<div class="seg" role="radiogroup"><label><input type="radio" name="f-imode" value="replace" checked><span>Remplacer les données d’ici</span></label><label><input type="radio" name="f-imode" value="merge"><span>Ajouter ce qui manque</span></label></div><p class="hint" style="margin:0"><b>Remplacer</b> : cet appareil devient identique au fichier. <b>Ajouter ce qui manque</b> : garde tout ce qui est ici et ajoute les comptes, opérations et récurrentes du fichier qui n’y sont pas (les suppressions faites sur l’autre appareil ne sont pas reprises).</p>':'<p class="hint" style="margin:0">Les données de cet appareil seront <b>remplacées</b> par celles du fichier. Vous devrez ensuite vous connecter avec l’identifiant, le mot de passe et le code de l’appareil d’origine.</p>'),
  ()=>{const m=other?(document.querySelector('[name=f-imode]:checked')||{}).value:'replace';
    if(m==='merge'){commit('Données fusionnées',()=>{
      const add=(k,key)=>{const have=new Set(S[k].map(key));other[k].forEach(x=>{if(!have.has(key(x)))S[k].push(x)})};
      add('accounts',x=>x.id);add('cats',x=>x.id);add('ops',x=>x.id);add('recs',x=>x.id);add('rules',x=>x.kw+'|'+x.cat);
      other.recs.forEach(r=>{const l=S.recs.find(x=>x.id===r.id);if(l&&r.done>l.done)l.done=r.done})});return}
    Store.set('vault',v).then(()=>{V=v;lsSet('mc-lastuser',v.user);syncLocalSet({sha:'',dirty:true});clearDom();gLogin('Fichier importé. Connectez-vous.')});
  },'Importer');
}
function opsCSV(){const rows=[['Date','Libellé','Montant','Catégorie','Compte','Note']].concat([...S.ops].sort(byDateDesc).map(o=>[frD(o.date),o.label,r2(o.amount).toFixed(2).replace('.',','),catName(o.cat),accName(o.acc),o.note||'']));return '﻿'+rows.map(r=>r.map(c=>{c=String(c);if(/^[=+\-@]/.test(c)&&isNaN(parseAmount(c)))c="'"+c;return /[;"\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c}).join(';')).join('\r\n')}

/* ================= événements ================= */
const A={
  'op-new':()=>{setMore(false);quickAdd()},
  'qa-more':()=>{const q=qaRead();closeModal();opForm(null,{t:q.t,amt:q.amt>0?fin(q.amt):'',cat:q.cat,label:q.label,date:q.date,acc:q.acc})},'op-edit':id=>opForm(id),'op-del':id=>{if(!$('#modal').hidden)closeModal();commit('Opération supprimée',()=>removeOp(id))},
  'theme':()=>{if(window.UI)UI.set({theme:UI.dark()?'light':'dark'})},
  'more':()=>setMore(!!$('#more')?.hidden),
  'ops-more':()=>{F.n=1e9;rOpsList()},
  'o-acc':id=>{F.acc=id||'';F.dup=false;rOps()},
  'dup-show':()=>{F.dup=true;rOpsList();window.scrollTo(0,0)},'dup-hide':()=>{F.dup=false;rOps()},
  'notdup':key=>commit('C’est noté : ce n’est pas un doublon',()=>{S.prefs.notDup=[...(S.prefs.notDup||[]),key].slice(-500)}),
  'acc-fc':id=>accFcForm(id),
  'op-plan':id=>{if(!$('#modal').hidden)closeModal();opForm(null,{acc:id||'',future:true})},
  'hacc':id=>{HACC=id||null;rHist()},
  'filter':id=>{if(!$('#modal').hidden)closeModal();Object.assign(F,{acc:'',cat:'',m:'',q:'',n:100});String(id||'').split('|').forEach(p=>{const i=p.indexOf(':');if(i>0){const k=p.slice(0,i);if(k in F)F[k]=p.slice(i+1)}});if(view()==='operations')rOps();else location.hash='#operations'},
  'rec-new':()=>recForm(),'credit-new':()=>recForm(null,{credit:true}),'rec-edit':id=>{closeModal();recForm(id)},'rec-month':(id,el)=>recMonthForm(id,el.dataset.m),
  'rec-month-reset':(id,el)=>{const m=el.dataset.m;closeModal();commit('Montant habituel remis pour '+mLabel(m),()=>{const x=S.recs.find(y=>y.id===id);if(x&&x.over){delete x.over[m];if(!Object.keys(x.over).length)delete x.over}})},
  'rec-del':id=>{const r=S.recs.find(x=>x.id===id);if(!r)return;ask('Supprimer « '+esc(r.label||catName(r.cat))+' » ?','Les prochaines échéances ne seront plus créées. Les opérations déjà passées restent dans votre historique.','Supprimer',()=>commit('Opération récurrente supprimée',()=>{S.recs=S.recs.filter(x=>x.id!==id)}))},
  'acc-new':()=>accForm(),'acc-edit':id=>accForm(id),
  'acc-del':id=>{const a=S.accounts.find(x=>x.id===id);if(!a)return;const n=S.ops.filter(o=>o.acc===id).length;closeModal();ask('Supprimer « '+esc(a.name)+' » ?','Le compte'+(n?' et ses <b>'+n+' opérations</b>':'')+' seront supprimés, ainsi que ses opérations récurrentes. Vous pourrez annuler juste après.','Supprimer',()=>commit('Compte supprimé',()=>{S.accounts=S.accounts.filter(x=>x.id!==id);S.ops=S.ops.filter(o=>o.acc!==id);S.recs=S.recs.filter(r=>r.acc!==id&&r.to!==id)}))},
  'cat-new':()=>catForm(),'cat-edit':id=>catForm(id),
  'cat-del':id=>{const c=S.cats.find(x=>x.id===id);if(!c)return;const n=S.ops.filter(o=>o.cat===id).length,to=c.kind==='rev'?'autres_rev':'divers';closeModal();ask('Supprimer « '+esc(c.name)+' » ?',n?'Ses '+n+' opérations iront dans « '+esc(catName(to))+' ».':'Aucune opération n’utilise cette catégorie.','Supprimer',()=>commit('Catégorie supprimée',()=>{S.ops.forEach(o=>{if(o.cat===id)o.cat=to});S.recs.forEach(r=>{if(r.cat===id)r.cat=to});S.cats=S.cats.filter(x=>x.id!==id);S.rules=S.rules.filter(r=>r.cat!==id);if(S.prefs.mbud){Object.keys(S.prefs.mbud).forEach(m=>{delete S.prefs.mbud[m][id];if(!Object.keys(S.prefs.mbud[m]).length)delete S.prefs.mbud[m]});if(!Object.keys(S.prefs.mbud).length)delete S.prefs.mbud}}))},
  'bud-reset':()=>{const m=BM;commit('Budgets habituels remis pour '+mLabel(m),()=>{if(S.prefs.mbud){delete S.prefs.mbud[m];if(!Object.keys(S.prefs.mbud).length)delete S.prefs.mbud}BSC=null})},
  'bm-prev':()=>{BM=addM(BM,-1);rBudget()},'bm-next':()=>{BM=addM(BM,1);rBudget()},
  'imp-cancel':()=>{imp=null;rImport()},
  'imp-go':()=>{const R=impCompute(),acc=imp.acc;if(!R.ok.length)return;commit(R.ok.length+' opération'+(R.ok.length>1?'s importées':' importée'),()=>{R.ok.forEach(o=>S.ops.push({id:uid(),date:o.date,label:o.label,amount:o.amount,acc,cat:guessCat(o.label,o.amount)}))});imp=null;Object.assign(F,{acc,cat:'',m:'',q:'',n:100});location.hash='#operations'},
  'rule-add':()=>{const kw=val('r-kw').trim(),cat=val('r-cat');if(!kw){$('#r-kw').focus();return}commit('Règle ajoutée',()=>{S.rules.unshift({kw:nl(kw),cat})});$('#r-kw').value=''},
  'rule-del':id=>commit('Règle supprimée',()=>{S.rules.splice(+id,1)}),
  'rules-apply':()=>{const ch=[];S.ops.forEach(o=>{if(o.cat==='divers'||o.cat==='autres_rev'){const c=ruleCat(o.label);if(c&&c!==o.cat)ch.push([o.id,c])}});if(!ch.length){toast('Aucune opération « Divers » ne correspond aux règles.');return}commit(ch.length+' opération'+(ch.length>1?'s rangées':' rangée'),()=>{const m=Object.fromEntries(ch);S.ops.forEach(o=>{if(m[o.id])o.cat=m[o.id]})})},
  'pw-change':()=>pwForm(),'mfa-reset':()=>mfaForm(),'rc-new':()=>rcForm(),
  'vault-export':()=>exportVault(),
  'sync-setup':()=>syncForm(),'sync-now':()=>{syncNow().then(()=>{if(S)rSync()})},'sync-pair':()=>pairForm(),
  'sync-off':()=>ask('Arrêter la synchronisation sur cet appareil ?','Cet appareil ne recevra plus les modifications des autres, et ne leur enverra plus les siennes. Rien n’est effacé, ni ici ni sur GitHub.','Arrêter',()=>{delete S.prefs.sync;save();try{localStorage.removeItem(SYNC_LS)}catch(e){}setSync('','');rReg();toast('Synchronisation arrêtée sur cet appareil.')}),
  'sync-resolve':async()=>{const c=syncCfg();if(!c)return;try{const rem=await readRemote(c);otherForm(c,rem)}catch(e){toast(syncMsg(e))}},
  'sync-overwrite':async()=>{if(!OTHER)return;const {cfg,rem}=OTHER;try{S.prefs.sync=cfg;await flush();const sha=await writeRemote(cfg,V,rem.sha||null);if(!sha){toast('Le coffre sur GitHub vient de changer : réessayez.');return}syncLocalSet({sha,dirty:false,at:Date.now()});OTHER=null;closeModal();setSync('ok','Synchronisé à '+hm(new Date()));rReg();toast('Le coffre de GitHub est maintenant celui de cet appareil.')}catch(e){toast(syncMsg(e))}},
  'pair-copy':async()=>{try{await navigator.clipboard.writeText(PAIRLINK);toast('Lien copié : collez-le dans un message à vous-même.')}catch(e){toast('Copie impossible sur cet appareil.')}},
  'pair-share':async()=>{try{await navigator.share({title:'Mes comptes : ajouter un appareil',url:PAIRLINK})}catch(e){}},
  'exp-csv':()=>ask('Exporter en clair ?','Le fichier CSV n’est <b>pas chiffré</b> : toute personne qui y a accès peut lire vos opérations. Continuer ?','Exporter',()=>download('operations-'+today()+'.csv',opsCSV(),'text/csv;charset=utf-8')),
  'wipe':()=>ask('Vider mes données ?',LIBRE?'Comptes, opérations, récurrentes et budgets de cet appareil seront remis à zéro. Téléchargez une sauvegarde avant si vous voulez pouvoir revenir en arrière.':'Comptes, opérations, récurrentes et réglages seront remis à zéro. Votre identifiant, mot de passe et code restent les mêmes.','Vider',()=>commit('Données vidées',()=>{const p=S.prefs,g=S.gone||{};S=blank();S.prefs=p;S.gone=g})),
  'destroy':()=>ask('Supprimer l’appli de cet appareil ?','Tout sera effacé de cet appareil, y compris votre accès. Sans fichier chiffré de sauvegarde, vos données seront perdues définitivement.','Tout supprimer',async()=>{await Store.del('vault');try{localStorage.removeItem('mc-lastuser');localStorage.removeItem('mc-guard');localStorage.removeItem(SYNC_LS)}catch(e){}if(window.UI)UI.clear();clearDom();V=null;gWelcome()}),
  'lock':()=>lock(),
  'install':()=>doInstall(),
  'm-close':()=>closeModal()
};
document.getElementById('app').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled||!S)return;const f=A[b.dataset.act];if(f){e.preventDefault();f(b.dataset.id,b)}});
$('#mform').addEventListener('submit',e=>{e.preventDefault();if(!mOk)return;const r=mOk();if(r==='busy')return;if(typeof r==='string'){$('#merr').textContent=r;return}closeModal()});
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('#modal').hidden)closeModal();else if($('#more')&&!$('#more').hidden){setMore(false);$('#more-btn')?.focus()}});
$('#more')?.addEventListener('click',e=>{if(e.target.id==='more'||e.target.closest('a'))setMore(false)});
$('#skip')?.addEventListener('click',()=>$('#main')?.focus());
addEventListener('ui-change',()=>{updTheme();if(S){syncUi();drawHist()}});
if(window.matchMedia)matchMedia('(prefers-color-scheme: dark)').addEventListener('change',updTheme);
$('#tundo').addEventListener('click',()=>{const f=undoFn;$('#toast').hidden=true;undoFn=null;if(f)f()});
$('#mbody').addEventListener('change',e=>{
  const id=e.target.id;
  if(e.target.name==='q-type'){$('#q-cats').innerHTML=qaCats(e.target.value);return}
  if(e.target.name==='q-cat'||id==='q-other'){if(id==='q-other'&&!e.target.value)return;if(id==='q-other')document.querySelectorAll('[name=q-cat]').forEach(r=>r.checked=false);const r=qaSave();if(typeof r==='string')$('#merr').textContent=r;else if(!$('#modal').hidden)closeModal();return}
  if(id==='q-date'){const o=document.querySelector('[name=q-day][value=other]');if(o)o.checked=true;return}
  if(e.target.name==='f-type'){const t=e.target.value;$('#r-fcat').hidden=t==='vir';$('#r-acc2').hidden=t!=='vir';$('#l-acc').textContent=t==='vir'?'Depuis le compte':'Compte';if(t!=='vir')$('#f-cat').innerHTML=catOpts(t,t==='rev'?'salaire':(checked('f-credit')?'credits':'courses'));const rc=$('#r-credit');if(rc)rc.hidden=t!=='dep'}
  else if(id==='f-rep')$('#r-rep').hidden=!e.target.checked;
  else if(id==='f-endm'){$('#r-endn').hidden=e.target.value!=='count';$('#r-endd').hidden=e.target.value!=='date'}
  if(id==='f-credit'){const rc=$('#r-cap');if(rc)rc.hidden=!e.target.checked}
  if(id==='f-credit'&&e.target.checked){if(CM.credits)$('#f-cat').value='credits';if(val('f-endm')==='none'){$('#f-endm').value='count';$('#r-endn').hidden=false;$('#r-endd').hidden=true}}
  else if(id==='f-date'){updBack();const hf=$('#h-fut');if(hf)hf.hidden=!(val('f-date')>today())}
  else if(e.target.name==='f-per'&&NS){NSper=+e.target.value;$('#mf-box').innerHTML=mfBox(NSper)}
});
let qT=null;
$('#o-q').addEventListener('input',e=>{F.q=e.target.value;F.n=100;clearTimeout(qT);qT=setTimeout(rOpsList,150)});
['o-acc','o-cat','o-m'].forEach(id=>$('#'+id).addEventListener('change',e=>{F[id.slice(2)]=e.target.value;F.n=100;rOpsList()}));
document.getElementById('app').addEventListener('change',async e=>{
  const el=e.target;if(!S)return;
  if(el.name==='ui-theme'){UI.set({theme:el.value});toast('Couleurs : '+({auto:'automatiques',light:'mode clair',dark:'mode sombre'})[el.value]);return}
  if(el.name==='ui-size'){UI.set({size:el.value});toast('Taille du texte : '+({n:'normale',l:'grande',xl:'très grande'})[el.value]);return}
  if(el.dataset&&el.dataset.bud!==undefined){const c=S.cats.find(x=>x.id===el.dataset.bud),tx=el.value.trim(),v=tx===''?null:parseAmount(tx);if(c&&(v===null||v>=0)){setBud(c,BM,v===null?null:r2(v));save()}else if(c)toast('Budget : tapez un nombre (ex. 300 ou 0), ou laissez vide.');refocus(rBudget)}
  else if(el.name==='b-scope'){BSC={m:BM,v:el.value};refocus(rBudget)}
  else if(el.id==='r-name'){S.prefs.name=el.value.trim().slice(0,40);save();toast('Prénom enregistré')}
  else if(el.id==='r-autolock'){S.prefs.autolock=+el.value;save();toast('Verrouillage automatique : '+el.value+' min')}
  else if(el.id==='f-csv'){await loadCSV(el.files[0]);el.value=''}
  else if(el.id==='f-vault'||el.id==='f-vault2'){const f=el.files[0];el.value='';if(f)importVaultIn(f)}
  else if(el.id==='f-legacy'){const f=el.files[0];el.value='';if(!f)return;try{const o=JSON.parse(await f.text());if(!o||!Array.isArray(o.accounts))throw 0;const s2=norm(o);s2.prefs=S.prefs;ask('Reprendre cette sauvegarde ?','Elle contient '+s2.accounts.length+' compte(s), '+s2.ops.length+' opération(s) et '+s2.recs.length+' récurrente(s). Vos données actuelles seront remplacées.','Reprendre',()=>commit('Sauvegarde reprise',()=>{S=s2}))}catch(x){toast('Ce fichier n’est pas une sauvegarde de l’ancienne appli.')}}
  else if(imp&&el.id&&el.id.startsWith('m-')){const M=imp.map;if(el.id==='m-acc')imp.acc=el.value;else if(el.id==='m-mode'){M.mode=el.value;rImport();return}else if(el.id==='m-inv')M.inv=el.checked;else M[{'m-date':'date','m-label':'label','m-amt':'amt','m-deb':'deb','m-cre':'cre'}[el.id]]=+el.value;rImpPrev()}
});
document.addEventListener('dragover',e=>{const d=e.target.closest&&e.target.closest('#drop');if(d){e.preventDefault();d.classList.add('over')}});
document.addEventListener('dragleave',e=>{const d=e.target.closest&&e.target.closest('#drop');if(d)d.classList.remove('over')});
document.addEventListener('drop',e=>{const d=e.target.closest&&e.target.closest('#drop');if(d&&S){e.preventDefault();d.classList.remove('over');loadCSV(e.dataTransfer.files[0])}});
addEventListener('hashchange',()=>{setMore(false);if(S){render();scrollTo(0,0)}});
let lastDay_=today();
function tick(){if(!S)return;const t=today(),changed=t!==lastDay_;if(changed){lastDay_=t;BM=ym(t)}if(runRecurring()){save();toast('Nouvelles opérations récurrentes ajoutées');refocus(render)}else if(changed)refocus(render)}
setInterval(tick,30*60*1000);
addEventListener('pagehide',()=>{if(pendingSave){clearTimeout(pendingSave);pendingSave=null;flush()}});

/* ================= démarrage ================= */
/* ---- mode libre (Mon budget) : pas de coffre, données en clair sur l'appareil ---- */
async function readBackup(file){
  if(!file)throw new Error('Aucun fichier.');if(file.size>30e6)throw new Error('Ce fichier est trop gros pour être une sauvegarde.');
  let j;try{j=JSON.parse(await file.text())}catch(e){throw new Error('Ce fichier n’est pas une sauvegarde de Mon budget.')}
  if(validVault(j)||(j&&j.kdf))throw new Error('Ce fichier est un fichier chiffré de « Mes comptes » : il ne peut pas être repris ici.');
  try{return libreData(j)}catch(e){throw new Error('Ce fichier n’est pas une sauvegarde de Mon budget.')}
}
function libreData(j){const d=j&&j.app==='mon-budget'&&j.data?j.data:j;if(!d||!Array.isArray(d.accounts)||!Array.isArray(d.ops))throw new Error('format');return Array.isArray(d.fixes)||d.accounts.some(a=>a&&a.start!==undefined)?fromV1(d):norm(d)}
/* reprise des données de Mon budget 1.x (avant qu'il utilise le moteur de Mes comptes) */
function fromV1(o){
  const s=blank(),num=x=>{const v=+x;return isFinite(v)?v:0},str=x=>x==null?'':String(x),t=today();
  s.prefs.name=str(o.name).trim().slice(0,40);s.prefs.lastExport=okd(o.lastExport)?o.lastExport:'';
  const MAP={courses:'courses',logement:'logement',factures:'factures',transport:'transport',sorties:'loisirs',shopping:'shopping',sante:'sante',abonnements:'abos',autres:'divers',salaire:'salaire',aides:'aides',autresrev:'autres_rev'};
  const cid=id=>MAP[id]||id,v1=!(+o.v>=2),bud=b=>b===null||b===undefined||b===''||!isFinite(+b)||+b<0||(v1&&+b===0)?null:r2(+b);
  const cats=[];(Array.isArray(o.cats)?o.cats:[]).forEach(c=>{if(!c||!c.id||!['dep','rev'].includes(c.kind))return;const id=cid(str(c.id));if(cats.some(x=>x.id===id))return;cats.push({id,name:str(c.name)||'Catégorie',kind:c.kind,budget:c.kind==='dep'?bud(c.budget):null,...(c.ico?{ico:str(c.ico).slice(0,8)}:{})})});
  if(cats.length){s.cats=cats;s.cats.push(clone(DEF_CATS.find(c=>c.id==='virement')))}
  const acc=(Array.isArray(o.accounts)?o.accounts:[]).filter(a=>a&&a.id);
  s.accounts=acc.map((a,i)=>{const since=okd(a.since)?a.since:'1970-01-01',before=(o.ops||[]).filter(x=>x&&x.acc===a.id&&okd(x.date)&&x.date<since).reduce((t2,x)=>t2+num(x.amount),0);
    return{id:str(a.id),name:str(a.name)||'Compte',type:i===0?'courant':(/livret|épargne|epargne|ldd|pel|assurance/i.test(a.name||'')?'livret':'autre'),initial:r2(num(a.start)-before)}});
  if(!s.accounts.length)throw new Error('compte');const a0=s.accounts[0].id,ids=new Set(s.accounts.map(a=>a.id));
  s.ops=(o.ops||[]).filter(x=>x&&x.id&&okd(x.date)&&num(x.amount)).map(x=>{const r={id:str(x.id),date:x.date,label:str(x.label),amount:r2(num(x.amount)),acc:ids.has(x.acc)?x.acc:a0,cat:cid(str(x.cat))||(num(x.amount)<0?'divers':'autres_rev')};if(x.fix)r.rec=str(x.fix);return r});
  s.recs=(o.fixes||[]).filter(f=>f&&f.id&&okd(f.from)).map(f=>{const r={id:str(f.id),label:str(f.label),amount:Math.abs(r2(num(f.amount))),type:f.type==='rev'?'rev':'dep',cat:cid(str(f.cat)),acc:ids.has(f.acc)?f.acc:a0,to:'',day:Math.min(31,Math.max(1,parseInt(f.day,10)||+f.from.slice(8))),every:1,start:ym(f.from),end:'',credit:false,done:okm(f.last)?f.last:'',active:f.active!==false};
    if(+f.from.slice(8)>r.day&&!r.done)r.start=addM(r.start,1);const ov={};Object.keys(f.over||{}).forEach(m=>{if(okm(m)&&isFinite(+f.over[m])&&+f.over[m]>=0)ov[m]=r2(+f.over[m])});if(Object.keys(ov).length)r.over=ov;return r});
  const mb={};Object.keys(o.mbud||{}).forEach(m=>{if(!okm(m))return;const q={};Object.keys(o.mbud[m]||{}).forEach(k=>{q[cid(k)]=bud(o.mbud[m][k])});if(Object.keys(q).length)mb[m]=q});if(Object.keys(mb).length)s.prefs.mbud=mb;
  const now=Date.now();Object.keys(o.skip||{}).forEach(k=>{const m=/^f-(.+)-(\d{4}-\d{2})$/.exec(k);if(m)s.gone['ops:r-'+m[1]+'-'+m[2]]=now});
  return norm(s);
}
function gLibre(){
  showGate(head('Bienvenue 🌱','Notez vos dépenses et vos rentrées d’argent, suivez vos comptes et votre budget. Trois petites questions pour commencer :')+
    '<form id="g-form" class="frow" style="gap:12px" novalidate><div class="frow"><label for="g-name">Votre prénom (facultatif)</label><input id="g-name" maxlength="40" autocomplete="given-name"></div>'+
    '<div class="frow"><label for="g-acc">Nom de votre compte</label><input id="g-acc" maxlength="40" value="Compte courant"></div>'+
    '<div class="frow"><label for="g-bal">Combien y a-t-il sur ce compte aujourd’hui ? (€)</label><input id="g-bal" inputmode="decimal" autocomplete="off" placeholder="ex. 1 250,40"><p class="hint" style="margin:0">Regardez votre appli bancaire. Mettez un « - » devant si le compte est à découvert.</p></div>'+
    '<p class="err" id="g-err"></p><button class="btn wide" type="submit" id="g-go">C’est parti</button></form>'+
    '<div class="callout info"><p class="m0" style="font-size:.92rem">🔒 Vos chiffres restent <b>uniquement sur cet appareil</b> : rien n’est envoyé sur internet. Pas de mot de passe : c’est le code de votre téléphone qui protège l’appli.</p></div>'+
    '<div class="gfoot"><label class="lnk" for="g-bk">J’ai une sauvegarde à reprendre</label><input type="file" id="g-bk" accept=".json,application/json" class="vh"></div>');
  G.querySelector('#g-form').onsubmit=async e=>{e.preventDefault();const acc=val('g-acc').trim().slice(0,40),bs=val('g-bal').trim(),bal=bs?parseAmount(bs):0;
    if(!acc)return gErr('Donnez un nom à votre compte (ex. Compte courant).');if(!isFinite(bal))return gErr('Montant : tapez un nombre, par exemple 1 250,40.');
    S=blank();S.prefs.name=val('g-name').trim().slice(0,40);S.accounts[0].name=acc;S.accounts[0].initial=r2(bal);
    try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(x){}
    location.hash='#accueil';await flush();enterApp();setTimeout(()=>toast('C’est prêt ! Touchez « + » pour noter une dépense.'),300)};
}
async function bootLibre(){
  let d=null;try{d=await Store.get('libre')}catch(e){}
  if(d&&d.data){S=norm(d.data);enterApp();return}
  const old=lsGet('mb-data');
  if(old){try{S=libreData(JSON.parse(old));await flush();lsSet('mb-v1-sauvegarde',old);try{localStorage.removeItem('mb-data')}catch(e){}enterApp();setTimeout(()=>toast('Vos chiffres de Mon budget ont été repris ✓'),500);return}catch(e){S=null}}
  gLibre();
}
async function boot(){
  if(LIBRE){if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});return bootLibre()}
  if(!window.crypto||!crypto.subtle){showGate(head('Navigateur non compatible','Ouvrez cette appli dans Chrome, Edge ou Firefox récent, depuis son adresse https.'));return}
  if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('sw.js').then(reg=>{reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)toast('Nouvelle version prête : elle s’appliquera à la prochaine ouverture.')})})}).catch(()=>{})}
  PAIR=readPair();if(location.hash.startsWith('#lien='))history.replaceState(null,'',location.pathname+location.search);
  const v=await Store.get('vault');
  if(validVault(v)){V=v;gLogin()}else if(PAIR)gPair();else gWelcome();
}
boot();
}
