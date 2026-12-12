/* Mon budget — appli de budget simple.
   Tout reste sur l'appareil (stockage du navigateur) : rien n'est envoyé sur internet, pas de compte, pas de mot de passe. */
'use strict';
{
const APPV='1.4.0',KEY='mb-data';
/* ================= outils ================= */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const r2=n=>Math.round((+n||0)*100)/100;
const NF=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}),NF0=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const eur=n=>{const v=r2(n);return (v<0?'−':'')+NF.format(Math.abs(v))};
const eur0=n=>NF0.format(Math.round(Math.abs(n)||0));
const sgn=n=>{const v=r2(n);return (v>0?'+':v<0?'−':'')+NF.format(Math.abs(v))};
const fin=n=>String(r2(n)).replace('.',',');
const cls=n=>r2(n)<0?'neg':'';
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const ym=d=>d.slice(0,7);
const addM=(m,k)=>{let y=+m.slice(0,4),mo=+m.slice(5,7)-1+k;y+=Math.floor(mo/12);mo=((mo%12)+12)%12;return y+'-'+pad(mo+1)};
const lastDay=m=>m+'-'+pad(new Date(+m.slice(0,4),+m.slice(5,7),0).getDate());
const occDate=(day,m)=>m+'-'+pad(Math.min(day,+lastDay(m).slice(8)));
const okd=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);
const okm=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const mLabel=m=>MOIS[+m.slice(5,7)-1]+' '+m.slice(0,4);
const frD=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
function dayLabel(d){const t=today();if(d===t)return 'Aujourd’hui';if(d===iso(new Date(Date.now()-864e5)))return 'Hier';if(d===iso(new Date(Date.now()+864e5)))return 'Demain';const x=new Date(d+'T12:00');return JOURS[x.getDay()]+' '+(+d.slice(8))+' '+MOIS[x.getMonth()]+(d.slice(0,4)!==t.slice(0,4)?' '+d.slice(0,4):'')}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function parseAmount(s){s=String(s??'').replace(/[\s  €]/g,'');if(s.includes(',')&&s.includes('.'))s=s.replace(/\./g,'');s=s.replace(',','.').replace('−','-');if(!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s))return NaN;return parseFloat(s)}
const val=id=>{const e=document.getElementById(id);return e?e.value:''};
const checked=id=>{const e=document.getElementById(id);return !!(e&&e.checked)};
const radio=n=>(document.querySelector('[name="'+n+'"]:checked')||{}).value||'';
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}

/* ================= données ================= */
const DEF_CATS=[['courses','Courses','🛒','dep'],['logement','Logement','🏠','dep'],['factures','Factures et énergie','💡','dep'],['transport','Transport et essence','🚗','dep'],['sorties','Restaurants et sorties','🍽️','dep'],['shopping','Vêtements et shopping','🛍️','dep'],['sante','Santé','💊','dep'],['abonnements','Abonnements','📺','dep'],['cadeaux','Cadeaux','🎁','dep'],['maison','Maison et déco','🪴','dep'],['chauffage','Chauffage (pellets, fioul…)','🔥','dep'],['autres','Autres dépenses','💸','dep'],['salaire','Salaire','💼','rev'],['aides','Aides et remboursements','🤝','rev'],['autresrev','Autres revenus','💶','rev']];
const KEEP=['autres','autresrev'];
const EMOJIS=['🛒','🏠','💡','🔥','🪵','🚗','⛽','🚆','🍽️','☕','🍷','🛍️','💊','🏥','📺','📱','🎁','🪴','🐾','👶','🧸','🎓','✈️','🏋️','💇','🎮','🧾','🐷','💸','💼','🤝','💶'];
let D=null,CM={},SM='',FC='',Q='',FK='op';
function blank(){return{app:'mon-budget',v:2,name:'',accounts:[],cats:DEF_CATS.map(([id,name,ico,kind])=>({id,name,ico,kind,budget:null})),ops:[],fixes:[],skip:{},mbud:{},lastExport:''}}
const budVal=(v,old)=>v===null||v===undefined||v===''||!Number.isFinite(+v)||+v<0||(old&&+v===0)?null:r2(v);
const str=(s,n)=>String(s??'').trim().slice(0,n);
function cleanOver(x){const r={};if(x&&typeof x==='object')Object.keys(x).filter(okm).slice(0,600).forEach(m=>{const v=+x[m];if(Number.isFinite(v)&&v>=0&&v<=1e8)r[m]=r2(v)});return r}
/* montant d'un « Chaque mois » pour un mois donné (peut être changé pour un seul mois) */
const amtOf=(f,m)=>f.over&&Object.prototype.hasOwnProperty.call(f.over,m)?f.over[m]:f.amount;
function norm(x){
  if(!x||typeof x!=='object'||!Array.isArray(x.accounts)||!Array.isArray(x.ops))throw new Error('format');
  const o=blank();o.name=str(x.name,40);o.lastExport=okd(x.lastExport)?x.lastExport:'';
  o.accounts=x.accounts.filter(a=>a&&a.id&&Number.isFinite(+a.start)).map(a=>({id:str(a.id,40),name:str(a.name,40)||'Compte',start:r2(a.start),since:okd(a.since)?a.since:'1970-01-01'}));
  if(!o.accounts.length)throw new Error('compte');
  const v1=!(+x.v>=2);  /* version 1 : un budget à 0 voulait dire « pas de limite » */
  if(Array.isArray(x.cats)&&x.cats.length){o.cats=x.cats.filter(c=>c&&c.id&&(c.kind==='dep'||c.kind==='rev')).map(c=>({id:str(c.id,40),name:str(c.name,50)||'Catégorie',ico:str(c.ico,8)||'🏷️',kind:c.kind,budget:c.kind==='dep'?budVal(c.budget,v1):null}));
    DEF_CATS.filter(([id])=>(KEEP.includes(id)||(v1&&id==='chauffage'&&!o.cats.some(c=>/chauff|pellet/i.test(c.name))))&&!o.cats.some(c=>c.id===id)).forEach(([id,name,ico,kind])=>o.cats.splice(id==='chauffage'?Math.max(0,o.cats.findIndex(c=>c.id==='autres')):o.cats.length,0,{id,name,ico,kind,budget:null}))}
  const cids=new Set(o.cats.map(c=>c.id)),aids=new Set(o.accounts.map(a=>a.id)),a0=o.accounts[0].id;
  const fixCat=(c,neg)=>cids.has(c)?c:(neg?'autres':'autresrev');
  o.ops=x.ops.filter(p=>p&&p.id&&okd(p.date)&&Number.isFinite(+p.amount)&&+p.amount!==0).map(p=>{const q={id:str(p.id,80),date:p.date,label:str(p.label,120),amount:r2(p.amount),cat:fixCat(p.cat,+p.amount<0),acc:aids.has(p.acc)?p.acc:a0};if(p.fix)q.fix=str(p.fix,40);return q});
  o.fixes=(Array.isArray(x.fixes)?x.fixes:[]).filter(f=>f&&f.id&&Number.isFinite(+f.amount)&&+f.amount>=0&&(f.type==='dep'||f.type==='rev')&&okd(f.from)).map(f=>({id:str(f.id,40),label:str(f.label,120),amount:r2(f.amount),type:f.type,cat:fixCat(f.cat,f.type==='dep'),acc:aids.has(f.acc)?f.acc:a0,day:Math.min(31,Math.max(1,parseInt(f.day,10)||+f.from.slice(8))),from:f.from,last:okm(f.last)?f.last:'',active:f.active!==false,over:cleanOver(f.over)}));
  const dcat=new Set(o.cats.filter(c=>c.kind==='dep').map(c=>c.id));
  if(x.mbud&&typeof x.mbud==='object')Object.keys(x.mbud).filter(okm).forEach(m=>{const q=x.mbud[m],r={};if(q&&typeof q==='object')Object.keys(q).forEach(k=>{if(dcat.has(k))r[k]=budVal(q[k])});if(Object.keys(r).length)o.mbud[m]=r});
  if(x.skip&&typeof x.skip==='object')Object.keys(x.skip).slice(0,5000).forEach(k=>{o.skip[str(k,80)]=1});
  return o;
}
const catMap=()=>{CM={};D.cats.forEach(c=>{CM[c.id]=c})};
const catOf=o=>CM[o.cat]||CM[o.amount<0?'autres':'autresrev']||{name:'Autre',ico:'🏷️',kind:o.amount<0?'dep':'rev'};
const budOf=(c,m)=>{const q=D.mbud[m];return q&&Object.prototype.hasOwnProperty.call(q,c.id)?q[c.id]:c.budget};
const hasOwnM=(c,m)=>{const q=D.mbud[m];return !!q&&Object.prototype.hasOwnProperty.call(q,c.id)};
const budCats=m=>D.cats.filter(c=>c.kind==='dep'&&budOf(c,m)!==null);
const catName=id=>(CM[id]||{name:'Autre'}).name;
const accName=id=>(D.accounts.find(a=>a.id===id)||{name:'Compte'}).name;
let saveFail=false;
function save(){try{localStorage.setItem(KEY,JSON.stringify(D));saveFail=false}catch(e){saveFail=true;toast('Impossible d’enregistrer : la mémoire de l’appareil est peut-être pleine.')}const s=$('.store');if(s){s.textContent=saveFail?'Problème d’enregistrement':'Enregistré sur cet appareil';s.classList.toggle('warn',saveFail)}}
function load(){try{const t=localStorage.getItem(KEY);if(!t)return null;return norm(JSON.parse(t))}catch(e){return null}}

