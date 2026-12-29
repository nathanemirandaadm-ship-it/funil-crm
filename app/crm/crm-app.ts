// @ts-nocheck
// Lógica do CRM (interface + dados). Recebe o cliente Supabase do navegador.
let started=false;
export function start(sb,me,admin){
if(started)return;started=true;

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS=[{k:'novo',n:'Novo'},{k:'contato',n:'Em contato'},{k:'qualificado',n:'Qualificado'}];
const OS=[{k:'diagnostico',n:'Diagnóstico',p:.1},{k:'proposta',n:'Proposta',p:.4},{k:'negociacao',n:'Negociação',p:.7}];
const PROB={diagnostico:.1,proposta:.4,negociacao:.7,ganho:1,perdido:0};
const LBL={novo:'Novo',contato:'Em contato',qualificado:'Qualificado',desqualificado:'Descartado',diagnostico:'Diagnóstico',proposta:'Proposta',negociacao:'Negociação',ganho:'Ganha',perdido:'Perdida'};
const ORIGENS=['WhatsApp','Instagram','Indicação','Site','LinkedIn','Evento','Ligação','E-mail','Outro'];
const FD=[['empresa','Nome da empresa'],['telefone','Telefone','tel'],['email','E-mail','email'],['instagram','Instagram'],['nome','Nome do contato'],['cargo','Cargo'],['segmento','O que faz'],['cidade','Cidade ou bairro'],['site','Site'],['origem','Origem','origem'],['temp','Temperatura','temp'],['valor','Valor estimado (R$)','number'],['dataFechamento','Previsão de fechamento','date'],['proximaAcao','Próxima ação'],['proximaData','Para quando','date'],['interesse','O que a pessoa procura','area']];
const NF=['empresa','telefone','email','instagram','nome','cargo','segmento','cidade','site','origem','temp','valor','interesse'];
const TEMPS=[['','Automática'],['quente','Quente'],['morno','Morno'],['frio','Frio'],['junk','Junk']];
const COLS=['leads','atividades','tarefas','notas','membros'];
const S={leads:{},atividades:{},tarefas:{},notas:{},membros:{}};
let dist={modo:'manual',pessoas:[]},distSujo=false,loaded={},localMode=false,convites=[];const myId=me;
let cur=null,pathSel=null,editing=false,editNote=null,delArm=false,opView='kan';

const brl=n=>(+n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const plusDays=n=>{const d=new Date();d.setDate(d.getDate()+(+n||0));return ymd(d)};
const fmtD=s=>{if(!s)return'';const[y,m,d]=s.split('-');return d+'/'+m+'/'+y.slice(2)};
const fmtT=t=>{const d=new Date(t);return pad(d.getDate())+'/'+pad(d.getMonth()+1)+' às '+pad(d.getHours())+':'+pad(d.getMinutes())};
const monthStart=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1).getTime()};
const dayStart=()=>{const d=new Date();d.setHours(0,0,0,0);return d.getTime()};
const uid=()=>crypto.randomUUID();
const clean=o=>JSON.parse(JSON.stringify(o));
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,3200)}
function status(m){$('#status').textContent=m||''}

/* ---------- modelo ---------- */
const OLD={novo:['lead','novo'],qualificado:['lead','qualificado'],contato:['lead','contato'],proposta:['oportunidade','proposta'],negociacao:['oportunidade','negociacao'],ganho:['oportunidade','ganho'],perdido:['oportunidade','perdido']};
function norm(l){if(!l.tipo){const o=OLD[l.etapa||'novo']||OLD.novo;l.tipo=o[0];if(o[0]==='lead')l.status=o[1];else l.estagio=o[1]}return l}
const L=()=>Object.values(S.leads).map(norm);
const isLead=l=>l.tipo!=='oportunidade';
const stageOf=l=>isLead(l)?(l.status||'novo'):(l.estagio||'diagnostico');
const isClosed=l=>['desqualificado','ganho','perdido'].includes(stageOf(l));
const openLeadR=l=>isLead(l)&&l.status!=='desqualificado';
const openOpp=l=>!isLead(l)&&!['ganho','perdido'].includes(l.estagio);
const title=l=>l.empresa||l.nome||(isLead(l)?'Sem nome':'Oportunidade');
const origemN=o=>/^site\b/i.test(o||'')?'Site':(o||'');
const doSite=l=>l.ia?.site||(l.ia?.fonte==='diagnostico_site'?l.ia:null);
// Instagram: aceita @perfil, perfil ou link, e guarda sempre como @perfil
const igN=v=>{v=String(v||'').trim();if(!v)return'';const m=v.match(/instagram\.com\/([a-z0-9._]+)/i);if(m)return'@'+m[1].toLowerCase();return/^@?[a-z0-9._]{1,30}$/i.test(v)?'@'+v.replace(/^@/,'').toLowerCase():v};
const igA=v=>{const u=igN(v);return/^@[a-z0-9._]+$/.test(u)?`<a href="https://www.instagram.com/${u.slice(1)}/" target="_blank" rel="noopener">${esc(u)}</a>`:esc(v||'')};
const mailA=v=>/^[^\s@]+@[^\s@]+$/.test(v||'')?`<a href="mailto:${esc(v)}">${esc(v)}</a>`:esc(v||'');
const telA=v=>{const d=String(v||'').replace(/\D/g,'');if(/^0[38]00/.test(d))return`<a href="tel:${d}">${esc(v)}</a>`;const n=d.length>=10&&d.length<=11?'55'+d:d,m=n.match(/^55(\d{2})(\d{4,5})(\d{4})$/),t=m?`(${m[1]}) ${m[2]}-${m[3]}`:v;return n.length>=12?`<a href="https://wa.me/${n}" target="_blank" rel="noopener">${esc(t)}</a>`:esc(v||'')};
const tempN={quente:'Quente',morno:'Morno',frio:'Frio',junk:'Junk'};
// Temperatura automática: conta os canais que funcionam (celular, e-mail e Instagram). A escolha feita à mão sempre vale mais.
const sinais=l=>({nome:!!title2(l),cel:/^\d{2}9\d{8}$/.test(fone(l.telefone)),fixo:fone(l.telefone).length>=10&&!/^\d{2}9\d{8}$/.test(fone(l.telefone)),email:/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(l.email||''),insta:/^@[a-z0-9._]+$/.test(igN(l.instagram))});
const title2=l=>(l.empresa||l.nome||'').trim();
let rep=new Map();
function achaRepetidos(){rep=new Map();const g=new Map(),pai=new Map(),cor=id=>{while(pai.get(id)!==id)id=pai.get(id);return id},ls=L().filter(isLead);
  for(const l of ls){pai.set(l.id,l.id);const t=fone(l.telefone).length>=10?fone(l.telefone):'',i=igN(l.instagram),n=title2(l).toLowerCase();
    for(const k of [t&&i&&t+i,t&&n&&t+n,i&&n&&i+n])if(k){if(g.has(k))pai.set(cor(l.id),cor(g.get(k)));else g.set(k,l.id)}}
  const nota=l=>{const s=sinais(l);return (S.atividades&&trab.has(l.id)?10:0)+(stageOf(l)!=='novo'?10:0)+(/^site\b/i.test(l.origem||'')?5:0)+s.cel+s.email+s.insta},trab=new Set(Object.values(S.atividades).filter(a=>a.tipo!=='criacao'&&a.tipo!=='dono').map(a=>a.leadId)),fam=new Map();
  for(const l of ls){const c=cor(l.id);fam.has(c)?fam.get(c).push(l):fam.set(c,[l])}
  for(const f of fam.values())if(f.length>1){f.sort((a,b)=>nota(b)-nota(a)||(a.criado||0)-(b.criado||0)||(a.id<b.id?-1:1));for(const l of f.slice(1))rep.set(l.id,f[0].id)}}
function auto(l){const s=sinais(l);if(/^site\b/i.test(l.origem||''))return'quente';if(!s.nome||!(s.cel||s.fixo||s.email||s.insta)||rep.has(l.id))return'junk';return s.cel&&s.email&&s.insta?'quente':s.cel&&(s.email||s.insta)?'morno':'frio'}
const temp=l=>tempN[l.temp]?l.temp:isLead(l)?auto(l):'';
const ehJunk=l=>isLead(l)&&temp(l)==='junk';
const juntar=a=>a.length>1?a.slice(0,-1).join(', ')+' e '+a[a.length-1]:a[0]||'';
function porque(l){const s=sinais(l),tem=[s.cel&&'celular',s.fixo&&'telefone fixo',s.email&&'e-mail',s.insta&&'Instagram'].filter(Boolean),falta=[!s.nome&&'nome',!s.cel&&'celular',!s.email&&'e-mail',!s.insta&&'Instagram'].filter(Boolean);
  if(/^site\b/i.test(l.origem||''))return'Pediu contato pelo site.';
  if(rep.has(l.id))return`Repetido de <a href="#r-${esc(rep.get(l.id))}">${esc(title(S.leads[rep.get(l.id)]||{}))}</a>, que está mais completo ou chegou antes.`;
  return(tem.length?'Tem '+juntar(tem)+'.':'Não tem nenhum contato que funcione.')+(falta.length?' Falta '+juntar(falta)+'.':' Cadastro completo.')}
