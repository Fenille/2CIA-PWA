import { firebaseConfig } from './firebase-config.js';
import { initSlides } from './slides.js';
import { accountEmail } from './account.js';

const loginBox = document.getElementById('loginBox');
const btn = document.getElementById('loginButton');
const form = document.getElementById('loginForm');
const loginFields = document.getElementById('loginFields');
const userField = document.getElementById('usuario');
const passField = document.getElementById('senha');
form.addEventListener('submit',event => event.preventDefault());
const status = document.getElementById('erro');
const mount = document.getElementById('portalMount');
const localPreview = ['localhost','127.0.0.1','[::1]'].includes(location.hostname) &&
    new URLSearchParams(location.search).get('preview') === '1';
const roleOk = role => role === 'member' || role === 'admin';
const sdk = 'https://www.gstatic.com/firebasejs/13.5.1/';
let fb = null, state = null, epoch = 0;
const blobUrls = new Set();
const say = text => { status.textContent = text; };
function resetView() {
  mount.replaceChildren();
  for (const url of blobUrls) URL.revokeObjectURL(url);
  blobUrls.clear();
  loginBox.style.display = 'flex';
}
function withDeadline(promise, ms) {
  let t;
  return Promise.race([promise,new Promise((_,reject) => {t=setTimeout(()=>reject(new Error('Tempo de espera excedido.')),ms);})]).finally(()=>clearTimeout(t));
}
function previewUrl(path) { return './_preview_private/' + path.split('/').map(encodeURIComponent).join('/'); }
async function privateBlob(path, preview) {
  if (preview) {
    const r = await fetch(previewUrl(path),{cache:'no-store'});
    if (!r.ok || r.redirected) throw new Error('Arquivo de prévia indisponível');
    return r.blob();
  }
  return fb.storageMod.getBlob(fb.storageMod.ref(fb.storage,'portal2cia/'+path), 12 * 1024 * 1024);
}
function safeMarkup(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const root = template.content;
  root.querySelectorAll('script,iframe,object,embed,link,meta,base,form,svg,math').forEach(n=>n.remove());
  for (const node of root.querySelectorAll('*')) {
    for (const a of Array.from(node.attributes)) {
      if (/^on/i.test(a.name) || ['src','srcset','action','formaction','srcdoc','background'].includes(a.name.toLowerCase())) node.removeAttribute(a.name);
    }
    if (node.hasAttribute('href')) {
      let url;
      try {url=new URL(node.getAttribute('href'));} catch {}
      if (!url || url.protocol !== 'https:') node.removeAttribute('href');
      else {node.target='_blank';node.rel='noopener noreferrer';}
    }
  }
  if (!root.querySelector('#siteConteudo') || !root.querySelector('#logoutButton')) throw new Error('Conteúdo do portal inválido');
  return root;
}
async function openPortal(session) {
  const myEpoch = ++epoch;
  const markup = safeMarkup(await (await privateBlob('portal.html',session.preview)).text());
  const assets = new Map();
  const imgs = Array.from(markup.querySelectorAll('img[data-private-src]'));
  for (const img of imgs) {
    const name = img.dataset.privateSrc;
    if (!/^[a-z0-9_.-]+$/i.test(name) || name.includes('..')) throw new Error('Imagem inválida.');
    if (!assets.has(name)) assets.set(name,privateBlob('assets/'+name,session.preview));
  }
  const loaded = await Promise.all(Array.from(assets, async ([name,promise]) => [name,await promise]));
  if (myEpoch!==epoch || !navigator.onLine) return;
  const urls = new Map(loaded.map(([name,blob])=> {
    const u=URL.createObjectURL(blob);blobUrls.add(u);return [name,u];
  }));
  for (const img of imgs) {img.src=urls.get(img.dataset.privateSrc);img.removeAttribute('data-private-src');}
  if (session.preview) {
    for (const a of markup.querySelectorAll('a.link-card')) {
      a.removeAttribute('href');a.setAttribute('aria-disabled','true');
      a.addEventListener('click', e => {e.preventDefault();alert('Prévia local: módulo não acessado.');});
    }
  }
  state = session;
  if (!session.preview) {
    try { await withDeadline(logEvent('login_sucesso'),5000); }
    catch { await lock('Não foi possível registrar a sessão. Verifique a conexão e as regras de auditoria.'); return; }
  }
  if (myEpoch!==epoch || !navigator.onLine) return;
  mount.replaceChildren(markup);
  mount.querySelector('#siteConteudo').style.display='block';
  loginBox.style.display='none';
  const logout=mount.querySelector('#logoutButton');
  logout.addEventListener('click',logoutPortal);
  const audit=mount.querySelector('#btn-audit-open');
  audit.style.display=session.role==='admin'?'inline-block':'none';
  if (session.role==='admin') setupAudit();
  if (session.preview) {
    const b=mount.querySelector('.badge-sistema'); if(b)b.textContent='PRÉVIA LOCAL • SEM ACESSO REAL';
  }
  initSlides();
}
async function logEvent(event) {
  const s=state;
  if (!s || s.preview || !fb) return;
  const d=fb.dbMod;
  return d.push(d.ref(fb.db,'portal2cia/audit'), {
    uid:s.user.uid, user:s.user.email||s.user.uid, role:s.role, evento:event,
    timestamp:d.serverTimestamp()
  });
}
async function lock(reason) {
  ++epoch;state=null;resetView();
  try {if(fb)await fb.authMod.signOut(fb.auth);}catch {}
  btn.disabled=false;userField.disabled=false;passField.disabled=false;passField.value='';say(reason);
}
async function logoutPortal() {
  btn.disabled=true;
  if(state && !state.preview) {
    try {await withDeadline(logEvent('logout'), 2000);}catch {}
    try {await fb.authMod.signOut(fb.auth);}catch {}
  }
  ++epoch;state=null;resetView();
  // Remove slideshow timers and clear the in-memory Firebase session.
  location.reload();
}
window.addEventListener('offline', () => {
  if(state || btn.disabled) {++epoch;state=null;resetView();if(fb)fb.authMod.signOut(fb.auth).catch(()=>{});}
  say('Sem conexão. O portal não fica disponível offline.');btn.disabled=true;userField.disabled=true;passField.disabled=true;passField.value='';
});
window.addEventListener('online', () => location.reload());
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !state || state.preview || !fb) return;
  const previous = state;
  try {
    const token = await previous.user.getIdTokenResult(true);
    if (state === previous && token.claims.portal2ciaRole !== previous.role)
      await lock('Sua autorização mudou. Entre novamente.');
  } catch {
    if (state === previous) await lock('Sessão indisponível. Entre novamente.');
  }
});