/* ---- opérations « chaque mois » : ajoutées toutes seules le jour venu ---- */
function runFixes(){const t=today();let n=0;
  D.fixes.forEach(f=>{if(!f.active)return;let m=f.last?addM(f.last,1):ym(f.from),g=0;
    while(g++<240){const d=occDate(f.day,m);if(d>t)break;if(d>=f.from){const id='f-'+f.id+'-'+m;const a=amtOf(f,m);if(a>0&&!D.skip[id]&&!D.ops.some(o=>o.id===id)){D.ops.push({id,date:d,label:f.label,amount:f.type==='dep'?-a:a,cat:f.cat,acc:f.acc,fix:f.id});n++}f.last=m}m=addM(m,1)}});
  return n}
function nextOcc(f,after){let m=f.last?addM(f.last,1):ym(f.from);for(let g=0;g<240;g++){const d=occDate(f.day,m);if(d>=f.from&&d>after)return d;m=addM(m,1)}return ''}
function upcomingMonth(){const t=today(),end=lastDay(ym(t)),out=[];
  D.fixes.forEach(f=>{if(!f.active)return;const d=nextOcc(f,t),a=d?amtOf(f,ym(d)):0;if(d&&d<=end&&a>0)out.push({d,label:f.label||catName(f.cat),amount:f.type==='dep'?-a:a,cat:f.cat,fix:f.id})});
  D.ops.forEach(o=>{if(o.date>t&&o.date<=end)out.push({d:o.date,label:o.label||catOf(o).name,amount:o.amount,cat:o.cat})});
  return out.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0)}
/* ---- soldes et totaux ---- */
function accBal(a){const t=today();return r2(D.ops.reduce((s,o)=>s+(o.acc===a.id&&o.date>=a.since&&o.date<=t?o.amount:0),a.start))}
const totalBal=()=>r2(D.accounts.reduce((s,a)=>s+accBal(a),0));
function monthStats(m){let inc=0,dep=0;const by={};D.ops.forEach(o=>{if(ym(o.date)!==m)return;const k=catOf(o).kind;by[o.cat]=(by[o.cat]||0)+(k==='dep'?-o.amount:o.amount);if(k==='dep')dep-=o.amount;else inc+=o.amount});return{inc:r2(inc),dep:r2(dep),by}}
function fixOcc(f,m){if(!f.active||(f.last&&m<=f.last))return '';const d=occDate(f.day,m);return d>=f.from?d:''}
function monthPlan(m){
  const t=today(),by={},g=id=>by[id]||(by[id]={s:0,pl:0}),P={incR:0,incP:0,depR:0,depP:0,by};
  D.ops.forEach(o=>{if(ym(o.date)!==m)return;const k=catOf(o).kind,v=k==='dep'?-o.amount:o.amount,re=o.date<=t;g(o.cat)[re?'s':'pl']+=v;P[(k==='dep'?'dep':'inc')+(re?'R':'P')]+=v});
  D.fixes.forEach(f=>{const d=fixOcc(f,m);if(!d||d<=t)return;const a=amtOf(f,m);g(f.cat).pl+=a;P[f.type==='dep'?'depP':'incP']+=a});
  let exp=0,rem=0,fx=0;D.cats.filter(c=>c.kind==='dep').forEach(c=>{const x=g(c.id),b=budOf(c,m),u=x.s+x.pl;x.b=b;x.exp=b===null?u:Math.max(b,u);if(b!==null)rem+=Math.max(0,b-u);exp+=x.exp});
  ['incR','incP','depR','depP'].forEach(k=>{P[k]=r2(P[k])});P.exp=r2(exp);P.rem=r2(rem);return P}
/* argent prévu sur les comptes à la fin du mois m, si tous les budgets sont dépensés */
function projEnd(m){const cur=ym(today());if(m<cur)return null;let b=totalBal();for(let k=cur,g=0;k<=m&&g<240;k=addM(k,1),g++){const P=monthPlan(k);b+=P.incP-(P.exp-P.depR)}return r2(b)}
function avg3(cat){const m0=ym(today());let s=0;for(let k=1;k<=3;k++){s+=Math.max(0,monthStats(addM(m0,-k)).by[cat]||0)}return s/3}
const sortOps=L=>L.map((o,i)=>[o,i]).sort((a,b)=>a[0].date<b[0].date?1:a[0].date>b[0].date?-1:b[1]-a[1]).map(x=>x[0]);