const tempTag=l=>{const t=temp(l);return t?`<span class="sc ${t}">${t==='junk'&&!l.temp&&rep.has(l.id)?'Repetido':tempN[t]}</span>`:''};
const fone=v=>{const d=String(v||'').replace(/\D/g,'');return d.length>=12&&d.startsWith('55')?d.slice(2):d};
const igual=f=>L().find(l=>(fone(f.telefone).length>=10&&fone(l.telefone)===fone(f.telefone))||(f.email&&l.email&&l.email.toLowerCase()===f.email.toLowerCase())||(f.instagram&&igN(l.instagram)===igN(f.instagram)));
const nm=id=>!id?'Sem responsável':(S.membros[id]?.nome||S.membros[id]?.email?.split('@')[0]||(id===myId?'Você':'Colega'));
const autor=id=>id?nm(id):'CRM';
const ini=id=>{const n=nm(id).trim().split(/\s+/);return((n[0]?.[0]||'?')+(n[1]?.[0]||'')).toUpperCase()};
const av=id=>!id?'<span class="av" style="background:var(--line);color:var(--mute)" title="Sem responsável">—</span>':`<span class="av" title="${esc(nm(id))}">${esc(ini(id))}</span>`;
const actsOf=id=>Object.values(S.atividades).filter(a=>a.leadId===id).sort((a,b)=>b.t-a.t);
const tasksOf=id=>Object.values(S.tarefas).filter(t=>t.leadId===id);
const notesOf=id=>Object.values(S.notas).filter(n=>n.leadId===id).sort((a,b)=>(b.editadoEm||b.t)-(a.editadoEm||a.t));
function team(){return Object.keys(S.membros)}

/* ---------- gravação (Supabase) ---------- */
const snake=k=>k.replace(/[A-Z]/g,c=>'_'+c.toLowerCase()),camel=k=>k.replace(/_([a-z])/g,(_,c)=>c.toUpperCase());
const toDb=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined).map(([k,v])=>[snake(k),v===''?null:v]));
const fromDb=r=>{const o={};for(const[k,v]of Object.entries(r)){if(v===null)continue;o[camel(k)]=(k==='valor'&&v!=null)?Number(v):v}return o};
function persist(){}
// Antes de rodar a migração 003, o banco ainda não tem o campo Instagram nem a distribuição.
// Nesse intervalo o @perfil fica guardado em "site", e a própria migração o move para o campo certo.
let bancoNovo=true;
const linhaDb=(col,o)=>{const d=toDb(o);if(col==='leads'&&!bancoNovo&&'instagram'in d){if(d.instagram&&!d.site)d.site=d.instagram;delete d.instagram}return d};
function fail(e){toast('Não foi possível salvar: '+(e?.message||'sem permissão'));load()}
async function put(col,o){S[col][o.id]=o;schedule();const{error}=await sb.from(col).upsert(linhaDb(col,o));if(error)fail(error)}
async function patch(col,id,f){const o=S[col][id];if(!o)return;Object.assign(o,f);schedule();const{error}=await sb.from(col).update(linhaDb(col,f)).eq('id',id);if(error)fail(error)}
async function remove(col,id){delete S[col][id];schedule();const{error}=await sb.from(col).delete().eq('id',id);if(error)fail(error)}
function act(leadId,tipo,texto,extra){return put('atividades',{id:uid(),leadId,tipo,texto:texto||'',autor:myId,t:Date.now(),...(extra||{})})}
function touch(id,f){return patch('leads',id,{...(f||{}),atualizado:Date.now(),atualizadoPor:myId})}
function resolveNames(){}

/* ---------- roteamento ---------- */
const VIEWS=['inicio','leads','oportunidades','tarefas','configuracoes'];
let view='inicio';
function route(){
  const h=location.hash.slice(1);
  if(h.startsWith('r-')){if(cur!==h.slice(2)){cur=h.slice(2);pathSel=null;editing=false;editNote=null;delArm=false;$('#aDel').textContent='Excluir';$('#dForm').hidden=true;$('#dView').hidden=false;$('#closeBox').hidden=true;$('#msgForm').reset();canal();tab('atividade');scrollTo(0,0)}view='record'}
  else{view=VIEWS.includes(h)?h:'inicio';cur=null}
  $$('.view').forEach(s=>s.hidden=s.dataset.view!==view);$('#novoTopo').hidden=view==='leads';
  const rec=view==='record'?S.leads[cur]:null;const tabK=view==='record'?(rec&&!isLead(norm(rec))?'oportunidades':'leads'):view;
  $$('.tabs a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+tabK));
  render();
}
addEventListener('hashchange',route);
const go=id=>{location.hash='r-'+id};

/* ---------- render ---------- */
let rq=0;function schedule(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;render()})}
function render(){
  $('#meName').textContent=myId==='local'?'Você':nm(myId);$('#meAv').textContent=myId==='local'?'?':ini(myId);
  fillOwners();achaRepetidos();
  ({inicio:rHome,leads:rLeads,oportunidades:rOpps,tarefas:rTasks,configuracoes:rConfig,record:rRecord}[view]||(()=>{}))();
  resolveNames();
}
function fillOwners(){
  const ids=team();const o=ids.map(i=>`<option value="${esc(i)}">${esc(nm(i))}${i===myId?' (você)':''}</option>`).join('');
  const auto=dist.modo!=='manual';
  for(const [s,blank] of [['#tk_dono',0],['#n_dono',1],['#csvDono',1],['#rOwner',1]]){const el=$(s);if(!el||document.activeElement===el)continue;const nova=!el.options.length,v=el.value||(s==='#rOwner'||!nova&&blank?'':myId);el.innerHTML=o+(blank?`<option value="">${s!=='#rOwner'&&auto?'Distribuir automaticamente':'Sem responsável'}</option>`:'');el.value=v;if(el.value!==v&&s!=='#rOwner')el.value=myId}
}

// Quem precisa de contato hoje: do próprio usuário ou ainda sem responsável, do mais urgente para o menos.
function paraHoje(){
  const t=today(),falou=new Set(Object.values(S.atividades).filter(a=>a.tipo==='ligacao'||a.tipo==='mensagem').map(a=>a.leadId)),r=[];
  for(const l of L()){if(!(openLeadR(l)||openOpp(l))||(l.dono&&l.dono!==myId)||(ehJunk(l)&&!l.proximaData))continue;
    const dias=Math.floor((Date.now()-(l.atualizado||l.criado||Date.now()))/864e5);
    if(l.proximaData&&l.proximaData<t)r.push({l,p:0,late:1,t:'Atrasada desde '+fmtD(l.proximaData)+': '+(l.proximaAcao||'próxima ação')});
    else if(isLead(l)&&(l.status||'novo')==='novo'&&!falou.has(l.id)&&!l.proximaData)r.push({l,p:{quente:1,morno:3}[temp(l)]||3.5,t:(/^site/i.test(l.origem||'')?'Chegou pelo site':'Lead novo')+' e ainda não teve contato'});
    else if(l.proximaData===t)r.push({l,p:2,t:'Hoje: '+(l.proximaAcao||'próxima ação')});
    else if(openOpp(l)&&l.dataFechamento&&l.dataFechamento<t)r.push({l,p:2,late:1,t:'A previsão de fechamento era '+fmtD(l.dataFechamento)});
    else if(!l.proximaData&&dias>=7)r.push({l,p:4,t:'Parado há '+dias+' dias'})}
  return r.sort((a,b)=>a.p-b.p||(b.l.criado||0)-(a.l.criado||0))}