function setupAudit() {
  const $=s=>mount.querySelector(s);
  const modal=$('#audit-modal');
  const tbody=$('#audit-table tbody');
  let entries=[];
  function filtered(){
    const u=($('#fil-user').value||'').toLowerCase().trim(), ev=$('#fil-event').value;
    const lo=$('#fil-d1').value?new Date($('#fil-d1').value+'T00:00:00').getTime():-Infinity;
    const hi=$('#fil-d2').value?new Date($('#fil-d2').value+'T23:59:59.999').getTime():Infinity;
    return entries.filter(r=> (!u||String(r.user).toLowerCase().includes(u)||String(r.uid).toLowerCase().includes(u))&&(!ev||r.evento===ev)&&r.timestamp>=lo&&r.timestamp<=hi);
  }
  function render(){
    tbody.replaceChildren();
    for (const r of filtered()) {
      const row=tbody.insertRow();
      for(const val of [new Date(r.timestamp).toLocaleString('pt-BR'),r.user,r.role,r.evento,'']) {
        const cell=row.insertCell();cell.textContent=val;cell.style.cssText='padding:8px;border-bottom:1px solid #222';
      }
    }
  }
  async function load(){
    if(state.preview) {entries=[];render();return;}
    const d=fb.dbMod;
    const snap=await d.get(d.query(d.ref(fb.db,'portal2cia/audit'),d.orderByChild('timestamp'),d.limitToLast(1000)));
    entries=Object.values(snap.val()||{}).sort((a,b)=>b.timestamp-a.timestamp);render();
  }
  $('#btn-audit-open').addEventListener('click',async()=>{
    modal.showModal();tbody.textContent='Carregando registros…';
    try{await load();}catch{tbody.textContent='Não foi possível carregar os registros.';}
  });
  $('#audit-close').addEventListener('click',()=>modal.close());
  $('#fil-aplicar').addEventListener('click',render);
  $('#fil-limpar').addEventListener('click',()=>{for(const id of ['#fil-user','#fil-event','#fil-d1','#fil-d2'])$(id).value='';render();});
  function download(body,type,ext){
    const url=URL.createObjectURL(new Blob([body],{type})),a=document.createElement('a');
    a.href=url;a.download='auditoria-2cia-'+new Date().toISOString().slice(0,10)+'.'+ext;
    a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const cols=['timestamp','uid','user','role','evento'];
  function csvCell(v){
    let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }
  $('#audit-export-csv').addEventListener('click',()=>download('\uFEFF'+cols.join(',')+'\n'+filtered().map(r=>cols.map(c=>csvCell(r[c])).join(',')).join('\n'),'text/csv;charset=utf-8','csv'));
  $('#audit-export-json').addEventListener('click',()=>download(JSON.stringify(filtered(),null,2),'application/json','json'));
}
async function main(){
  if(localPreview){
    loginFields.hidden=true;btn.disabled=false;btn.textContent='Abrir prévia local';say('Teste visual: sem login, sem links externos e sem envio de dados.');
    form.addEventListener('submit',async (event)=>{
      event.preventDefault();
      btn.disabled=true;say('Carregando…');
      try{await openPortal({preview:true,role:'admin'});}catch(e){say('Prévia não disponível. Execute o servidor local fornecido.');btn.disabled=false;}
    });
    return;
  }
  if(!navigator.onLine){say('Conecte-se à internet para acessar.');return;}
  if(!['apiKey','authDomain','projectId','databaseURL','storageBucket','appId'].every(key=>typeof firebaseConfig[key]==='string'&&firebaseConfig[key].trim())){
    say('Aplicativo preparado. Acesso ainda não configurado no Firebase.');return;
  }
  try {
    const [appMod,authMod,dbMod,storageMod]=await Promise.all(['app','auth','database','storage'].map(name=>import(sdk+'firebase-'+name+'.js')));
    const app=appMod.initializeApp(firebaseConfig);
    const auth=authMod.getAuth(app);
    await authMod.setPersistence(auth,authMod.inMemoryPersistence);
    fb={authMod,auth,dbMod,db:dbMod.getDatabase(app),storageMod,storage:storageMod.getStorage(app)};
    say('Informe seu usuário e sua senha.');btn.disabled=false;userField.disabled=false;passField.disabled=false;
  }catch(e){say('Não foi possível inicializar o acesso. Verifique o Firebase e a conexão.');return;}
  form.addEventListener('submit',async(event)=>{
    event.preventDefault();
    if(btn.disabled) return;
    const email=accountEmail(userField.value);
    const password=passField.value;
    if(!email || !password){say('Informe um usuário e uma senha válidos.');return;}
    btn.disabled=true;userField.disabled=true;passField.disabled=true;say('Aguarde a autenticação…');
    try{
      const result=await fb.authMod.signInWithEmailAndPassword(fb.auth,email,password);
      passField.value='';
      const claims=(await result.user.getIdTokenResult(true)).claims;
      if(!roleOk(claims.portal2ciaRole) || claims.firebase?.sign_in_provider!=='password'){await lock('Conta autenticada, porém sem autorização da Companhia. Solicite sua liberação.');return;}
      say('Carregando o portal…');await openPortal({preview:false,role:claims.portal2ciaRole,user:result.user});
    }catch(e){
      const message=e?.code==='auth/too-many-requests'?'Muitas tentativas. Aguarde antes de tentar novamente.':
      e?.code==='auth/network-request-failed'?'Falha de conexão. Tente novamente mais tarde.':
      'Usuário ou senha incorretos, ou conta sem acesso.';
      await lock(message);
    }
  });
}
main();