/* ================= affichage ================= */
const VIEWS=['accueil','depenses','budget','fixes','reglages'];
const view=()=>{const h=location.hash.slice(1);return VIEWS.includes(h)?h:'accueil'};
const kpi=(l,v,sub,tone,ico)=>'<div class="kpi'+(tone?' t-'+tone:'')+'">'+(ico?'<span class="kico" aria-hidden="true">'+ico+'</span>':'')+'<span class="kl">'+l+'</span><b>'+v+'</b><small>'+(sub||'')+'</small></div>';
const empty=t=>'<p class="empty">'+t+'</p>';
const bub=(c,pos)=>'<span class="bub sm'+(pos?' c1':'')+'" aria-hidden="true">'+esc(c.ico)+'</span>';
function opRows(L){
  if(!L.length)return '';const t=today(),multi=D.accounts.length>1;let h='<ul class="olist">',last='';
  L.forEach(o=>{if(o.date!==last){last=o.date;h+='<li class="oday">'+esc(dayLabel(o.date))+'</li>'}const c=catOf(o);
    if(o.plan){h+='<li><button class="omain plan" type="button" data-act="fix-month" data-id="'+esc(o.plan)+'" data-m="'+esc(o.m)+'" aria-label="'+esc((o.label||c.name)+', prévu le '+frD(o.date)+', '+sgn(o.amount)+' : changer le montant')+'">'+bub(c,o.amount>0)+'<span class="otx"><b>'+esc(o.label||c.name)+'</b><small>'+esc(c.name)+(multi?' · '+esc(accName(o.acc)):'')+' · <span class="chip gr">prévu'+(o.own?' · ce mois-ci':'')+'</span></small></span><span class="num">'+(o.amount?sgn(o.amount):'0 €')+'</span></button></li>';return}
    h+='<li><button class="omain" type="button" data-act="op-edit" data-id="'+esc(o.id)+'">'+bub(c,o.amount>0)+'<span class="otx"><b>'+esc(o.label||c.name)+'</b><small>'+esc(c.name)+(multi?' · '+esc(accName(o.acc)):'')+(o.fix?' · <span class="chip">chaque mois</span>':'')+(o.date>t?' · <span class="chip">à venir</span>':'')+'</small></span><span class="num '+(o.amount>0?'pos':'')+'">'+sgn(o.amount)+'</span></button></li>'});
  return h+'</ul>';
}
function budgetBars(m,limit){
  const fut=m>ym(today()),P=monthPlan(m),L=D.cats.filter(c=>c.kind==='dep').map(c=>{const x=P.by[c.id];return{c,s:Math.max(0,r2(x.s)),pl:Math.max(0,r2(x.pl)),b:x.b}}).filter(x=>x.s+x.pl>0||x.b!==null);
  const u=x=>x.s+x.pl,key=x=>x.b===null?-1:x.b>0?u(x)/x.b:(u(x)>0?99:0);
  L.sort((a,b)=>(b.b!==null)-(a.b!==null)||(fut&&a.b!==null?Math.max(b.b,u(b))-Math.max(a.b,u(a)):0)||(a.b!==null?key(b)-key(a):u(b)-u(a)));
  const mx=Math.max(1,...L.filter(x=>x.b===null).map(u)),R=limit?L.slice(0,limit):L;
  return R.map(x=>{const {c,s,pl,b}=x,t=s+pl,den=b===null?mx:Math.max(b,t,0.01),k=b===null?'nob':(t>b?'over':b>0&&t>=.85*b?'warn':'');
    const segs=(s>0?'<i class="'+k+'" style="width:'+(s/den*100).toFixed(1)+'%"></i>':'')+(pl>0?'<i class="pl'+(t>b&&b!==null?' po':'')+'" style="width:'+(pl/den*100).toFixed(1)+'%"></i>':'');
    const pre=pl>0?(s>0?'dont '+eur0(pl)+' prévus · ':'prévu · '):'';let right;
    if(b===null)right='<span class="num">'+eur0(t)+'</span><small>'+pre+'pas de limite</small>';
    else if(fut)right='<span class="num">'+eur0(Math.max(b,t))+'</span>'+(t>b?'<small class="neg">'+eur0(t)+' prévus : dépasse le budget de '+eur0(t-b)+'</small>':'<small>'+(b===0?'budget 0 € 👍':pl>0?eur0(pl)+' déjà prévus · budget '+eur0(b):'budget')+'</small>');
    else right='<span class="num">'+eur0(t)+' / '+eur0(b)+'</span>'+(t>b?'<small class="neg">'+pre+'dépassé de '+eur0(t-b)+'</small>':'<small>'+pre+(b===0?'rien dépensé 👍':'reste '+eur0(b-t))+'</small>');
    return '<button class="bar" type="button" data-act="cat-ops" data-id="'+esc(c.id)+'" data-m="'+m+'"><span class="bl">'+bub(c)+'<span class="t">'+esc(c.name)+'</span></span><span class="bt">'+segs+'</span><span class="bv">'+right+'</span></button>'}).join('');
}
function rHome(){
  const t=today(),m=ym(t),st=monthStats(m),tot=totalBal(),up=upcomingMonth(),upSum=r2(up.reduce((s,x)=>s+x.amount,0));
  $('#h-hello').textContent='Bonjour'+(D.name?' '+D.name:'')+' 👋';
  const bk=$('#h-backup'),old=!D.lastExport||(Date.now()-new Date(D.lastExport+'T12:00'))/864e5>35;
  bk.hidden=!(D.ops.length>=5&&old);if(!bk.hidden)bk.innerHTML='💾 <b>Pensez à faire une sauvegarde</b> : vos chiffres ne sont que sur cet appareil. <button class="lnk" type="button" data-act="export">Télécharger une sauvegarde</button>';
  $('#h-total').textContent=eur(tot);$('#h-total').className='big num '+cls(tot);
  $('#h-sub').innerHTML=up.length?'Après ce qui est encore prévu ce mois-ci : <b class="'+cls(tot+upSum)+'">'+eur(tot+upSum)+'</b> fin '+MOIS[+m.slice(5,7)-1]+'.':'Rien d’autre de prévu d’ici la fin du mois.';
  $('#h-kpis').innerHTML=kpi('Rentré ce mois',eur(st.inc),'salaire, aides…','pos','💶')+kpi('Dépensé ce mois',eur(st.dep),'toutes catégories','neg','🛒')+kpi('Différence',(st.inc-st.dep>=0?'+':'')+eur(st.inc-st.dep),st.inc-st.dep>=0?'il en reste':'plus dépensé que rentré','brand','⚖️');
  $('#h-bt').textContent='Budget de '+MOIS[+m.slice(5,7)-1];
  const buds=budCats(m),bars=budgetBars(m,5);
  if(buds.length){const B=buds.reduce((s,c)=>s+budOf(c,m),0),S=buds.reduce((s,c)=>s+Math.max(0,st.by[c.id]||0),0);
    $('#h-budget').innerHTML='<p class="sub" style="margin:0 0 .6rem">Dépensé <b>'+eur0(S)+'</b> sur <b>'+eur0(B)+'</b> prévus · '+(S<=B?'il reste <b>'+eur0(B-S)+'</b>':'<b class="neg">dépassé de '+eur0(S-B)+'</b>')+'</p><div>'+bars+'</div>'}
  else $('#h-budget').innerHTML=(bars?'<div>'+bars+'</div>':empty('Aucune dépense ce mois-ci pour l’instant.'))+'<p class="hint">Fixez un montant par catégorie (courses, sorties…) pour voir ce qu’il vous reste. <button class="lnk" type="button" data-act="bud-edit">Fixer mes budgets</button></p>';
  $('#h-accs').innerHTML=D.accounts.map(a=>{const b=accBal(a);return '<button class="row" type="button" data-act="acc-edit" data-id="'+esc(a.id)+'"><span class="rl"><span class="bub sm c1" aria-hidden="true">🏦</span><span><b>'+esc(a.name)+'</b><small>aujourd’hui</small></span></span><span class="r num '+cls(b)+'">'+eur(b)+'</span></button>'}).join('');
  $('#h-up').innerHTML=up.length?up.slice(0,6).map(x=>{const c=CM[x.cat]||{ico:'🏷️'};return '<div class="row" style="cursor:default"><span class="rl">'+bub(c,x.amount>0)+'<span><b>'+esc(x.label)+'</b><small>le '+(+x.d.slice(8))+' '+MOIS[+x.d.slice(5,7)-1]+'</small></span></span><span class="r num '+(x.amount>0?'pos':'')+'">'+sgn(x.amount)+'</span></div>'}).join(''):empty('Rien de prévu d’ici la fin du mois. Ajoutez votre salaire, votre loyer… dans « Chaque mois ».');
  const L=sortOps(D.ops.filter(o=>o.date<=t)).slice(0,6);
  $('#h-last').innerHTML=L.length?opRows(L):empty('Aucune opération pour l’instant. Touchez « + » pour noter votre première dépense.');
}
function rOps(){
  const all=!!Q;$('#o-m').textContent=mLabel(SM);const q=Q.toLowerCase();
  let L=D.ops.filter(o=>all?true:ym(o.date)===SM);if(FC)L=L.filter(o=>o.cat===FC);
  if(q)L=L.filter(o=>((o.label||'')+' '+catOf(o).name+' '+fin(Math.abs(o.amount))).toLowerCase().includes(q));
  const t=today(),PL=all?[]:D.fixes.map(f=>{const d=fixOcc(f,SM);return d&&d>t&&(!FC||f.cat===FC)?{id:'p-'+f.id,date:d,label:f.label,amount:f.type==='dep'?-amtOf(f,SM):amtOf(f,SM),cat:f.cat,acc:f.acc,plan:f.id,m:SM,own:!!(f.over&&SM in f.over)}:null}).filter(Boolean);
  L=sortOps(L);const RL=L.filter(o=>o.date<=t),inc=RL.filter(o=>catOf(o).kind==='rev').reduce((s,o)=>s+o.amount,0),dep=-RL.filter(o=>catOf(o).kind==='dep').reduce((s,o)=>s+o.amount,0);
  const plS=r2([...PL,...L.filter(o=>o.date>t)].reduce((s,o)=>s+o.amount,0)),anyPl=PL.length||L.length>RL.length;
  $('#o-tot').innerHTML=(FC?'<span>Catégorie : <b>'+esc(catName(FC))+'</b> <button class="lnk" type="button" data-act="fc-clear" style="padding:0 0 0 .3rem">✕ retirer</button></span>':'')+(all?'<span>Recherche dans <b>tous les mois</b></span>':'')+'<span>Rentré <b class="pos">'+eur(inc)+'</b></span><span>Dépensé <b>'+eur(dep)+'</b></span><span>'+L.length+' opération'+(L.length>1?'s':'')+'</span>'+(anyPl&&!all?'<span class="gr">Encore prévu : <b>'+sgn(plS)+'</b></span>':'');
  const LL=PL.length?sortOps([...L,...PL]):L;
  $('#o-list').innerHTML=LL.length?opRows(LL)+(PL.length?'<p class="hint">Les lignes en gris viennent de « Chaque mois » : elles deviendront de vraies opérations le jour venu, toutes seules. Touchez-en une pour changer son montant, pour ce mois-là ou pour tous les mois.</p>':''):empty(all?'Rien trouvé.':SM>ym(t)?'Rien de prévu en '+mLabel(SM)+'. Ajoutez vos dépenses récurrentes (loyer, abonnements…) dans « Chaque mois ».':'Aucune opération en '+mLabel(SM)+'. Touchez « + Ajouter » pour en noter une.');
}
function rBudget(){
  const m=SM,cur=ym(today()),fut=m>cur,isCur=m===cur,P=monthPlan(m),buds=budCats(m),B=r2(buds.reduce((s,c)=>s+budOf(c,m),0)),mn=MOIS[+m.slice(5,7)-1];
  const UB=r2(buds.reduce((s,c)=>s+Math.max(0,P.by[c.id].s+P.by[c.id].pl),0)),SB=r2(buds.reduce((s,c)=>s+Math.max(0,P.by[c.id].s),0)),hors=r2(P.depR-SB),plB=r2(UB-SB);
  $('#b-m').textContent=mLabel(m);$('#b-fut').hidden=!fut;
  if(fut)$('#b-sum').innerHTML=kpi('Rentrées prévues',eur(P.incP),'salaire, aides… (« Chaque mois »)','pos','💶')+kpi('Dépenses prévues',eur(P.exp),'budgets + dépenses fixes','neg','🧾')+kpi('Reste prévu',(P.incP-P.exp>=0?'+':'')+eur(P.incP-P.exp),P.incP-P.exp>=0?'mis de côté en '+mn:'plus de dépenses que de rentrées','brand','⚖️');
  else $('#b-sum').innerHTML=kpi('Budget prévu',buds.length?eur0(B):'—',buds.length?'pour '+buds.length+' catégorie'+(buds.length>1?'s':''):'pas encore fixé','acc','🎯')+kpi('Dépensé',eur(P.depR),hors>0.005&&buds.length?'dont '+eur0(hors)+' hors budget':(isCur?'jusqu’à aujourd’hui':'ce mois-là'),'neg','🛒')+(buds.length?kpi(UB<=B?'Reste dans le budget':'Budget dépassé',eur(Math.abs(B-UB)),UB<=B?(plB>0.005?'après '+eur0(plB)+' déjà prévus':'à dépenser d’ici la fin du mois'):'de plus que prévu',UB<=B?'brand':'neg',UB<=B?'👍':'⚠️'):kpi('Reste dans le budget','—','fixez vos budgets','brand','👍'));
  const bars=budgetBars(m),anyPl=Object.values(P.by).some(x=>x.pl>0.005);
  const own=D.mbud[m]?Object.keys(D.mbud[m]).length:0;$('#b-own').hidden=!own;
  if(own)$('#b-own').innerHTML='📌 <b>'+mLabel(m)+'</b> a des budgets rien qu’à lui ('+own+' catégorie'+(own>1?'s':'')+'). Les autres mois gardent vos budgets habituels. <button class="lnk" type="button" data-act="bud-reset">Revenir aux budgets habituels</button>';
  $('#bud-btn').textContent='Budgets de '+mn;$('#b-ct').textContent=fut?'Prévision par catégorie':'Dépenses par catégorie';
  $('#b-cats').innerHTML=(bars||empty(fut?'Rien de prévu pour '+mLabel(m)+' : fixez vos budgets et ajoutez vos dépenses « Chaque mois ».':'Aucune dépense en '+mLabel(m)+'.'))+(anyPl?'<p class="legend"><i class="lg"></i>rayé : déjà prévu (« Chaque mois », opérations notées à l’avance)</p>':'')+(buds.length?'':'<p class="hint">Touchez « Budgets de '+mn+' » pour décider combien vous voulez dépenser au maximum dans chaque catégorie.</p>');
  const row=(l,v,sub,c)=>'<div><span>'+l+(sub?'<small>'+sub+'</small>':'')+'</span><b class="num '+(c||'')+'">'+sgn(v)+'</b></div>';
  let h='<div class="eq">';
  if(fut)h+=row('Rentrées prévues',P.incP,'« Chaque mois » et opérations notées à l’avance','pos')+row('Dépenses déjà prévues',-P.depP,'loyer, abonnements… (« Chaque mois »)')+row('Budgets des dépenses courantes',-P.rem,'courses, sorties… : ce qu’il reste dans vos budgets')+'<div class="tot"><span>Reste prévu en '+mn+'</span><b class="num '+cls(P.incP-P.exp)+'">'+sgn(P.incP-P.exp)+'</b></div>';
  else{h+=row('Rentré',P.incR,'','pos')+row('Dépensé',-P.depR);if(isCur){if(P.incP||P.depP)h+=row('Encore prévu ce mois',P.incP-P.depP,'« Chaque mois » et opérations à venir');if(P.rem>0.005)h+=row('Reste des budgets à dépenser',-P.rem,'si vous dépensez tout votre budget')}
    const d=isCur?P.incR+P.incP-P.exp:P.incR-P.depR;h+='<div class="tot"><span>'+(isCur?'Différence prévue fin '+mn:'Différence du mois')+'</span><b class="num '+cls(d)+'">'+sgn(d)+'</b></div>'}
  h+='</div>';const pe=projEnd(m);
  if(pe!==null)h+='<div class="callout proj"><span class="lbl">Sur vos comptes fin '+mLabel(m)+'</span><b class="num '+cls(pe)+'">'+eur(pe)+'</b><small>prévision, si vous dépensez tous vos budgets'+(fut?' d’ici là':'')+'</small></div>';
  h+='<p class="hint">'+(fut?'Calculé avec vos rentrées et dépenses « Chaque mois » et vos budgets. Une catégorie sans budget ne compte que pour ce qui est déjà prévu.':m<cur?'Positif : vous avez gagné plus que dépensé ce mois-là.':'Positif : il vous restera de l’argent en plus à la fin du mois.')+'</p>';
  $('#b-eq').innerHTML=h;
}
function ownList(f){const cur=ym(today()),L=Object.keys(f.over||{}).filter(m=>m>=cur).sort();return L.length?'<small>📌 '+L.slice(0,4).map(m=>MOIS[+m.slice(5,7)-1]+(m.slice(0,4)!==cur.slice(0,4)?' '+m.slice(0,4):'')+' : '+eur0(f.over[m])).join(' · ')+(L.length>4?'…':'')+'</small>':''}
function rFixes(){
  const A=D.fixes.filter(f=>f.active),inc=A.filter(f=>f.type==='rev').reduce((s,f)=>s+f.amount,0),dep=A.filter(f=>f.type==='dep').reduce((s,f)=>s+f.amount,0),t=today();
  $('#f-sum').innerHTML=kpi('Rentre chaque mois',eur(inc),'salaire, aides…','pos','💼')+kpi('Dépenses fixes',eur(dep),'loyer, factures…','neg','🏠')+kpi('Reste après les dépenses fixes',(inc-dep>=0?'+':'')+eur(inc-dep),'pour les courses, sorties, imprévus…','brand','⚖️');
  const row=f=>{const c=CM[f.cat]||{ico:'🏷️',name:'Autre'},nx=f.active?nextOcc(f,t):'',v=f.type==='dep'?-f.amount:f.amount;
    return '<button class="rrow'+(f.active?'':' off')+'" type="button" data-act="fix-edit" data-id="'+esc(f.id)+'">'+bub(c,v>0)+'<span><b>'+esc(f.label||c.name)+'</b><small>le '+f.day+' de chaque mois · '+esc(c.name)+(D.accounts.length>1?' · '+esc(accName(f.acc)):'')+'</small><small>'+(f.active?(nx?'Prochaine fois : '+frD(nx)+(amtOf(f,ym(nx))!==f.amount?' ('+eur(amtOf(f,ym(nx)))+')':''):''):'En pause')+'</small>'+ownList(f)+'</span><span class="num '+(v>0?'pos':'')+'">'+(f.amount?sgn(v):'0 €')+'</span></button>'};
  const g=(title,L)=>L.length?'<h2 class="gh">'+title+'</h2>'+L.map(row).join(''):'';
  $('#f-list').innerHTML=D.fixes.length?g('Ce qui rentre',D.fixes.filter(f=>f.type==='rev'))+g('Ce qui sort',D.fixes.filter(f=>f.type==='dep')):empty('Rien pour l’instant. Touchez « + Ajouter » pour noter votre salaire, votre loyer, vos abonnements…');
}
const segH=(name,opts,cur)=>opts.map(([v,l])=>'<label><input type="radio" name="'+name+'" value="'+v+'"'+(v===cur?' checked':'')+'><span>'+l+'</span></label>').join('');
function rReg(){
  const u=UI.get();$('#s-theme').innerHTML=segH('s-theme',[['auto','Automatique'],['light','Clair'],['dark','Sombre']],u.theme);$('#s-size').innerHTML=segH('s-size',[['n','Normal'],['l','Grand'],['xl','Très grand']],u.size);
  if(document.activeElement!==$('#s-name'))$('#s-name').value=D.name;
  $('#s-accs').innerHTML=D.accounts.map(a=>{const b=accBal(a);return '<button class="row" type="button" data-act="acc-edit" data-id="'+esc(a.id)+'"><span class="rl"><span class="bub sm c1" aria-hidden="true">🏦</span><span><b>'+esc(a.name)+'</b><small>Toucher pour modifier</small></span></span><span class="r num '+cls(b)+'">'+eur(b)+'</span></button>'}).join('');
  const crow=c=>'<button class="row" type="button" data-act="cat-edit" data-id="'+esc(c.id)+'"><span class="rl">'+bub(c,c.kind==='rev')+'<span><b>'+esc(c.name)+'</b>'+(c.kind==='dep'&&c.budget!==null?'<small>'+(c.budget===0?'budget 0 € (rien à dépenser)':'budget '+eur0(c.budget)+' par mois')+'</small>':'')+'</span></span><span class="r" aria-hidden="true">›</span></button>';
  $('#s-cats').innerHTML='<h3 class="gh">Dépenses</h3>'+D.cats.filter(c=>c.kind==='dep').map(crow).join('')+'<h3 class="gh">Revenus</h3>'+D.cats.filter(c=>c.kind==='rev').map(crow).join('');
  $('#s-last').textContent=D.lastExport?'Dernière sauvegarde : le '+frD(D.lastExport)+'.':'Aucune sauvegarde pour l’instant.';
  $('#ver').textContent='Mon budget · version '+APPV;
}
function themeBtns(){const dk=UI.dark();document.querySelectorAll('[data-act=theme]').forEach(b=>{b.innerHTML=dk?'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>':'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';b.setAttribute('aria-label',dk?'Passer en mode clair':'Passer en mode sombre');b.title=b.getAttribute('aria-label')})}
function render(){
  if(!D)return;const v=view();
  document.querySelectorAll('.view').forEach(s=>s.hidden=s.id!=='v-'+v);
  document.querySelectorAll('[data-nav]').forEach(a=>{const on=a.dataset.nav===v;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  const mb=$('#more-btn');if(mb)mb.classList.toggle('on',['fixes','reglages'].includes(v));
  document.title=({accueil:'Accueil',depenses:'Mes dépenses',budget:'Budget du mois',fixes:'Chaque mois',reglages:'Réglages'})[v]+' · Mon budget';
  themeBtns();({accueil:rHome,depenses:rOps,budget:rBudget,fixes:rFixes,reglages:rReg})[v]();
}

/* ================= fenêtres, messages ================= */
let mOk=null,mDel=null,mLast=null,toastT=0,undoFn=null;
function openModal(title,body,ok,o){o=o||{};mLast=document.activeElement;$('#mtitle').textContent=title;$('#mbody').innerHTML=body;$('#merr').textContent='';const b=$('#mok');b.textContent=o.okLabel||'Enregistrer';b.className='btn'+(o.danger?' danger':'');mOk=ok;mDel=o.del||null;$('#mdel').hidden=!mDel;$('#modal').hidden=false;
  setTimeout(()=>{const f=o.focus?$(o.focus):$('#mbody input:not([type=radio]):not([type=checkbox]),#mbody select');(f||b).focus()},30)}
function closeModal(){$('#modal').hidden=true;mOk=mDel=null;$('#mbody').innerHTML='';if(mLast&&mLast.focus&&document.contains(mLast))mLast.focus()}
function toast(msg,undo){$('#tmsg').textContent=msg;undoFn=undo||null;$('#tundo').hidden=!undo;$('#toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{$('#toast').hidden=true;undoFn=null},6000)}
function commit(msg,fn){const prev=JSON.stringify(D);fn();catMap();save();render();if(msg)toast(msg,()=>{D=JSON.parse(prev);catMap();save();render();toast('Modification annulée')})}
function setMore(on){const m=$('#more'),b=$('#more-btn');if(!m)return;m.hidden=!on;if(b)b.setAttribute('aria-expanded',on?'true':'false')}

/* ================= formulaires ================= */
const typeSeg=(t,name,labels)=>'<div class="seg" role="radiogroup" aria-label="Type">'+[['dep',labels[0]],['rev',labels[1]]].map(([k,l])=>'<label><input type="radio" name="'+name+'" value="'+k+'"'+(k===t?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div>';
const catOpts=(kind,cur)=>D.cats.filter(c=>c.kind===kind).map(c=>'<option value="'+esc(c.id)+'"'+(c.id===cur?' selected':'')+'>'+esc(c.ico+' '+c.name)+'</option>').join('');
const accField=cur=>'<div class="frow"'+(D.accounts.length>1?'':' hidden')+'><label for="f-acc">Compte</label><select id="f-acc">'+D.accounts.map(a=>'<option value="'+esc(a.id)+'"'+(a.id===cur?' selected':'')+'>'+esc(a.name)+'</option>').join('')+'</select></div>';
const DEFCAT={dep:'courses',rev:'salaire'};
function readAmt0(id){const s=val(id).trim();if(!s)return 'Indiquez un montant (0 si rien ce mois-là).';const a=parseAmount(s);if(!(a>=0))return 'Montant : tapez un nombre positif (ex. 650), ou 0.';if(a>1e8)return 'Ce montant est trop grand.';return r2(a)}
function readAmt(id){const a=parseAmount(val(id));if(!(a>0))return 'Indiquez un montant supérieur à 0 (ex. 45,90).';if(a>1e8)return 'Ce montant est trop grand.';return r2(a)}
function opForm(id){
  const o=id?D.ops.find(x=>x.id===id):null;if(id&&!o)return;const t=o?catOf(o).kind:'dep';FK='op';
  openModal(o?'Modifier l’opération':'Nouvelle opération',
    typeSeg(t,'f-type',['Dépense','Rentrée d’argent'])+
    '<div class="two"><div class="frow"><label for="f-amt">Montant (€)</label><input id="f-amt" inputmode="decimal" autocomplete="off" placeholder="ex. 45,90" value="'+(o?esc(fin(Math.abs(o.amount))):'')+'"></div><div class="frow"><label for="f-date">Date</label><input id="f-date" type="date" value="'+esc(o?o.date:today())+'"></div></div>'+
    '<div class="frow"><label for="f-cat">Catégorie</label><select id="f-cat">'+catOpts(t,o?o.cat:DEFCAT[t])+'</select></div>'+
    '<div class="frow"><label for="f-label">Libellé (facultatif)</label><input id="f-label" maxlength="120" placeholder="ex. Carrefour, boulangerie…" value="'+(o?esc(o.label):'')+'"></div>'+accField(o?o.acc:D.accounts[0].id)+
    (o?(o.fix?'<p class="hint m0">🔁 Ajoutée automatiquement depuis « Chaque mois ». La modifier ici ne change que ce mois-ci.</p>':''):'<label class="chk"><input type="checkbox" id="f-rep"> Revient chaque mois (loyer, abonnement, salaire…)</label>'),
    ()=>{const amt=readAmt('f-amt');if(typeof amt==='string')return amt;const d=val('f-date');if(!okd(d))return 'Choisissez une date.';const k=radio('f-type')||'dep',cat=val('f-cat'),acc=val('f-acc')||D.accounts[0].id,label=str(val('f-label'),120),sa=k==='dep'?-amt:amt;
      if(!o&&checked('f-rep')){commit('Ajouté dans « Chaque mois »',()=>{D.fixes.push({id:uid(),label,amount:amt,type:k,cat,acc,day:+d.slice(8),from:d,last:'',active:true});runFixes()});return}
      commit(o?'Opération modifiée':'Opération ajoutée',()=>{if(o)Object.assign(o,{date:d,amount:sa,cat,acc,label});else D.ops.push({id:uid(),date:d,label,amount:sa,cat,acc})})},
    {okLabel:o?'Enregistrer':'Ajouter',focus:'#f-amt',del:o?()=>{commit('Opération supprimée',()=>{D.ops=D.ops.filter(x=>x.id!==o.id);if(o.fix)D.skip[o.id]=1})}:null});
}
function fixForm(id){
  const f=id?D.fixes.find(x=>x.id===id):null;if(id&&!f)return;const t=f?f.type:'dep',nx=f?(nextOcc(f,today())||f.from):'';FK='fix';
  openModal(f?'Modifier':'Nouveau : chaque mois',
    typeSeg(t,'f-type',['Dépense fixe','Rentrée d’argent'])+
    '<div class="two"><div class="frow"><label for="f-amt">Montant (€)</label><input id="f-amt" inputmode="decimal" autocomplete="off" placeholder="ex. 650" value="'+(f?esc(fin(f.amount)):'')+'"></div><div class="frow"><label for="f-date">Prochaine fois le</label><input id="f-date" type="date" value="'+esc(nx)+'"></div></div>'+
    '<div class="frow"><label for="f-label">Libellé</label><input id="f-label" maxlength="120" placeholder="ex. Loyer, Netflix, Salaire…" value="'+(f?esc(f.label):'')+'"></div>'+
    '<div class="frow"><label for="f-cat">Catégorie</label><select id="f-cat">'+catOpts(t,f?f.cat:(t==='dep'?'logement':'salaire'))+'</select></div>'+accField(f?f.acc:D.accounts[0].id)+
    (f?'<label class="chk"><input type="checkbox" id="f-active"'+(f.active?' checked':'')+'> Active (décochez pour la mettre en pause)</label><p class="hint m0">Les changements comptent pour les prochaines fois. Les opérations déjà ajoutées ne bougent pas. Un montant à <b>0 €</b> garde la ligne sans rien compter.</p>':'<p class="hint m0">Elle sera ajoutée toute seule à vos opérations ce jour-là, puis le même jour chaque mois. Vous pouvez mettre <b>0 €</b> pour la garder en attente.</p>'),
    ()=>{const amt=readAmt0('f-amt');if(typeof amt==='string')return amt;const d=val('f-date');if(!okd(d))return 'Choisissez la date de la prochaine fois.';const k=radio('f-type')||'dep',cat=val('f-cat'),acc=val('f-acc')||D.accounts[0].id,label=str(val('f-label'),120);
      commit(f?'Modifié':'Ajouté dans « Chaque mois »',()=>{if(f)Object.assign(f,{amount:amt,type:k,cat,acc,label,day:+d.slice(8),from:d,active:checked('f-active')});else D.fixes.push({id:uid(),label,amount:amt,type:k,cat,acc,day:+d.slice(8),from:d,last:'',active:true});runFixes()})},
    {okLabel:f?'Enregistrer':'Ajouter',focus:'#f-amt',del:f?()=>{commit('Supprimé de « Chaque mois » (les opérations passées restent)',()=>{D.fixes=D.fixes.filter(x=>x.id!==f.id)})}:null});
}
function fixMonthForm(id,m){
  const f=D.fixes.find(x=>x.id===id);if(!f||!okm(m))return;const c=CM[f.cat]||{ico:'🏷️',name:'Autre'},own=!!(f.over&&m in f.over),d=fixOcc(f,m);
  openModal((f.label||c.name)+' · '+mLabel(m),
    '<p class="m0">'+(f.type==='dep'?'Dépense':'Rentrée')+' « Chaque mois » prévue le <b>'+(d?frD(d):'—')+'</b>. Montant habituel : <b>'+eur(f.amount)+'</b>.</p>'+
    '<div class="frow"><label for="f-amt">Montant pour '+mLabel(m)+' (€)</label><input id="f-amt" inputmode="decimal" autocomplete="off" value="'+esc(fin(amtOf(f,m)))+'"><p class="hint m0">Mettez <b>0</b> si cette dépense n’a pas lieu ce mois-là (ex. pas de pellets en été).</p></div>'+
    '<div class="frow"><span class="lbl">Ce montant vaut pour :</span><div class="seg" role="radiogroup" aria-label="Pour quels mois ?">'+[['month','Seulement '+mLabel(m)],['all','Tous les mois']].map(([k,l])=>'<label><input type="radio" name="fx-scope" value="'+k+'"'+(k==='month'?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div></div>'+
    (own?'<button class="btn sm ghost" type="button" data-act="fix-month-reset" data-id="'+esc(f.id)+'" data-m="'+m+'">Remettre le montant habituel ('+eur0(f.amount)+')</button>':'')+
    '<button class="lnk" type="button" data-act="fix-edit" data-id="'+esc(f.id)+'">Modifier la date, la catégorie ou le nom…</button>',
    ()=>{const a=readAmt0('f-amt');if(typeof a==='string')return a;const sc=radio('fx-scope')||'month';
      commit(sc==='month'?'Montant de '+mLabel(m)+' enregistré':'Montant habituel enregistré',()=>{f.over=f.over||{};if(sc==='all'){f.amount=a;delete f.over[m]}else if(a===f.amount)delete f.over[m];else f.over[m]=a;runFixes()})},{focus:'#f-amt'});
}
function accForm(id){
  const a=id?D.accounts.find(x=>x.id===id):null;if(id&&!a)return;
  openModal(a?'Modifier le compte':'Nouveau compte',
    '<div class="frow"><label for="f-name">Nom du compte</label><input id="f-name" maxlength="40" placeholder="ex. Livret A" value="'+(a?esc(a.name):'')+'"></div>'+
    '<div class="two"><div class="frow"><label for="f-amt">Argent sur le compte (€)</label><input id="f-amt" inputmode="decimal" autocomplete="off" placeholder="ex. 1 250,40" value="'+(a?esc(fin(a.start)):'')+'"></div><div class="frow"><label for="f-date">à la date du</label><input id="f-date" type="date" value="'+esc(a?(a.since==='1970-01-01'?today():a.since):today())+'"></div></div>'+
    '<p class="hint m0">Regardez votre appli bancaire. Mettez un « - » devant si le compte est à découvert. Les opérations notées <b>avant</b> cette date sont déjà comptées dans ce montant : elles servent au budget mais ne changent pas le solde.</p>',
    ()=>{const name=str(val('f-name'),40);if(!name)return 'Donnez un nom au compte.';const s=val('f-amt').trim(),amt=s?parseAmount(s):0;if(!Number.isFinite(amt))return 'Montant : tapez un nombre (ex. 1 250,40).';const d=val('f-date');if(!okd(d))return 'Choisissez une date.';
      commit(a?'Compte modifié':'Compte ajouté',()=>{if(a)Object.assign(a,{name,start:r2(amt),since:d});else D.accounts.push({id:uid(),name,start:r2(amt),since:d})})},
    {focus:'#f-name',del:a&&D.accounts.length>1?()=>{if(D.ops.some(o=>o.acc===a.id)||D.fixes.some(f=>f.acc===a.id)){toast('Ce compte a des opérations : il ne peut pas être supprimé.');return}commit('Compte supprimé',()=>{D.accounts=D.accounts.filter(x=>x.id!==a.id)})}:null});
}
function catForm(id,opt){
  opt=opt||{};const c=id?CM[id]:null;if(id&&!c)return;const ico=c?c.ico:'🏷️';
  openModal(c?'Modifier la catégorie':'Nouvelle catégorie',
    (c||opt.kind?'':typeSeg('dep','f-kind',['Pour les dépenses','Pour les rentrées d’argent']))+
    '<div class="frow"><label for="f-name">Nom</label><input id="f-name" maxlength="50" placeholder="ex. Animaux" value="'+(c?esc(c.name):'')+'"></div>'+
    '<div class="frow"><span class="lbl">Image</span><div class="emo" role="radiogroup" aria-label="Image">'+(EMOJIS.includes(ico)?EMOJIS:[ico,...EMOJIS]).map(e=>'<label><input type="radio" name="f-ico" value="'+esc(e)+'"'+(e===ico?' checked':'')+'><span>'+esc(e)+'</span></label>').join('')+'</div></div>'+
    (c&&KEEP.includes(c.id)?'<p class="hint m0">Cette catégorie ne peut pas être supprimée : elle accueille les opérations des catégories supprimées.</p>':''),
    ()=>{const name=str(val('f-name'),50);if(!name)return 'Donnez un nom à la catégorie.';const ic=radio('f-ico')||'🏷️';
      const nid=uid();commit(c?'Catégorie modifiée':'Catégorie ajoutée',()=>{if(c)Object.assign(c,{name,ico:ic});else{const k=opt.kind||radio('f-kind')||'dep';D.cats.splice(k==='dep'?Math.max(0,D.cats.findIndex(x=>x.id==='autres')):D.cats.length,0,{id:nid,name,ico:ic,kind:k,budget:null})}});
      if(opt.after)setTimeout(()=>opt.after(c?c.id:nid),0)},
    {focus:'#f-name',del:c&&!KEEP.includes(c.id)?()=>{const to=c.kind==='dep'?'autres':'autresrev',n=D.ops.filter(o=>o.cat===c.id).length;commit('Catégorie supprimée'+(n?' ('+n+' opération'+(n>1?'s':'')+' rangée'+(n>1?'s':'')+' dans « '+catName(to)+' »)':''),()=>{D.ops.forEach(o=>{if(o.cat===c.id)o.cat=to});D.fixes.forEach(f=>{if(f.cat===c.id)f.cat=to});D.cats=D.cats.filter(x=>x.id!==c.id);Object.keys(D.mbud).forEach(m=>{delete D.mbud[m][c.id];if(!Object.keys(D.mbud[m]).length)delete D.mbud[m]})})}:null});
}
const bfmt=v=>v===null||v===undefined?'':fin(v);
function scopeHint(sc,m){const others=Object.keys(D.mbud).filter(x=>x!==m).sort();return sc==='month'?'Ces montants ne valent que pour <b>'+mLabel(m)+'</b>. Les autres mois gardent vos budgets habituels.':'Ces montants deviennent vos <b>budgets habituels</b>, pour tous les mois.'+(others.length?' Les mois réglés à part ('+others.slice(0,3).map(mLabel).join(', ')+(others.length>3?'…':'')+') gardent leurs propres montants.':'')}
function budForm(m,keep){
  m=m||SM;const L=D.cats.filter(c=>c.kind==='dep'),own=!!D.mbud[m],sc=keep?keep.sc:(own?'month':'all');
  openModal('Budgets de '+mLabel(m),
    '<div class="frow"><span class="lbl">Ces montants valent pour :</span><div class="seg" role="radiogroup" aria-label="Pour quels mois ?">'+[['all','Tous les mois'],['month','Seulement '+mLabel(m)]].map(([k,l])=>'<label><input type="radio" name="b-scope" value="'+k+'"'+(k===sc?' checked':'')+'><span>'+l+'</span></label>').join('')+'</div><p class="hint m0" id="b-sh">'+scopeHint(sc,m)+'</p></div>'+
    '<div class="callout info"><p class="m0" style="font-size:.92rem">Combien dépenser <b>au maximum</b> dans chaque catégorie ?<br>• <b>Case vide</b> = pas de limite (illimité).<br>• <b>0</b> = je ne veux rien dépenser (ex. restaurants ou pellets ce mois-ci).</p></div><div>'+
    L.map(c=>{const a=avg3(c.id),cur=keep&&c.id in keep.vals?keep.vals[c.id]:bfmt(budOf(c,m)),note=hasOwnM(c,m)?'📌 ce mois-ci · d’habitude '+(c.budget===null?'pas de limite':eur0(c.budget)):(a>=1?'moy. '+eur0(a):'');
      return '<div class="frow2"><label for="b-'+esc(c.id)+'">'+bub(c)+'<span>'+esc(c.name)+(note?'<small class="hint" style="display:block;margin:0">'+note+'</small>':'')+'</span></label><input id="b-'+esc(c.id)+'" data-bud="'+esc(c.id)+'" inputmode="decimal" autocomplete="off" placeholder="illimité" value="'+esc(cur)+'"></div>'}).join('')+'</div>'+
    '<button class="btn sm ghost" type="button" data-act="bud-newcat" data-m="'+m+'">+ Nouvelle catégorie (ex. Pellets)</button>',
    ()=>{const vals={};for(const i of document.querySelectorAll('[data-bud]')){const t=i.value.trim();if(!t){vals[i.dataset.bud]=null;continue}const a=parseAmount(t);if(!(a>=0))return 'Budget « '+catName(i.dataset.bud)+' » : tapez un nombre (ex. 300 ou 0), ou laissez vide.';vals[i.dataset.bud]=r2(a)}
      const scope=radio('b-scope')||'all';
      commit(scope==='month'?'Budgets de '+mLabel(m)+' enregistrés':'Budgets habituels enregistrés',()=>{
        if(scope==='all'){D.cats.forEach(c=>{if(c.id in vals)c.budget=vals[c.id]});delete D.mbud[m]}
        else{const q={};D.cats.forEach(c=>{if(c.id in vals&&vals[c.id]!==c.budget)q[c.id]=vals[c.id]});if(Object.keys(q).length)D.mbud[m]=q;else delete D.mbud[m]}})},{focus:'#mbody input[data-bud]'});
}
function budKeep(){const vals={};document.querySelectorAll('[data-bud]').forEach(i=>{vals[i.dataset.bud]=i.value});return{sc:radio('b-scope')||'all',vals}}
/* ---- sauvegarde ---- */
function doExport(){const t=today();D.lastExport=t;save();download('mon-budget-sauvegarde-'+t+'.json',JSON.stringify({app:'mon-budget',v:2,exported:new Date().toISOString(),data:D},null,1));render();toast('Sauvegarde téléchargée. Gardez le fichier en lieu sûr.')}
async function readBackup(file){
  if(!file)return null;if(file.size>20e6)throw new Error('Ce fichier est trop gros pour être une sauvegarde de Mon budget.');
  let j;try{j=JSON.parse(await file.text())}catch(e){throw new Error('Ce fichier n’est pas une sauvegarde de Mon budget.')}
  if(j&&(j.kdf||j.app==='mes-comptes'||j.app==='mes-mots-de-passe'))throw new Error('Ce fichier vient d’une autre appli, pas de Mon budget.');
  try{return norm(j&&j.app==='mon-budget'&&j.data?j.data:j)}catch(e){throw new Error('Ce fichier n’est pas une sauvegarde de Mon budget.')}
}
async function importFile(input,fromWelcome){
  const f=input.files&&input.files[0];input.value='';if(!f)return;let N;
  try{N=await readBackup(f)}catch(e){if(fromWelcome)$('#w-err').textContent=e.message;else toast(e.message);return}
  const go=()=>{D=N;catMap();runFixes();save();start();location.hash='#accueil';toast('Sauvegarde reprise : '+D.ops.length+' opération'+(D.ops.length>1?'s':'')+'.')};
  if(fromWelcome||!D)return go();
  openModal('Reprendre cette sauvegarde ?','<p class="m0">Elle contient <b>'+N.ops.length+' opération'+(N.ops.length>1?'s':'')+'</b> et '+N.accounts.length+' compte'+(N.accounts.length>1?'s':'')+'.</p><div class="callout warn">Elle va <b>remplacer</b> tout ce qui est actuellement dans l’appli sur cet appareil.</div>',()=>{closeModal();go()},{okLabel:'Remplacer',danger:true});
}

/* ================= démarrage ================= */
function showWelcome(){$('#app').hidden=true;$('#gate').hidden=false;document.title='Bienvenue · Mon budget';setTimeout(()=>{const n=$('#w-name');if(n)n.focus()},50)}
function start(){$('#gate').hidden=true;$('#app').hidden=false;render()}
$('#welcome').addEventListener('submit',e=>{e.preventDefault();const err=$('#w-err');err.textContent='';
  const acc=str(val('w-acc'),40),s=val('w-bal').trim(),bal=s?parseAmount(s):0;
  if(!acc){err.textContent='Donnez un nom à votre compte (ex. Compte courant).';return}
  if(!Number.isFinite(bal)){err.textContent='Montant : tapez un nombre, par exemple 1 250,40.';return}
  D=blank();D.name=str(val('w-name'),40);D.accounts.push({id:uid(),name:acc,start:r2(bal),since:today()});catMap();save();
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(x){}
  location.hash='#accueil';start();toast('C’est prêt ! Touchez « + » pour noter une dépense.')});
$('#w-file').addEventListener('change',e=>importFile(e.target,true));
$('#s-file').addEventListener('change',e=>importFile(e.target,false));
$('#mform').addEventListener('submit',e=>{e.preventDefault();if(!mOk)return;const r=mOk();if(typeof r==='string'){$('#merr').textContent=r;return}if(!$('#modal').hidden)closeModal()});
$('#mdel').addEventListener('click',()=>{const f=mDel;closeModal();if(f)f()});
$('#tundo').addEventListener('click',()=>{const f=undoFn;undoFn=null;$('#toast').hidden=true;if(f)f()});
$('#skip').addEventListener('click',()=>$('#main').focus());
$('#o-q').addEventListener('input',e=>{Q=e.target.value.trim();rOps()});
$('#s-name').addEventListener('change',e=>{D.name=str(e.target.value,40);save();toast('Prénom enregistré')});
document.addEventListener('change',e=>{const t=e.target;
  if(t.name==='b-scope'){const h=$('#b-sh');if(h)h.innerHTML=scopeHint(t.value,$('[data-act=bud-newcat]')?$('[data-act=bud-newcat]').dataset.m:SM)}
  else if(t.name==='s-theme')UI.set({theme:t.value});else if(t.name==='s-size')UI.set({size:t.value});
  else if(t.name==='f-type'){const s=$('#f-cat');if(s)s.innerHTML=catOpts(t.value,FK==='fix'?(t.value==='dep'?'logement':'salaire'):DEFCAT[t.value])}});
const ACTS={
  'op-new':()=>{setMore(false);opForm()},'op-edit':id=>opForm(id),'fix-new':()=>fixForm(),'fix-edit':id=>{closeModal();fixForm(id)},'fix-month':(id,el)=>fixMonthForm(id,el.dataset.m),
  'fix-month-reset':(id,el)=>{const f=D.fixes.find(x=>x.id===id),m=el.dataset.m;closeModal();if(f)commit('Montant habituel remis pour '+mLabel(m),()=>{if(f.over)delete f.over[m]})},
  'acc-new':()=>accForm(),'acc-edit':id=>accForm(id),'cat-new':()=>catForm(),'cat-edit':id=>catForm(id),'bud-edit':()=>budForm(SM),
  'bud-newcat':(id,el)=>{const m=el.dataset.m,k=budKeep();closeModal();catForm(null,{kind:'dep',after:()=>budForm(m,k)})},
  'bud-reset':()=>{const m=SM;closeModal();commit('Budgets habituels remis pour '+mLabel(m),()=>{delete D.mbud[m]})},
  'cat-ops':(id,el)=>{FC=id;SM=el.dataset.m||SM;Q='';$('#o-q').value='';location.hash='#depenses';render()},'fc-clear':()=>{FC='';rOps()},
  'm-prev':()=>{SM=addM(SM,-1);render()},'m-next':()=>{SM=addM(SM,1);render()},
  'm-close':()=>closeModal(),'more':()=>setMore($('#more').hidden),'theme':()=>{UI.set({theme:UI.dark()?'light':'dark'})},
  'export':()=>doExport(),
  'wipe':()=>openModal('Tout effacer ?','<p class="m0">Tous les comptes, opérations, budgets et « Chaque mois » de cet appareil seront effacés. <b>Impossible de revenir en arrière</b>, sauf avec un fichier de sauvegarde.</p>',()=>{closeModal();try{localStorage.removeItem(KEY)}catch(e){}D=null;CM={};$('#welcome').reset();showWelcome()},{okLabel:'Tout effacer',danger:true,focus:'[data-act=m-close]'})
};
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;const f=ACTS[el.dataset.act];if(f){e.preventDefault();f(el.dataset.id,el)}});
$('#more').addEventListener('click',e=>{if(e.target.id==='more'||e.target.closest('a'))setMore(false)});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('#modal').hidden)closeModal();else setMore(false)});
window.addEventListener('hashchange',()=>{setMore(false);if(D){render();window.scrollTo(0,0)}});
window.addEventListener('ui-change',()=>{if(D)render()});
window.addEventListener('storage',e=>{if(e.key===KEY){D=load();if(D){catMap();render()}else showWelcome()}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&D){if(runFixes())save();render()}});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
SM=ym(today());D=load();
if(D){catMap();if(runFixes())save();start()}else showWelcome();
}