function rHome(){
  const ls=L(),opps=ls.filter(openOpp),ms=monthStart(),acts=Object.values(S.atividades);
  $('#kFc').textContent=brl(opps.reduce((s,o)=>s+(+o.valor||0)*(PROB[o.estagio]||0),0));
  $('#kPipe').textContent=brl(opps.reduce((s,o)=>s+(+o.valor||0),0));$('#kPipeN').textContent=opps.length+(opps.length===1?' oportunidade aberta':' oportunidades abertas');
  const won=ls.filter(l=>l.estagio==='ganho'&&(l.fechadoEm||0)>=ms);$('#kWon').textContent=brl(won.reduce((s,o)=>s+(+o.valor||0),0));$('#kWonN').textContent=won.length+(won.length===1?' venda':' vendas');
  const ol=ls.filter(l=>openLeadR(l)&&!ehJunk(l));$('#kLeads').textContent=ol.length;$('#kLeadsN').textContent=ol.filter(l=>temp(l)==='quente').length+' quentes · '+ol.filter(l=>!l.dono).length+' sem responsável';
  const ds=dayStart(),calls=acts.filter(a=>a.tipo==='ligacao'&&a.t>=ds);$('#kCalls').textContent=calls.length;{const n=calls.filter(a=>a.autor===myId).length;$('#kCallsN').textContent=n===1?'1 feita por você':n+' feitas por você'};
  const my=Object.values(S.tarefas).filter(t=>!t.feita&&t.dono===myId).sort((a,b)=>(a.data||'9')<(b.data||'9')?-1:1).slice(0,8);
  $('#hTasks').innerHTML=my.map(taskLi).join('')||'<li class="mute">Você não tem tarefas em aberto.</li>';
  const h=new Date().getHours();$('#ola').textContent=(h<12?'Bom dia':h<18?'Boa tarde':'Boa noite')+(S.membros[myId]?.nome?', '+S.membros[myId].nome.split(' ')[0]:'')+'!';
  const hoje=paraHoje();$('#olaSub').textContent=!loaded.leads?'':hoje.length?(hoje.length===1?'Tem 1 contato':'Tem '+hoje.length+' contatos')+' esperando você hoje.':'Tudo em dia por aqui.';
  $('#hojeN').textContent=hoje.length>6?'6 de '+hoje.length:'';
  $('#hojeList').innerHTML=hoje.slice(0,6).map(x=>`<li><a href="#r-${esc(x.l.id)}"><b>${esc(title(x.l))}</b><span class="${x.late?'late':'mute'}">${esc(x.t)}</span></a>${x.l.telefone?telA(x.l.telefone):''}</li>`).join('')||'<li class="mute">Ninguém esperando contato agora.</li>';
  const ids=team();const rows=ids.map(id=>{const a=acts.filter(x=>x.autor===id&&x.t>=ms);return{id,lig:a.filter(x=>x.tipo==='ligacao').length,q:a.filter(x=>x.tipo==='mensagem').length,c:a.filter(x=>x.tipo==='conversao').length,v:a.filter(x=>x.tipo==='ganho').reduce((s,x)=>s+(+x.valor||0),0)}}).sort((a,b)=>b.v-a.v||b.lig-a.lig);
  $('#hBoard').innerHTML=rows.map(r=>`<tr><td>${av(r.id)} ${esc(nm(r.id))}${r.id===myId?' <span class="mute">(você)</span>':''}</td><td class="n">${r.lig}</td><td class="n">${r.q}</td><td class="n">${r.c}</td><td class="n">${brl(r.v)}</td></tr>`).join('')||'<tr><td colspan="5" class="mute">Ainda sem atividade neste mês.</td></tr>';
  const feed=acts.filter(a=>S.leads[a.leadId]).sort((a,b)=>b.t-a.t).slice(0,14);
  $('#hFeed').innerHTML=feed.map(a=>`<li>${av(a.autor)}<div>${esc(autor(a.autor))} ${esc(verb(a))} <a href="#r-${esc(a.leadId)}">${esc(title(norm(S.leads[a.leadId])))}</a><small>${fmtT(a.t)}</small></div></li>`).join('')||'<li class="mute">As ligações, mensagens e vendas da equipe aparecem aqui.</li>';
}
function verb(a){return{ligacao:'registrou uma ligação ('+(a.resultado||'').toLowerCase()+') com',mensagem:'escreveu por '+(a.canal||'mensagem')+' para',ia:'avaliou',etapa:'mudou a etapa de',conversao:'abriu uma oportunidade com',ganho:'vendeu '+brl(a.valor)+' para',perda:'marcou como perdida',tarefa:'concluiu uma tarefa de',criacao:'cadastrou',dono:a.texto==='Distribuição automática'?'distribuiu para '+nm(a.novoDono)+' o lead':'trocou o responsável de',nota:'anotou em'}[a.tipo]||'atualizou'}
function taskLi(t){const l=S.leads[t.leadId];const late=t.data&&t.data<today()&&!t.feita;return `<li><input type="checkbox" data-tk="${esc(t.id)}" ${t.feita?'checked':''} aria-label="Concluir tarefa"><div><b>${esc(t.titulo)}</b>${l?` · <a href="#r-${esc(t.leadId)}">${esc(title(norm(l)))}</a>`:''}<br><span class="small ${late?'late':'mute'}">${t.data?(late?'Atrasada · ':'')+fmtD(t.data):'Sem data'} · ${esc(nm(t.dono))}</span></div></li>`}

const vale=l=>openLeadR(l)&&!ehJunk(l),ORD={quente:0,morno:1,frio:2,junk:3};
function lvRows(){
  const v=$('#lvSel').value,q=$('#lvQ').value.trim().toLowerCase();
  return L().filter(isLead).filter(l=>({abertos:vale(l),meus:vale(l)&&l.dono===myId,quentes:openLeadR(l)&&temp(l)==='quente',mornos:openLeadR(l)&&temp(l)==='morno',frios:openLeadR(l)&&temp(l)==='frio',junk:openLeadR(l)&&ehJunk(l),novos:vale(l)&&(l.status||'novo')==='novo',site:openLeadR(l)&&/^site/i.test(l.origem||''),semdono:openLeadR(l)&&!l.dono,desq:l.status==='desqualificado',todos:true}[v]))
   .filter(l=>!q||[l.empresa,l.telefone,l.email,l.instagram,l.nome,l.segmento,l.cidade,origemN(l.origem)].join(' ').toLowerCase().includes(q)).sort((a,b)=>ORD[temp(a)]-ORD[temp(b)]||(b.criado||0)-(a.criado||0));
}
function rLeads(){
  const rows=lvRows();$('#lvCount').textContent=rows.length+(rows.length===1?' lead':' leads')+', dos mais quentes para os mais frios';const jk=L().filter(l=>openLeadR(l)&&ehJunk(l)).length;$('#lvJunk').hidden=!jk||!['abertos','meus','novos'].includes($('#lvSel').value);$('#lvJunk').textContent='Ver '+jk+' em junk';
  $('#lvBody').innerHTML=rows.map(l=>`<tr data-id="${esc(l.id)}"><td><a href="#r-${esc(l.id)}">${esc(title(l))}</a>${l.exemplo?'<span class="ex">exemplo</span>':''}<br><span class="small mute">${esc([l.empresa?l.nome:'',origemN(l.origem)].filter(Boolean).join(' · '))}</span></td><td style="white-space:nowrap">${telA(l.telefone)}</td><td class="quebra">${mailA(l.email)}</td><td class="quebra">${igA(l.instagram)}</td><td>${esc(LBL[l.status||'novo'])}</td><td>${tempTag(l)}</td><td>${esc(nm(l.dono))}</td><td>${esc(l.proximaAcao)}${l.proximaData?` <span class="${l.proximaData<today()?'late':'mute'}">(${fmtD(l.proximaData)})</span>`:''}</td></tr>`).join('')||'<tr><td colspan="8" class="mute">Nenhum lead aqui. Troque o filtro ou cadastre um novo.</td></tr>';
}
function opRows(){
  const v=$('#opSel').value,q=$('#opQ').value.trim().toLowerCase(),ms=monthStart(),me=new Date(),mEnd=ymd(new Date(me.getFullYear(),me.getMonth()+1,0)),mSt=ymd(new Date(ms));
  return L().filter(l=>!isLead(l)).filter(o=>({abertas:openOpp(o),minhas:openOpp(o)&&o.dono===myId,mes:openOpp(o)&&o.dataFechamento>=mSt&&o.dataFechamento<=mEnd,ganhas:o.estagio==='ganho',perdidas:o.estagio==='perdido',todas:true}[v]))
   .filter(o=>!q||[o.nome,o.empresa,o.segmento].join(' ').toLowerCase().includes(q));
}
function rOpps(){
  const rows=opRows(),sum=a=>a.reduce((s,o)=>s+(+o.valor||0),0);
  $('#opCount').textContent=rows.length+(rows.length===1?' oportunidade':' oportunidades')+', '+brl(sum(rows));
  $('#opKanW').hidden=opView!=='kan';$('#opListW').hidden=opView==='kan';
  const kcols=[...OS,{k:'ganho',n:'Ganhas',p:1},{k:'perdido',n:'Perdidas',p:0}];
  if(opView==='kan')$('#opKanW').innerHTML=kcols.map(s=>{const os=rows.filter(o=>(o.estagio||'diagnostico')===s.k).sort((a,b)=>(+b.valor||0)-(+a.valor||0));return `<div class="kcol" data-k="${s.k}"><div class="kh"><b>${s.n}</b><span>${os.length} · ${brl(sum(os))}</span></div><div class="kcards">${os.map(o=>`<article class="kc" draggable="true" data-id="${esc(o.id)}" tabindex="0"><b>${esc(title(o))}</b><span class="mute">${esc(o.nome||'')}</span><div class="r"><strong>${brl(o.valor)}</strong>${tempTag(o)}</div><div class="r"><span class="${o.dataFechamento&&o.dataFechamento<today()&&openOpp(o)?'late':'mute'}">${o.dataFechamento?fmtD(o.dataFechamento):'Sem previsão'}</span>${av(o.dono)}</div></article>`).join('')||'<p class="empty">Nenhuma nesta etapa</p>'}</div></div>`}).join('');
  else $('#opBody').innerHTML=rows.map(o=>`<tr data-id="${esc(o.id)}"><td><a href="#r-${esc(o.id)}">${esc(title(o))}</a></td><td>${esc(LBL[o.estagio||'diagnostico'])}</td><td class="n">${brl(o.valor)}</td><td class="n">${Math.round((PROB[o.estagio]??.1)*100)}%</td><td>${fmtD(o.dataFechamento)}</td><td>${esc(nm(o.dono))}</td></tr>`).join('')||'<tr><td colspan="6" class="mute">Nenhuma oportunidade aqui. Elas nascem quando um lead avança.</td></tr>';
}
function rTasks(){
  const v=$('#tkSel').value;const ts=Object.values(S.tarefas).filter(t=>({minhas:!t.feita&&t.dono===myId,todas:!t.feita,atrasadas:!t.feita&&t.data&&t.data<today(),feitas:t.feita}[v])).sort((a,b)=>v==='feitas'?(b.feitaEm||0)-(a.feitaEm||0):((a.data||'9')<(b.data||'9')?-1:1));
  $('#tkList').innerHTML=ts.map(taskLi).join('')||'<li class="mute">Nenhuma tarefa aqui.</li>';
  $('#tkCount').textContent=ts.length+(ts.length===1?' tarefa':' tarefas');
}
function rConfig(){
  $('#teamList').innerHTML=team().map(id=>`<li>${av(id)}<div>${esc(nm(id))}${id===myId?' <span class="mute">(você)</span>':''}<small>${S.membros[id]?.papel==='admin'?'Administração':'Vendas'} · ${abertos(id)} em aberto</small></div></li>`).join('')||'<li class="mute">Por enquanto, só você.</li>';
  const ex=L().filter(l=>l.exemplo).length;$('#exBox').hidden=!ex;$('#exInfo').textContent=ex?ex+' contatos de exemplo. Ao remover, saem também as tarefas, anotações e atividades deles.':'';$('#clearEx').hidden=!ex;
  rDist();
}
const abertos=id=>L().filter(l=>!l.exemplo&&l.dono===id&&(openLeadR(l)||openOpp(l))).length;
const semDono=()=>L().filter(l=>!l.exemplo&&openLeadR(l)&&!l.dono).length;
function rDist(){
  if(!distSujo){const r=$(`input[name=dmodo][value="${dist.modo||'manual'}"]`);if(r)r.checked=true;
    $('#distLista').innerHTML=team().map(id=>`<li><label><input type="checkbox" value="${esc(id)}" ${(dist.pessoas||[]).includes(id)?'checked':''} ${admin&&bancoNovo?'':'disabled'}>${av(id)} ${esc(nm(id))}<small>${abertos(id)} em aberto</small></label></li>`).join('');
    $('#distFixo').innerHTML=team().map(id=>`<option value="${esc(id)}" ${dist.fixo===id?'selected':''}>${esc(nm(id))}</option>`).join('')}
  const modo=$('input[name=dmodo]:checked')?.value||'manual';
  $('#distPessoas').hidden=!['rodizio','carga'].includes(modo);$('#distFixoW').hidden=modo!=='fixo';
  $('#distSalvar').hidden=!admin;$$('#distModos input,#distFixo').forEach(e=>e.disabled=!admin||!bancoNovo);
  if(!admin)$('#distMsg').textContent='Só quem é da administração muda a distribuição.';
  if(!bancoNovo){$$('#distForm input,#distForm select,#distForm button').forEach(e=>e.disabled=true);$('#distMsg').textContent='Para ligar a distribuição, falta rodar a atualização do banco.'}
  else $('#distSalvar').disabled=false,$('#distAgora').disabled=false;
  const n=semDono();$('#distAgoraW').hidden=!admin||!n||dist.modo==='manual'||distSujo;$('#distSem').textContent=n+(n===1?' lead em aberto está sem responsável.':' leads em aberto estão sem responsável.');
}

/* ---------- registro ---------- */
function rRecord(){
  const raw=S.leads[cur];
  if(!raw){$('#rName').textContent=loaded.leads||localMode?'Contato não encontrado':'Carregando…';$('#rHl').innerHTML='';return}
  const l=norm(raw),lead=isLead(l);
  const vo=$('#rVolta');vo.href=lead?'#leads':'#oportunidades';vo.textContent=lead?'‹ Leads':'‹ Oportunidades';$$('#rTemp button').forEach(b=>{b.classList.toggle('on',b.dataset.v===temp(l));b.setAttribute('aria-pressed',b.dataset.v===temp(l))});
  $('#rTempPq').innerHTML=l.temp==='quente'&&/^site\b/i.test(l.origem||'')?'Pediu contato pelo site.':l.temp?`Escolhida pela equipe. ${lead?'<button class="link" type="button" id="tAuto">Voltar para a automática</button>':''}`:lead?'Automática. '+porque(l):'Escolha quando fizer sentido.';
  $('#rType').textContent=lead?'Lead':'Oportunidade';$('#rName').textContent=title(l);
  $('#aConvert').hidden=!lead||l.status==='desqualificado';
  const id4=[['Empresa',esc(l.empresa||'—')],['Telefone',telA(l.telefone)||'—'],['E-mail',mailA(l.email)||'—'],['Instagram',igA(l.instagram)||'—']];
  const hl=lead?[...id4,['Origem',esc(origemN(l.origem)||'—')],['Responsável',esc(nm(l.dono))]]
    :[...id4,['Valor',brl(l.valor)],['Previsão',esc(fmtD(l.dataFechamento)||'—')],['Chance',Math.round((PROB[l.estagio]??.1)*100)+'%'],['Responsável',esc(nm(l.dono))]];
  $('#rHl').innerHTML=hl.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  rPath(l);
  $('#rGuide').innerHTML=l.proximaAcao?`<b>Próxima ação:</b> ${esc(l.proximaAcao)}${l.proximaData?` <span class="${l.proximaData<today()?'late':'mute'}">· ${fmtD(l.proximaData)}</span>`:''}`:'<span class="mute">Defina a próxima ação ao salvar uma ligação ou em Dados.</span>';
  const el=$('#rOwner');if(document.activeElement!==el)el.value=l.dono||'';
  // timeline
  const tks=tasksOf(l.id),open=tks.filter(t=>!t.feita).sort((a,b)=>(a.data||'9')<(b.data||'9')?-1:1);
  $('#tlNext').innerHTML=open.map(t=>`<li class="ti t-task"><span class="tico">T</span><div><input type="checkbox" data-tk="${esc(t.id)}" aria-label="Concluir"><b>${esc(t.titulo)}</b><small class="${t.data&&t.data<today()?'late':''}">${t.data?(t.data<today()?'Atrasada · ':'Vence ')+fmtD(t.data):'Sem data'} · atribuída a ${esc(nm(t.dono))}</small></div></li>`).join('')||'<li class="mute small">Nada pendente.</li>';
  const acts=actsOf(l.id).map(a=>({t:a.t,h:actLi(a)}));(l.notas||[]).forEach(n=>acts.push({t:n.t,h:`<li class="ti t-${esc(n.tipo||'nota')}"><span class="tico">H</span><div><b>${esc(n.txt)}</b><small>${fmtT(n.t)} · registro antigo</small></div></li>`}));
  $('#tlPast').innerHTML=acts.sort((a,b)=>b.t-a.t).map(x=>x.h).join('')||'<li class="mute small">As ligações e mensagens vão aparecer aqui.</li>';
  $('#rTkN').textContent='('+open.length+')';
  $('#rTasks').innerHTML=open.slice(0,6).map(t=>`<li><input type="checkbox" data-tk="${esc(t.id)}" aria-label="Concluir"><div><b>${esc(t.titulo)}</b><br><span class="small ${t.data&&t.data<today()?'late':'mute'}">${t.data?fmtD(t.data):'Sem data'} · ${esc(nm(t.dono))}</span></div></li>`).join('')||'<li class="mute small">Nenhuma.</li>';
  // detalhes
  if(!editing){
    $('#dView').innerHTML=FD.filter(([k])=>lead?k!=='dataFechamento':true).map(([k,n,t])=>{let v=l[k];if(t==='number')v=v?brl(v):'';else if(t==='temp')v=tempN[temp(l)]||'';else if(t==='date')v=fmtD(v);else if(t==='origem')v=origemN(v);const link=k==='telefone'?telA(v):k==='email'?mailA(v):k==='instagram'?igA(v):k==='site'&&/^https:\/\//.test(v||'')?`<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>`:esc(v||'');return `<div class="${t==='area'?'w':''}"><dt>${n}</dt><dd>${link||'<span class="mute">—</span>'}</dd></div>`}).join('')+(l.motivoPerda?`<div class="w"><dt>Motivo</dt><dd>${esc(l.motivoPerda)}</dd></div>`:'');
  }
  const st0=doSite(l);$('#siteBox').hidden=!st0?.resumo;$('#siteOut').textContent=st0?.resumo||'';
  $('#sysInfo').textContent=[l.criado?(l.criadoPor?'Cadastrado por '+nm(l.criadoPor):'Chegou pelo site')+' em '+fmtT(l.criado):'',l.convertidoEm?'Virou oportunidade com '+nm(l.convertidoPor)+' em '+fmtT(l.convertidoEm):'',l.atualizado?'Última mudança por '+autor(l.atualizadoPor)+' em '+fmtT(l.atualizado):''].filter(Boolean).join(' · ');
  // notas
  const ns=notesOf(l.id);$('#nCount').textContent=ns.length?'('+ns.length+')':'';
  if(!editNote)$('#noteList').innerHTML=ns.map(n=>`<article class="nt" data-n="${esc(n.id)}"><b>${esc(n.titulo||'Sem título')}</b><p>${esc(n.corpo)}</p><small>Por ${esc(autor(n.autor))} em ${fmtT(n.t)}${n.editadoEm?' · editada por '+esc(nm(n.editadoPor))+' em '+fmtT(n.editadoEm):''}</small><div class="row"><button class="link" data-ne="${esc(n.id)}">Editar</button><button class="link" data-nd="${esc(n.id)}" style="color:var(--bad)">Excluir</button></div></article>`).join('')||'<p class="mute small">Ainda sem anotações. O que você escrever aqui, a equipe vê na hora.</p>';
}
function actLi(a){
  const T={ligacao:['L','Ligação · '+(a.resultado||'')+(a.duracao?' · '+a.duracao+' min':'')],mensagem:['M','Mensagem por '+(a.canal||'outro canal')+' · '+(a.objetivo||'')],ia:['N','Avaliação'+(a.score!=null?' · nota '+a.score:'')],etapa:['E',a.texto],conversao:['O','Virou oportunidade'],ganho:['$','Venda · '+brl(a.valor)],perda:['X','Oportunidade perdida'],tarefa:['T','Tarefa concluída · '+(a.texto||'')],criacao:['+','Lead cadastrado'],dono:['R','Agora com '+nm(a.novoDono)]}[a.tipo]||['•',a.tipo];
  const body=['etapa','tarefa'].includes(a.tipo)?'':a.texto;
  return `<li class="ti t-${esc(a.tipo)}"><span class="tico">${esc(T[0])}</span><div><b>${esc(T[1])}</b><small>${esc(autor(a.autor))} · ${fmtT(a.t)}</small>${body?`<p>${esc(body)}</p>`:''}</div></li>`;
}
function rPath(l){
  const lead=isLead(l),steps=[...(lead?LS:OS),{k:'fechado',n:lead?'Virar oportunidade':'Fechar'}],st=stageOf(l),closed=isClosed(l),ci=closed?steps.length-1:steps.findIndex(s=>s.k===st);
  const ck=(closed?'fechado':st)+l.id;if(rPath.last!==ck){rPath.last=ck;pathSel=null}
  if(!pathSel)pathSel=closed?'fechado':st;
  $('#rPath').innerHTML=steps.map((s,i)=>{let c=i<ci?'done':i===ci?'cur':'';if(s.k==='fechado'&&closed)c=st==='ganho'?'won':'lost';if(s.k===pathSel&&i!==ci)c+=' sel';const n=s.k==='fechado'&&closed?LBL[st]:s.n;return `<button class="st ${c}" data-s="${s.k}" title="${esc(n)}">${i<ci?'✓ ':''}${esc(n)}</button>`}).join('');
  const b=$('#pMark');const curK=closed?'fechado':st;
  if(pathSel==='fechado')b.textContent=closed?'Mudar o resultado':lead?'Virar ou descartar':'Ganhou ou perdeu?';
  else if(pathSel===curK){const nx=steps[ci+1];b.textContent=nx?.k==='fechado'?(lead?'Virar ou descartar':'Ganhou ou perdeu?'):'Avançar para '+nx.n}
  else b.textContent='Mover para esta etapa';
}
function tab(t){$$('.rtabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));$$('[data-p]').forEach(p=>p.hidden=p.dataset.p!==t)}
$('.rtabs').addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(b)tab(b.dataset.t)});
function ctab(c){$$('.ctabs button').forEach(b=>b.classList.toggle('on',b.dataset.c===c));$$('[data-cp]').forEach(p=>p.hidden=p.dataset.cp!==c)}
$('.ctabs').addEventListener('click',e=>{const b=e.target.closest('button[data-c]');if(b)ctab(b.dataset.c)});
$('#aCall').onclick=()=>{tab('atividade');ctab('call');$('#cl_txt').focus()};
$('#aTask').onclick=()=>{tab('atividade');ctab('task');$('#tk_tit').focus()};
$('#aNote').onclick=()=>{tab('anotacoes');$('#nt_tit').focus()};
$('#aConvert').onclick=()=>{pathSel='fechado';rPath(norm(S.leads[cur]));openClose('conv')};

async function setStage(id,k){
  const l=norm(S.leads[id]);const from=LBL[stageOf(l)];
  if(isLead(l))await touch(id,{status:k,tipo:'lead'});else await touch(id,{estagio:k,fechadoEm:null});
  await act(id,'etapa','Etapa: '+from+' → '+LBL[k]);
}
$('#rPath').addEventListener('click',e=>{const b=e.target.closest('.st');if(!b)return;pathSel=b.dataset.s;$('#closeBox').hidden=true;rPath(norm(S.leads[cur]))});
$('#pMark').onclick=async()=>{
  const l=norm(S.leads[cur]);if(!l)return;const steps=[...(isLead(l)?LS:OS),{k:'fechado'}],st=stageOf(l),closed=isClosed(l);
  let target=pathSel;if(target===(closed?'fechado':st)&&target!=='fechado')target=steps[steps.findIndex(s=>s.k===st)+1]?.k;
  if(target==='fechado'){pathSel='fechado';rPath(l);openClose(isLead(l)?'conv':'ganho');return}
  if(!target)return;await setStage(cur,target);pathSel=target;toast('Etapa atualizada');
};
function openClose(pre){
  const l=norm(S.leads[cur]);const lead=isLead(l);const box=$('#closeBox');
  box.innerHTML=lead?`<h3>O que aconteceu com este lead?</h3><div class="radios"><label><input type="radio" name="cl" value="conv" ${pre!=='desq'?'checked':''}> Virou oportunidade</label><label><input type="radio" name="cl" value="desq" ${pre==='desq'?'checked':''}> Descartar</label></div>
    <div class="fields" data-for="conv"><label>Valor (R$)<input id="cv_val" type="number" min="0" step="50" value="${esc(l.valor||'')}"></label><label>Previsão de fechamento<input id="cv_date" type="date" value="${esc(l.dataFechamento||plusDays(30))}"></label></div>
    <div class="fields" data-for="desq" hidden><label class="w">Motivo<select id="cv_mot"><option>Sem orçamento</option><option>Sem interesse</option><option>Não combina com o produto</option><option>Sem resposta</option><option>Já tem fornecedor</option><option>Outro</option></select></label></div>`
   :`<h3>Como terminou?</h3><div class="radios"><label><input type="radio" name="cl" value="ganho" ${pre!=='perdido'?'checked':''}> Ganhamos</label><label><input type="radio" name="cl" value="perdido" ${pre==='perdido'?'checked':''}> Perdemos</label></div>
    <div class="fields" data-for="ganho"><label>Valor fechado (R$)<input id="cv_val" type="number" min="0" step="50" value="${esc(l.valor||'')}"></label></div>
    <div class="fields" data-for="perdido" hidden><label class="w">Motivo<select id="cv_mot"><option>Preço</option><option>Escolheu outra empresa</option><option>Sem resposta</option><option>Adiou a decisão</option><option>Sem orçamento</option><option>Outro</option></select></label></div>`;
  box.insertAdjacentHTML('beforeend','<div class="row"><button class="btn brand" id="cvGo" type="button">Salvar</button><button class="btn" id="cvNo" type="button">Cancelar</button></div>');
  const sync=()=>{const v=box.querySelector('input[name=cl]:checked').value;box.querySelectorAll('[data-for]').forEach(f=>f.hidden=f.dataset.for!==v)};
  box.querySelectorAll('input[name=cl]').forEach(r=>r.onchange=sync);sync();box.hidden=false;
  $('#cvNo').onclick=()=>{box.hidden=true};
  $('#cvGo').onclick=async()=>{
    const v=box.querySelector('input[name=cl]:checked').value,id=cur,now=Date.now();box.hidden=true;
    if(v==='conv'){await touch(id,{tipo:'oportunidade',estagio:'diagnostico',valor:+$('#cv_val').value||0,dataFechamento:$('#cv_date').value,convertidoEm:now,convertidoPor:myId,status:'qualificado'});await act(id,'conversao','Valor '+brl($('#cv_val').value)+', previsão '+fmtD($('#cv_date').value));pathSel=null;toast('Agora é uma oportunidade')}
    else if(v==='desq'){const m=$('#cv_mot').value,from=LBL[stageOf(norm(S.leads[id]))];await touch(id,{status:'desqualificado',motivoPerda:m});await act(id,'etapa','Etapa: '+from+' → Descartado ('+m+')');toast('Lead descartado')}
    else if(v==='ganho'){const val=+$('#cv_val').value||0;await touch(id,{estagio:'ganho',valor:val,fechadoEm:now,fechadoPor:myId});await act(id,'ganho','',{valor:val});toast('Venda registrada: '+brl(val))}
    else{const m=$('#cv_mot').value;await touch(id,{estagio:'perdido',motivoPerda:m,fechadoEm:now,fechadoPor:myId});await act(id,'perda',m);toast('Oportunidade marcada como perdida')}
  };
}
$('#rOwner').onchange=async e=>{const v=e.target.value;await touch(cur,{dono:v});await act(cur,'dono','',{novoDono:v});toast(v?'Agora com '+nm(v):'Ficou sem responsável')};
$('#rTemp').addEventListener('click',async e=>{const b=e.target.closest('button[data-v]');if(!b||!cur)return;const v=S.leads[cur].temp===b.dataset.v?'':b.dataset.v;await touch(cur,{temp:v})});
$('#rTempPq').addEventListener('click',e=>{if(e.target.closest('#tAuto')&&cur)touch(cur,{temp:''})});
$('#lvJunk').onclick=()=>{$('#lvSel').value='junk';rLeads()};
const mClasse=v=>{$('#mClasse').hidden=!v;$('#shade').hidden=!v;if(v)$('#mClasse [data-fc]').focus()};
document.addEventListener('click',e=>{if(e.target.closest('[data-classe]'))mClasse(true);else if(e.target.closest('[data-fc]')||(e.target.id==='shade'&&!$('#mClasse').hidden))mClasse(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#mClasse').hidden)mClasse(false)});

// chamada, tarefa, notas
$('#callForm').addEventListener('submit',async e=>{
  e.preventDefault();const id=cur,res=$('#cl_res').value,nx=$('#cl_next').value.trim(),dt=$('#cl_date').value;
  await act(id,'ligacao',$('#cl_txt').value.trim(),{resultado:res,duracao:+$('#cl_dur').value||0});
  const l=norm(S.leads[id]);const f={};if(nx){f.proximaAcao=nx;f.proximaData=dt||plusDays(1);await put('tarefas',{id:uid(),leadId:id,titulo:nx,data:f.proximaData,dono:myId,feita:false,criadoPor:myId,t:Date.now()})}
  if(isLead(l)&&(l.status||'novo')==='novo'&&res!=='Número errado'){f.status='contato';await act(id,'etapa','Etapa: Novo → Em contato')}
  await touch(id,f);e.target.reset();toast('Ligação registrada');
});
// mensagem: abre no canal escolhido e fica no histórico
const canal=()=>{$('#bMsgAbre').textContent='Abrir no '+$('#m_canal').value};
$('#m_canal').onchange=canal;
$('#bMsgAbre').onclick=()=>{const l=S.leads[cur],c=$('#m_canal').value,t=$('#m_txt').value.trim(),n=fone(l.telefone);
  if(c==='WhatsApp'){if(n.length<10){toast('Este contato não tem telefone com DDD');return}window.open('https://wa.me/55'+n+(t?'?text='+encodeURIComponent(t):''),'_blank','noopener')}
  else if(c==='E-mail'){if(!l.email){toast('Este contato não tem e-mail');return}location.href='mailto:'+encodeURIComponent(l.email).replace('%40','@')+(t?'?body='+encodeURIComponent(t):'')}
  else{const u=igN(l.instagram);if(!/^@[a-z0-9._]+$/.test(u)){toast('Este contato não tem Instagram');return}window.open('https://www.instagram.com/'+u.slice(1)+'/','_blank','noopener')}};
$('#msgForm').addEventListener('submit',async e=>{e.preventDefault();const id=cur,l=norm(S.leads[id]);await act(id,'mensagem',$('#m_txt').value.trim().slice(0,1500),{canal:$('#m_canal').value,objetivo:$('#m_obj').value});
  if(isLead(l)&&(l.status||'novo')==='novo'){await touch(id,{status:'contato'});await act(id,'etapa','Etapa: Novo → Em contato')}else await touch(id);e.target.reset();canal();toast('Mensagem registrada')});
$('#taskForm').addEventListener('submit',async e=>{e.preventDefault();await put('tarefas',{id:uid(),leadId:cur,titulo:$('#tk_tit').value.trim(),data:$('#tk_date').value,dono:$('#tk_dono').value||myId,feita:false,criadoPor:myId,t:Date.now()});e.target.reset();fillOwners();toast('Tarefa criada')});
document.addEventListener('change',async e=>{const c=e.target.closest('input[data-tk]');if(!c)return;const t=S.tarefas[c.dataset.tk];if(!t)return;if(c.checked){await patch('tarefas',t.id,{feita:true,feitaPor:myId,feitaEm:Date.now()});await act(t.leadId,'tarefa',t.titulo);toast('Tarefa concluída')}else await patch('tarefas',t.id,{feita:false})});
$('#noteForm').addEventListener('submit',async e=>{e.preventDefault();const ti=$('#nt_tit').value.trim(),bo=$('#nt_body').value.trim();if(!ti&&!bo)return;await put('notas',{id:uid(),leadId:cur,titulo:ti,corpo:bo,autor:myId,t:Date.now()});await touch(cur);e.target.reset();toast('Anotação salva')});
$('#noteList').addEventListener('click',async e=>{
  const ed=e.target.closest('[data-ne]'),dl=e.target.closest('[data-nd]'),sv=e.target.closest('[data-ns]'),cc=e.target.closest('[data-nc]');
  if(ed){const n=S.notas[ed.dataset.ne];editNote=n.id;const card=ed.closest('.nt');card.innerHTML=`<label>Título<input id="ne_t" value="${esc(n.titulo)}"></label><label>Anotação<textarea id="ne_b" rows="6">${esc(n.corpo)}</textarea></label><div class="row"><button class="btn brand" data-ns="${esc(n.id)}">Salvar</button><button class="btn" data-nc>Cancelar</button></div>`;$('#ne_b').focus()}
  if(sv){await patch('notas',sv.dataset.ns,{titulo:$('#ne_t').value.trim(),corpo:$('#ne_b').value.trim(),editadoPor:myId,editadoEm:Date.now()});editNote=null;schedule();toast('Anotação atualizada')}
  if(cc){editNote=null;schedule()}
  if(dl){if(dl.dataset.arm){await remove('notas',dl.dataset.nd);toast('Anotação excluída')}else{dl.dataset.arm=1;dl.textContent='Confirmar exclusão'}}
});
// detalhes
$('#dFields').innerHTML=FD.map(([k,n,t])=>`<label class="${t==='area'?'w':''}">${n}${t==='area'?`<textarea id="d_${k}" rows="3"></textarea>`:t==='temp'?`<select id="d_${k}">${TEMPS.map(([v,x])=>`<option value="${v}">${x}</option>`).join('')}</select>`:t==='origem'?`<select id="d_${k}">${ORIGENS.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input id="d_${k}" type="${t==='number'?'number':t||'text'}"${t==='number'?' min="0" step="50"':''}>`}</label>`).join('');
$('#nFields').innerHTML=NF.map(k=>{const[,n,t]=FD.find(f=>f[0]===k);return `<label class="${t==='area'?'w':''}">${n}${t==='area'?`<textarea id="n_${k}" rows="3"></textarea>`:t==='temp'?`<select id="n_${k}">${TEMPS.map(([v,x])=>`<option value="${v}">${x}</option>`).join('')}</select>`:t==='origem'?`<select id="n_${k}">${ORIGENS.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input id="n_${k}" type="${t==='number'?'number':t||'text'}" autocomplete="off"${t==='number'?' min="0" step="50"':''}>`}</label>`}).join('')+'<label>Responsável<select id="n_dono"></select></label>';
$('#dEdit').onclick=()=>{const l=norm(S.leads[cur]);editing=true;FD.forEach(([k])=>{$('#d_'+k).value=l[k]??''});const os=$('#d_origem'),oa=l.origem||'Outro';os.innerHTML=[...(ORIGENS.includes(oa)?[]:[oa]),...ORIGENS].map(o=>`<option value="${esc(o)}">${esc(ORIGENS.includes(o)?o:origemN(o))}</option>`).join('');os.value=oa;$('#dForm').hidden=false;$('#dView').hidden=true;$('#d_empresa').focus()};
$('#dCancel').onclick=()=>{editing=false;$('#dForm').hidden=true;$('#dView').hidden=false;schedule()};
$('#dForm').addEventListener('submit',async e=>{e.preventDefault();const l=S.leads[cur],f={};FD.forEach(([k,,t])=>{const v=t==='number'?(+$('#d_'+k).value||0):k==='instagram'?igN($('#d_'+k).value):$('#d_'+k).value.trim();if((l[k]??(t==='number'?0:''))!==v)f[k]=v});editing=false;$('#dForm').hidden=true;$('#dView').hidden=false;if(Object.keys(f).length){await touch(cur,f);toast('Alterações salvas')}else schedule()});
$('#aDel').onclick=async()=>{if(!delArm){delArm=true;$('#aDel').textContent='Excluir de vez';return}const id=cur;for(const t of tasksOf(id))await remove('tarefas',t.id);for(const n of notesOf(id))await remove('notas',n.id);await remove('leads',id);toast('Contato excluído');location.hash='leads'};

/* ---------- listas: eventos ---------- */
['#lvSel','#lvQ'].forEach(s=>$(s).addEventListener('input',rLeads));['#opSel','#opQ'].forEach(s=>$(s).addEventListener('input',rOpps));$('#tkSel').addEventListener('input',rTasks);
$('#lvBody').addEventListener('click',e=>{if(e.target.closest('a'))return;const r=e.target.closest('tr[data-id]');if(r)go(r.dataset.id)});
$('#opBody').addEventListener('click',e=>{if(e.target.closest('a'))return;const r=e.target.closest('tr[data-id]');if(r)go(r.dataset.id)});
$('#opKan').onclick=()=>{opView='kan';$('#opKan').classList.add('on');$('#opList').classList.remove('on');rOpps()};
$('#opList').onclick=()=>{opView='list';$('#opList').classList.add('on');$('#opKan').classList.remove('on');rOpps()};
const kw=$('#opKanW');
kw.addEventListener('click',e=>{const c=e.target.closest('.kc');if(c)go(c.dataset.id)});
kw.addEventListener('keydown',e=>{const c=e.target.closest('.kc');if(c&&e.key==='Enter')go(c.dataset.id)});
kw.addEventListener('dragstart',e=>{const c=e.target.closest('.kc');if(c){e.dataTransfer.setData('text/plain',c.dataset.id);e.dataTransfer.effectAllowed='move'}});
kw.addEventListener('dragover',e=>{const c=e.target.closest('.kcol');if(!c)return;e.preventDefault();$$('.kcol.over').forEach(x=>x!==c&&x.classList.remove('over'));c.classList.add('over')});
kw.addEventListener('dragend',()=>$$('.kcol.over').forEach(x=>x.classList.remove('over')));
kw.addEventListener('drop',async e=>{const c=e.target.closest('.kcol');if(!c)return;e.preventDefault();$$('.kcol.over').forEach(x=>x.classList.remove('over'));const id=e.dataTransfer.getData('text/plain'),o=S.leads[id];if(!o||o.estagio===c.dataset.k)return;const k=c.dataset.k,now=Date.now();
  if(k==='ganho'){await touch(id,{estagio:'ganho',fechadoEm:now,fechadoPor:myId});await act(id,'ganho','',{valor:+o.valor||0});toast('Venda registrada: '+brl(o.valor))}
  else if(k==='perdido'){await touch(id,{estagio:'perdido',fechadoEm:now,fechadoPor:myId});await act(id,'perda','Arrastado no kanban')}
  else await setStage(id,k)});

/* ---------- busca global ---------- */
const gs=$('#gs'),gsr=$('#gsr');
gs.addEventListener('input',()=>{const q=gs.value.trim().toLowerCase();if(q.length<2){gsr.hidden=true;return}const r=L().filter(l=>[l.empresa,l.telefone,l.email,l.instagram,l.nome,l.segmento].join(' ').toLowerCase().includes(q)).slice(0,10);gsr.innerHTML=r.map(l=>`<a href="#r-${esc(l.id)}"><span><b>${esc(title(l))}</b><br><span class="small mute">${esc([l.empresa?l.nome:'',LBL[stageOf(l)]].filter(Boolean).join(' · '))}</span></span></a>`).join('')||'<p class="small mute" style="padding:10px 12px;margin:0">Nada encontrado com esse termo.</p>';gsr.hidden=false});
gsr.addEventListener('click',()=>{gsr.hidden=true;gs.value=''});
document.addEventListener('click',e=>{if(!e.target.closest('.gsearch'))gsr.hidden=true});

/* ---------- novo lead ---------- */
function modal(open){$('#mNew').hidden=!open;$('#shade').hidden=!open;$('#nDup').hidden=true;$('#nSalvar').textContent='Salvar lead';if(open){fillOwners();$('#n_dono').value=myId;$('#csvDono').value=dist.modo!=='manual'?'':myId;$('#n_empresa').focus()}}
function mtab(m){$$('.mtabs button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));$$('[data-mp]').forEach(p=>p.hidden=p.dataset.mp!==m)}
$('.mtabs').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b)mtab(b.dataset.m)});
document.addEventListener('click',e=>{if(e.target.closest('[data-new]')){mtab('manual');modal(true)}if(e.target.closest('[data-import]')){mtab('csv');modal(true)}if(e.target.closest('[data-close]'))modal(false)});
$('#shade').onclick=()=>modal(false);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#mNew').hidden)modal(false)});
async function createLead(f,origemTxt){const l={id:uid(),tipo:'lead',status:'novo',criado:Date.now(),criadoPor:myId,atualizado:Date.now(),atualizadoPor:myId,...f};await put('leads',l);if(!l.dono){const{data}=await sb.from('leads').select('*').eq('id',l.id).maybeSingle();if(data){S.leads[l.id]=fromDb(data);schedule()}}await act(l.id,'criacao',origemTxt||('Origem: '+(l.origem||'—')));return l}
$('#newForm').addEventListener('submit',async e=>{
  e.preventDefault();const f={};NF.forEach(k=>f[k]=k==='valor'?(+$('#n_valor').value||0):k==='instagram'?igN($('#n_'+k).value):$('#n_'+k).value.trim());f.dono=$('#n_dono').value;
  if(!f.nome&&!f.empresa){toast('Preencha o nome da empresa ou do contato');return}
  const ja=igual(f);if(ja&&$('#nDup').hidden){$('#nDup').innerHTML=`Este contato já está no CRM: <a href="#r-${esc(ja.id)}" data-close>${esc(title(ja))}</a>, com ${esc(nm(ja.dono).replace('Sem responsável','ninguém'))}.`;$('#nDup').hidden=false;$('#nSalvar').textContent='Salvar mesmo assim';return}
  const l=await createLead(f);e.target.reset();modal(false);go(l.id);toast('Lead salvo');
});
const csvCell=v=>{v=String(v??'');return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
$('#bCsv').onclick=async()=>{const cols=['empresa','telefone','email','instagram','nome','cargo','segmento','cidade','origem','valor','status','temp','dono','proximaAcao','proximaData'];const txt=[cols.join(','),...lvRows().map(l=>cols.map(c=>csvCell(c==='status'?LBL[l.status||'novo']:c==='dono'?nm(l.dono):c==='temp'?tempN[temp(l)]:l[c])).join(','))].join('\n');try{await navigator.clipboard.writeText(txt);toast('Lista copiada. Cole em uma planilha.')}catch(e){toast('Não foi possível copiar')}};
function parseCSV(t){const first=t.split('\n')[0],sep=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':',';const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===sep){r.push(f);f=''}else if(c==='\n'){r.push(f);rows.push(r);r=[];f=''}else if(c!=='\r')f+=c}if(f||r.length){r.push(f);rows.push(r)}return rows.filter(x=>x.some(v=>v.trim()))}
const nz=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'');
const MAP={nome:'nome',contato:'nome',name:'nome',responsavel:'nome',empresa:'empresa',company:'empresa',negocio:'empresa',cargo:'cargo',email:'email',telefone:'telefone',whatsapp:'telefone',celular:'telefone',phone:'telefone',fone:'telefone',segmento:'segmento',setor:'segmento',cidade:'cidade',bairro:'cidade',regiao:'cidade',origem:'origem',fonte:'origem',canal:'origem',valor:'valor',ticket:'valor',site:'site',instagram:'instagram',insta:'instagram',perfil:'instagram',interesse:'interesse',observacao:'interesse',obs:'interesse'};
// Listas que trazem telefone, e-mail e Instagram juntos em uma coluna só: cada informação vai para o seu campo.
function separa(f){const x=f.nome||'',T='\\(?\\d{2}\\)?\\s*\\d{4,5}-?\\d{4}',p=r=>(x.match(r)||[])[1];
  if(!(new RegExp(T).test(x)||/0800\s*\d/.test(x)||/[^\s|]+@[^\s|]+\.[a-z]/i.test(x)||/instagram\s*@/i.test(x)))return f;
  const tel=p(new RegExp('whats\\s?app\\s*:?\\s*('+T+')','i'))||p(/(\(?\d{2}\)?\s*9\d{4}-?\d{4})/)||p(new RegExp('('+T+')'))||p(/(0800[\s\d-]+\d)/),ma=p(/([\w.%+-]+@[\w-]+\.[\w.-]*[a-z])/i),ig=p(/instagram\s*:?\s*(@[\w.]+)/i);
  f.telefone=f.telefone||tel||'';f.email=f.email||(ma||'').toLowerCase();f.instagram=f.instagram||igN((ig||'').replace(/\.$/,''));
  if(/trinks|link|agregador|bio|ficha/i.test(x))f.interesse=[f.interesse,x].filter(Boolean).join('\n');f.nome='';return f}
$('#csvFile').onchange=async e=>{const f=e.target.files[0];if(f)$('#csvIn').value=await f.text()};
$('#bImportGo').onclick=async()=>{
  const rows=parseCSV($('#csvIn').value.trim());if(rows.length<2){$('#importMsg').textContent='Falta a linha com os nomes das colunas ou pelo menos um lead.';return}
  const keys=rows[0].map(h=>MAP[nz(h)]);if(!keys.some(Boolean)){$('#importMsg').textContent='Não reconheci as colunas. Use empresa, telefone, email, instagram e nome.';return}
  const b=$('#bImportGo');b.disabled=true;let n=0,rp=0;
  for(const r of rows.slice(1)){const f={dono:$('#csvDono').value};keys.forEach((k,i)=>{if(k&&r[i]?.trim())f[k]=k==='valor'?(+String(r[i]).replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3})/g,'').replace(',','.')||0):k==='instagram'?igN(r[i]):r[i].trim()});separa(f);if(!f.nome&&!f.empresa)continue;if(igual(f)){rp++;continue}if(!ORIGENS.includes(f.origem))f.origem='Outro';await createLead(f,'Importado por planilha');n++;$('#importMsg').textContent=n+' importados…'}
  b.disabled=false;$('#importMsg').textContent=n+(n===1?' lead importado':' leads importados')+(rp?' e '+rp+(rp===1?' repetido ignorado':' repetidos ignorados'):'')+'.';$('#csvIn').value='';$('#csvFile').value='';
};

/* ---------- distribuição de leads ---------- */
$('#distForm').addEventListener('change',()=>{distSujo=true;$('#distMsg').textContent='Ainda não salvo.';if(['rodizio','carga'].includes($('input[name=dmodo]:checked')?.value)&&!$('#distLista input:checked'))$$('#distLista input').forEach(c=>c.checked=true);rDist()});
$('#distForm').addEventListener('submit',async e=>{e.preventDefault();if(!admin)return;
  const modo=$('input[name=dmodo]:checked')?.value||'manual',pessoas=$$('#distLista input:checked').map(c=>c.value),v={modo,pessoas,fixo:$('#distFixo').value};
  if(['rodizio','carga'].includes(modo)&&!pessoas.length){$('#distMsg').textContent='Marque pelo menos uma pessoa.';return}
  const{error}=await sb.from('config').upsert({chave:'distribuicao',valor:v,atualizado_por:myId,atualizado:Date.now()});
  if(error){$('#distMsg').textContent='Não salvou: '+error.message;return}
  dist=v;distSujo=false;$('#distMsg').textContent='Salvo. Vale para os próximos leads.';schedule()});
$('#distAgora').onclick=async()=>{const b=$('#distAgora');b.disabled=true;const{data,error}=await sb.rpc('distribuir_sem_dono');b.disabled=false;if(error){toast('Não deu para distribuir: '+error.message);return}toast(data+(data===1?' lead distribuído':' leads distribuídos'));load()};
$('#clearEx').onclick=async()=>{const b=$('#clearEx');if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Confirmar remoção';return}delete b.dataset.arm;b.textContent='Remover exemplos';const ex=L().filter(l=>l.exemplo);for(const l of ex){for(const t of tasksOf(l.id))await remove('tarefas',t.id);for(const n of notesOf(l.id))await remove('notas',n.id);for(const a of actsOf(l.id))await remove('atividades',a.id);await remove('leads',l.id)}toast(ex.length+' exemplos removidos')};

/* ---------- convites ---------- */
async function loadConvites(){if(!admin)return;const{data}=await sb.from('convites').select('*').order('criado',{ascending:false});convites=data||[];rInv()}
function rInv(){$('#inviteBox').hidden=!admin;if(!admin)return;$('#invList').innerHTML=convites.map(c=>`<li><div style="flex:1"><b>${esc(c.email)}</b> · ${c.papel==='admin'?'Administração':'Vendas'}<small>${c.usado?'Entrou em '+fmtT(c.usado):'Ainda não criou o acesso'}</small></div>${c.usado?'':`<div class="row"><button class="btn" type="button" data-copy="${esc(c.email)}">Copiar link</button><button class="link" type="button" data-cancel="${esc(c.email)}" style="color:var(--bad)">Cancelar</button></div>`}</li>`).join('')||'<li class="mute">Nenhum convite ainda.</li>'}
const invLink=e=>location.origin+'/cadastro?email='+encodeURIComponent(e);
async function copyInv(e){try{await navigator.clipboard.writeText(invLink(e));toast('Link copiado. Envie pelo WhatsApp.')}catch(er){toast(invLink(e))}}
$('#invForm').addEventListener('submit',async e=>{e.preventDefault();const em=$('#inv_email').value.trim().toLowerCase();if(!em)return;const{error}=await sb.from('convites').insert({email:em,papel:$('#inv_papel').value,convidado_por:myId});if(error){toast(error.code==='23505'?'Esse e-mail já foi convidado':'Não convidou: '+error.message);return}e.target.reset();await loadConvites();copyInv(em)});
$('#invList').addEventListener('click',async e=>{const c=e.target.closest('[data-copy]'),x=e.target.closest('[data-cancel]');if(c)copyInv(c.dataset.copy);if(x){await sb.from('convites').delete().eq('email',x.dataset.cancel);loadConvites()}});

/* ---------- carga e tempo real ---------- */
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document.body,{childList:true,subtree:true});
function config(c){if(c?.chave==='distribuicao'){dist={modo:'manual',pessoas:[],...c.valor}}}
// O banco entrega até 1.000 linhas por vez: busca em partes até acabar.
async function tudo(t){const data=[];for(let i=0;;i+=1000){const r=await sb.from(t).select('*').order('id').range(i,i+999);if(r.error)return r;data.push(...r.data);if(r.data.length<1000)return{data,error:null}}}
async function load(){
  {const{error}=await sb.from('leads').select('instagram').limit(1);bancoNovo=!(error&&(error.code==='42703'||/instagram/.test(error.message||'')))}
  for(const t of COLS){const{data,error}=await tudo(t);if(error){status('Não foi possível carregar os dados. Atualize a página. ('+error.message+')');continue}S[t]=Object.fromEntries(data.map(r=>{const o=fromDb(r);return[o.id,o]}));loaded[t]=true}
  const{data:cs}=await sb.from('config').select('*').in('chave',['distribuicao']);for(const c of cs||[])config(c)
  if(COLS.every(t=>loaded[t]))status('');schedule();
}
route();status('Carregando…');load();loadConvites();
const ch=sb.channel('crm-'+myId);
COLS.forEach(t=>ch.on('postgres_changes',{event:'*',schema:'public',table:t},p=>{if(p.eventType==='DELETE'){if(p.old?.id)delete S[t][p.old.id]}else{const o=fromDb(p.new);S[t][o.id]=o}schedule()}));
ch.on('postgres_changes',{event:'*',schema:'public',table:'config'},p=>{config(p.new);schedule()});
ch.subscribe();
addEventListener('focus',()=>{if(Date.now()-(load.t||0)>60000){load.t=Date.now();load()}});
return()=>{sb.removeChannel(ch)};

}
