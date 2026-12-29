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
const LBL={novo:'Novo',contato:'Em contato',qualificado:'Qualificado',desqualificado:'Desqualificado',diagnostico:'Diagnóstico',proposta:'Proposta',negociacao:'Negociação',ganho:'Fechado - ganho',perdido:'Fechado - perdido'};
const ORIGENS=['WhatsApp','Instagram','Indicação','Site','LinkedIn','Evento','Ligação','E-mail','Outro'];
const FD=[['empresa','Nome da empresa'],['telefone','Telefone / WhatsApp','tel'],['email','E-mail','email'],['instagram','Instagram'],['nome','Nome do contato'],['cargo','Cargo'],['segmento','Segmento'],['cidade','Cidade / bairro'],['site','Site'],['origem','Origem','origem'],['valor','Valor estimado (R$)','number'],['dataFechamento','Fechamento previsto','date'],['proximaAcao','Próxima ação'],['proximaData','Data da próxima ação','date'],['interesse','Interesse / contexto','area']];
const NF=['empresa','telefone','email','instagram','nome','cargo','segmento','cidade','site','origem','valor','interesse'];
const COLS=['leads','atividades','tarefas','notas','membros'];
const S={leads:{},atividades:{},tarefas:{},notas:{},membros:{}};
let icp={},dist={modo:'manual',pessoas:[]},distSujo=false,loaded={},localMode=false,convites=[];const myId=me;
let cur=null,pathSel=null,editing=false,editNote=null,delArm=false,msgAbort=null,prepAbort=null,opView='kan';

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
const temNota=l=>typeof l.score==='number';
// Instagram: aceita @perfil, perfil ou link, e guarda sempre como @perfil
const igN=v=>{v=String(v||'').trim();if(!v)return'';const m=v.match(/instagram\.com\/([a-z0-9._]+)/i);if(m)return'@'+m[1].toLowerCase();return/^@?[a-z0-9._]{1,30}$/i.test(v)?'@'+v.replace(/^@/,'').toLowerCase():v};
const igA=v=>{const u=igN(v);return/^@[a-z0-9._]+$/.test(u)?`<a href="https://www.instagram.com/${u.slice(1)}/" target="_blank" rel="noopener">${esc(u)}</a>`:esc(v||'')};
const mailA=v=>/^[^\s@]+@[^\s@]+$/.test(v||'')?`<a href="mailto:${esc(v)}">${esc(v)}</a>`:esc(v||'');
const telA=v=>{const d=String(v||'').replace(/\D/g,''),n=d.length>=10&&d.length<=11?'55'+d:d,m=n.match(/^55(\d{2})(\d{4,5})(\d{4})$/),t=m?`(${m[1]}) ${m[2]}-${m[3]}`:v;return n.length>=12?`<a href="https://wa.me/${n}" target="_blank" rel="noopener">${esc(t)}</a>`:esc(v||'')};
const tempOf=s=>s>=70?'quente':s>=40?'morno':'frio';
const scoreTag=l=>typeof l.score==='number'?`<span class="sc ${esc(l.temp||tempOf(l.score))}">${esc(l.score)}</span>`:'<span class="sc none">—</span>';
const nm=id=>!id?'Sem proprietário':(S.membros[id]?.nome||S.membros[id]?.email?.split('@')[0]||(id===myId?'Você':'Colega'));
const autor=id=>id?nm(id):'CRM';
const ini=id=>{const n=nm(id).trim().split(/\s+/);return((n[0]?.[0]||'?')+(n[1]?.[0]||'')).toUpperCase()};
const av=id=>!id?'<span class="av" style="background:var(--line);color:var(--mute)" title="Sem proprietário">—</span>':`<span class="av" title="${esc(nm(id))}">${esc(ini(id))}</span>`;
const actsOf=id=>Object.values(S.atividades).filter(a=>a.leadId===id).sort((a,b)=>b.t-a.t);
const tasksOf=id=>Object.values(S.tarefas).filter(t=>t.leadId===id);
const notesOf=id=>Object.values(S.notas).filter(n=>n.leadId===id).sort((a,b)=>(b.editadoEm||b.t)-(a.editadoEm||a.t));
function team(){return Object.keys(S.membros)}

/* ---------- gravação (Supabase) ---------- */
const snake=k=>k.replace(/[A-Z]/g,c=>'_'+c.toLowerCase()),camel=k=>k.replace(/_([a-z])/g,(_,c)=>c.toUpperCase());
const toDb=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined).map(([k,v])=>[snake(k),v===''?null:v]));
const fromDb=r=>{const o={};for(const[k,v]of Object.entries(r)){if(v===null)continue;o[camel(k)]=(k==='valor'&&v!=null)?Number(v):v}return o};
function persist(){}
function fail(e){toast('Não salvou: '+(e?.message||'sem permissão'));load()}
async function put(col,o){S[col][o.id]=o;schedule();const{error}=await sb.from(col).upsert(toDb(o));if(error)fail(error)}
async function patch(col,id,f){const o=S[col][id];if(!o)return;Object.assign(o,f);schedule();const{error}=await sb.from(col).update(toDb(f)).eq('id',id);if(error)fail(error)}
async function remove(col,id){delete S[col][id];schedule();const{error}=await sb.from(col).delete().eq('id',id);if(error)fail(error)}
function act(leadId,tipo,texto,extra){return put('atividades',{id:uid(),leadId,tipo,texto:texto||'',autor:myId,t:Date.now(),...(extra||{})})}
function touch(id,f){return patch('leads',id,{...(f||{}),atualizado:Date.now(),atualizadoPor:myId})}
function resolveNames(){}

/* ---------- roteamento ---------- */
const VIEWS=['inicio','leads','oportunidades','tarefas','configuracoes'];
let view='inicio';
function route(){
  const h=location.hash.slice(1);
  if(h.startsWith('r-')){if(cur!==h.slice(2)){cur=h.slice(2);pathSel=null;editing=false;editNote=null;delArm=false;$('#dForm').hidden=true;$('#dView').hidden=false;$('#closeBox').hidden=true;$('#msgOut').hidden=true;$('#prepOut').hidden=true;$('#bPrepCopy').hidden=true;$('#bMsgCopy').hidden=true;$('#bMsgLog').hidden=true;tab('atividade');scrollTo(0,0)}view='record'}
  else{view=VIEWS.includes(h)?h:'inicio';cur=null}
  $$('.view').forEach(s=>s.hidden=s.dataset.view!==view);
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
  fillOwners();
  ({inicio:rHome,leads:rLeads,oportunidades:rOpps,tarefas:rTasks,configuracoes:rConfig,record:rRecord}[view]||(()=>{}))();
  resolveNames();
}
function fillOwners(){
  const ids=team();const o=ids.map(i=>`<option value="${esc(i)}">${esc(nm(i))}${i===myId?' (você)':''}</option>`).join('');
  const auto=dist.modo!=='manual';
  for(const [s,blank] of [['#tk_dono',0],['#n_dono',1],['#csvDono',1],['#rOwner',1]]){const el=$(s);if(!el||document.activeElement===el)continue;const nova=!el.options.length,v=el.value||(s==='#rOwner'||!nova&&blank?'':myId);el.innerHTML=o+(blank?`<option value="">${s!=='#rOwner'&&auto?'Distribuir automaticamente':'Sem proprietário'}</option>`:'');el.value=v;if(el.value!==v&&s!=='#rOwner')el.value=myId}
}

function rHome(){
  const ls=L(),opps=ls.filter(openOpp),ms=monthStart(),acts=Object.values(S.atividades);
  $('#kFc').textContent=brl(opps.reduce((s,o)=>s+(+o.valor||0)*(PROB[o.estagio]||0),0));
  $('#kPipe').textContent=brl(opps.reduce((s,o)=>s+(+o.valor||0),0));$('#kPipeN').textContent=opps.length+(opps.length===1?' oportunidade':' oportunidades');
  const won=ls.filter(l=>l.estagio==='ganho'&&(l.fechadoEm||0)>=ms);$('#kWon').textContent=brl(won.reduce((s,o)=>s+(+o.valor||0),0));$('#kWonN').textContent=won.length+(won.length===1?' venda':' vendas');
  const ol=ls.filter(openLeadR);$('#kLeads').textContent=ol.length;$('#kLeadsN').textContent=ol.filter(l=>l.temp==='quente').length+' quentes · '+ol.filter(l=>!l.dono).length+' sem dono';
  const ds=dayStart(),calls=acts.filter(a=>a.tipo==='ligacao'&&a.t>=ds);$('#kCalls').textContent=calls.length;$('#kCallsN').textContent=calls.filter(a=>a.autor===myId).length+' suas';
  const my=Object.values(S.tarefas).filter(t=>!t.feita&&t.dono===myId).sort((a,b)=>(a.data||'9')<(b.data||'9')?-1:1).slice(0,8);
  $('#hTasks').innerHTML=my.map(taskLi).join('')||'<li class="mute">Nenhuma tarefa aberta com você.</li>';
  const ids=team();const rows=ids.map(id=>{const a=acts.filter(x=>x.autor===id&&x.t>=ms);return{id,lig:a.filter(x=>x.tipo==='ligacao').length,q:a.filter(x=>x.tipo==='ia').length,c:a.filter(x=>x.tipo==='conversao').length,v:a.filter(x=>x.tipo==='ganho').reduce((s,x)=>s+(+x.valor||0),0)}}).sort((a,b)=>b.v-a.v||b.lig-a.lig);
  $('#hBoard').innerHTML=rows.map(r=>`<tr><td>${av(r.id)} ${esc(nm(r.id))}${r.id===myId?' <span class="mute">(você)</span>':''}</td><td class="n">${r.lig}</td><td class="n">${r.q}</td><td class="n">${r.c}</td><td class="n">${brl(r.v)}</td></tr>`).join('')||'<tr><td colspan="5" class="mute">Sem atividade ainda.</td></tr>';
  const feed=acts.filter(a=>S.leads[a.leadId]).sort((a,b)=>b.t-a.t).slice(0,14);
  $('#hFeed').innerHTML=feed.map(a=>`<li>${av(a.autor)}<div>${esc(autor(a.autor))} ${esc(verb(a))} <a href="#r-${esc(a.leadId)}">${esc(title(norm(S.leads[a.leadId])))}</a><small>${fmtT(a.t)}</small></div></li>`).join('')||'<li class="mute">Nada por aqui ainda.</li>';
}
function verb(a){return{ligacao:'registrou uma chamada ('+(a.resultado||'').toLowerCase()+') com',mensagem:'enviou '+(a.canal||'mensagem')+' para',ia:'qualificou com IA',etapa:'mudou a etapa de',conversao:'converteu em oportunidade',ganho:'fechou venda de '+brl(a.valor)+' com',perda:'marcou como perdida',tarefa:'concluiu uma tarefa de',criacao:'criou',dono:a.texto==='Distribuição automática'?'distribuiu para '+nm(a.novoDono)+' o lead':'trocou o proprietário de',nota:'anotou em'}[a.tipo]||'atualizou'}
function taskLi(t){const l=S.leads[t.leadId];const late=t.data&&t.data<today()&&!t.feita;return `<li><input type="checkbox" data-tk="${esc(t.id)}" ${t.feita?'checked':''} aria-label="Concluir tarefa"><div><b>${esc(t.titulo)}</b>${l?` · <a href="#r-${esc(t.leadId)}">${esc(title(norm(l)))}</a>`:''}<br><span class="small ${late?'late':'mute'}">${t.data?(late?'Atrasada · ':'')+fmtD(t.data):'Sem data'} · ${esc(nm(t.dono))}</span></div></li>`}

function lvRows(){
  const v=$('#lvSel').value,q=$('#lvQ').value.trim().toLowerCase();
  return L().filter(isLead).filter(l=>({abertos:openLeadR(l),meus:openLeadR(l)&&l.dono===myId,quentes:openLeadR(l)&&l.score>=70,semnota:openLeadR(l)&&typeof l.score!=='number',semdono:openLeadR(l)&&!l.dono,desq:l.status==='desqualificado',todos:true}[v]))
   .filter(l=>!q||[l.empresa,l.telefone,l.email,l.instagram,l.nome,l.segmento,l.cidade,origemN(l.origem)].join(' ').toLowerCase().includes(q)).sort((a,b)=>(b.score??-1)-(a.score??-1)||(b.criado||0)-(a.criado||0));
}
function rLeads(){
  const rows=lvRows();$('#lvCount').textContent=rows.length+(rows.length===1?' item':' itens')+' · ordenado por nota';
  $('#lvBody').innerHTML=rows.map(l=>`<tr data-id="${esc(l.id)}"><td><a href="#r-${esc(l.id)}">${esc(title(l))}</a>${l.exemplo?'<span class="ex">exemplo</span>':''}<br><span class="small mute">${esc([l.empresa?l.nome:'',origemN(l.origem)].filter(Boolean).join(' · '))}</span></td><td style="white-space:nowrap">${telA(l.telefone)}</td><td class="quebra">${mailA(l.email)}</td><td class="quebra">${igA(l.instagram)}</td><td>${esc(LBL[l.status||'novo'])}</td><td>${scoreTag(l)}</td><td>${esc(nm(l.dono))}</td><td>${esc(l.proximaAcao)}${l.proximaData?` <span class="${l.proximaData<today()?'late':'mute'}">(${fmtD(l.proximaData)})</span>`:''}</td></tr>`).join('')||'<tr><td colspan="8" class="mute">Nenhum lead nesta lista.</td></tr>';
}
function opRows(){
  const v=$('#opSel').value,q=$('#opQ').value.trim().toLowerCase(),ms=monthStart(),me=new Date(),mEnd=ymd(new Date(me.getFullYear(),me.getMonth()+1,0)),mSt=ymd(new Date(ms));
  return L().filter(l=>!isLead(l)).filter(o=>({abertas:openOpp(o),minhas:openOpp(o)&&o.dono===myId,mes:openOpp(o)&&o.dataFechamento>=mSt&&o.dataFechamento<=mEnd,ganhas:o.estagio==='ganho',perdidas:o.estagio==='perdido',todas:true}[v]))
   .filter(o=>!q||[o.nome,o.empresa,o.segmento].join(' ').toLowerCase().includes(q));
}
function rOpps(){
  const rows=opRows(),sum=a=>a.reduce((s,o)=>s+(+o.valor||0),0);
  $('#opCount').textContent=rows.length+' oportunidades · '+brl(sum(rows));
  $('#opKanW').hidden=opView!=='kan';$('#opListW').hidden=opView==='kan';
  const kcols=[...OS,{k:'ganho',n:'Fechado - ganho',p:1},{k:'perdido',n:'Fechado - perdido',p:0}];
  if(opView==='kan')$('#opKanW').innerHTML=kcols.map(s=>{const os=rows.filter(o=>(o.estagio||'diagnostico')===s.k).sort((a,b)=>(+b.valor||0)-(+a.valor||0));return `<div class="kcol" data-k="${s.k}"><div class="kh"><b>${s.n}</b><span>${os.length} · ${brl(sum(os))}</span></div><div class="kcards">${os.map(o=>`<article class="kc" draggable="true" data-id="${esc(o.id)}" tabindex="0"><b>${esc(title(o))}</b><span class="mute">${esc(o.nome||'')}</span><div class="r"><strong>${brl(o.valor)}</strong>${scoreTag(o)}</div><div class="r"><span class="${o.dataFechamento&&o.dataFechamento<today()&&openOpp(o)?'late':'mute'}">${o.dataFechamento?fmtD(o.dataFechamento):'Sem data'}</span>${av(o.dono)}</div></article>`).join('')||'<p class="empty">Arraste para cá</p>'}</div></div>`}).join('');
  else $('#opBody').innerHTML=rows.map(o=>`<tr data-id="${esc(o.id)}"><td><a href="#r-${esc(o.id)}">${esc(title(o))}</a></td><td>${esc(LBL[o.estagio||'diagnostico'])}</td><td class="n">${brl(o.valor)}</td><td class="n">${Math.round((PROB[o.estagio]??.1)*100)}%</td><td>${fmtD(o.dataFechamento)}</td><td>${esc(nm(o.dono))}</td></tr>`).join('')||'<tr><td colspan="6" class="mute">Nenhuma oportunidade nesta lista.</td></tr>';
}
function rTasks(){
  const v=$('#tkSel').value;const ts=Object.values(S.tarefas).filter(t=>({minhas:!t.feita&&t.dono===myId,todas:!t.feita,atrasadas:!t.feita&&t.data&&t.data<today(),feitas:t.feita}[v])).sort((a,b)=>v==='feitas'?(b.feitaEm||0)-(a.feitaEm||0):((a.data||'9')<(b.data||'9')?-1:1));
  $('#tkList').innerHTML=ts.map(taskLi).join('')||'<li class="mute">Nenhuma tarefa nesta lista.</li>';
}
function rConfig(){
  $('#teamList').innerHTML=team().map(id=>`<li>${av(id)}<div>${esc(nm(id))}${id===myId?' <span class="mute">(você)</span>':''}<small>${L().filter(l=>l.dono===id&&(openLeadR(l)||openOpp(l))).length} registros abertos</small></div></li>`).join('')||'<li class="mute">Só você por enquanto.</li>';
  const ex=L().filter(l=>l.exemplo).length;$('#exBox').hidden=!ex;$('#exInfo').textContent=ex?ex+' registros de exemplo estão no CRM para você testar. Remover apaga também as tarefas, anotações e atividades deles.':'Nenhum registro de exemplo.';$('#clearEx').hidden=!ex;
  rDist();
}
const abertos=id=>L().filter(l=>!l.exemplo&&l.dono===id&&(openLeadR(l)||openOpp(l))).length;
const semDono=()=>L().filter(l=>!l.exemplo&&openLeadR(l)&&!l.dono).length;
function rDist(){
  if(!distSujo){const r=$(`input[name=dmodo][value="${dist.modo||'manual'}"]`);if(r)r.checked=true;
    $('#distLista').innerHTML=team().map(id=>`<li><label><input type="checkbox" value="${esc(id)}" ${(dist.pessoas||[]).includes(id)?'checked':''} ${admin?'':'disabled'}>${av(id)} ${esc(nm(id))}<small>${abertos(id)} em aberto</small></label></li>`).join('');
    $('#distFixo').innerHTML=team().map(id=>`<option value="${esc(id)}" ${dist.fixo===id?'selected':''}>${esc(nm(id))}</option>`).join('')}
  const modo=$('input[name=dmodo]:checked')?.value||'manual';
  $('#distPessoas').hidden=!['rodizio','carga'].includes(modo);$('#distFixoW').hidden=modo!=='fixo';
  $('#distSalvar').hidden=!admin;$$('#distModos input,#distFixo').forEach(e=>e.disabled=!admin);
  if(!admin)$('#distMsg').textContent='Só administradores mudam a distribuição.';
  const n=semDono();$('#distAgoraW').hidden=!admin||!n||dist.modo==='manual'||distSujo;$('#distSem').textContent=n+(n===1?' lead aberto está sem proprietário.':' leads abertos estão sem proprietário.');
}

/* ---------- registro ---------- */
function rRecord(){
  const raw=S.leads[cur];
  if(!raw){$('#rName').textContent=loaded.leads||localMode?'Registro não encontrado':'Carregando…';$('#rHl').innerHTML='';return}
  const l=norm(raw),lead=isLead(l);
  $('#rIcon').className='oi '+(lead?'lead':'opp');$('#rIcon').textContent=lead?'L':'O';
  $('#rType').textContent=lead?'Lead':'Oportunidade';$('#rName').textContent=title(l)+(l.nome&&l.empresa?' · '+l.nome:'');
  $('#aConvert').hidden=!lead||l.status==='desqualificado';
  const id4=[['Empresa',esc(l.empresa||'—')],['Telefone',telA(l.telefone)||'—'],['E-mail',mailA(l.email)||'—'],['Instagram',igA(l.instagram)||'—']];
  const hl=lead?[...id4,['Status',esc(LBL[l.status||'novo'])],['Nota IA',scoreTag(l)],['Proprietário',esc(nm(l.dono))]]
    :[...id4,['Valor',brl(l.valor)],['Fechamento',esc(fmtD(l.dataFechamento)||'—')],['Probabilidade',Math.round((PROB[l.estagio]??.1)*100)+'%'],['Proprietário',esc(nm(l.dono))]];
  $('#rHl').innerHTML=hl.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  rPath(l);
  $('#rGuide').innerHTML=l.proximaAcao?`<b>Próxima ação:</b> ${esc(l.proximaAcao)}${l.proximaData?` <span class="${l.proximaData<today()?'late':'mute'}">· ${fmtD(l.proximaData)}</span>`:''}`:'<span class="mute">Sem próxima ação definida.</span>';
  const el=$('#rOwner');if(document.activeElement!==el)el.value=l.dono||'';
  // timeline
  const tks=tasksOf(l.id),open=tks.filter(t=>!t.feita).sort((a,b)=>(a.data||'9')<(b.data||'9')?-1:1);
  $('#tlNext').innerHTML=open.map(t=>`<li class="ti t-task"><span class="tico">T</span><div><input type="checkbox" data-tk="${esc(t.id)}" aria-label="Concluir"><b>${esc(t.titulo)}</b><small class="${t.data&&t.data<today()?'late':''}">${t.data?(t.data<today()?'Atrasada · ':'Vence ')+fmtD(t.data):'Sem data'} · atribuída a ${esc(nm(t.dono))}</small></div></li>`).join('')||'<li class="mute small">Nenhuma tarefa aberta.</li>';
  const acts=actsOf(l.id).map(a=>({t:a.t,h:actLi(a)}));(l.notas||[]).forEach(n=>acts.push({t:n.t,h:`<li class="ti t-${esc(n.tipo||'nota')}"><span class="tico">H</span><div><b>${esc(n.txt)}</b><small>${fmtT(n.t)} · registro antigo</small></div></li>`}));
  $('#tlPast').innerHTML=acts.sort((a,b)=>b.t-a.t).map(x=>x.h).join('')||'<li class="mute small">Sem histórico ainda.</li>';
  $('#rTkN').textContent='('+open.length+')';
  $('#rTasks').innerHTML=open.slice(0,6).map(t=>`<li><input type="checkbox" data-tk="${esc(t.id)}" aria-label="Concluir"><div><b>${esc(t.titulo)}</b><br><span class="small ${t.data&&t.data<today()?'late':'mute'}">${t.data?fmtD(t.data):'Sem data'} · ${esc(nm(t.dono))}</span></div></li>`).join('')||'<li class="mute small">Nenhuma.</li>';
  // detalhes
  if(!editing){
    $('#dView').innerHTML=FD.filter(([k])=>lead?k!=='dataFechamento':true).map(([k,n,t])=>{let v=l[k];if(t==='number')v=v?brl(v):'';else if(t==='date')v=fmtD(v);else if(t==='origem')v=origemN(v);const link=k==='telefone'?telA(v):k==='email'?mailA(v):k==='instagram'?igA(v):k==='site'&&/^https:\/\//.test(v||'')?`<a href="${esc(v)}" target="_blank" rel="noopener">${esc(v)}</a>`:esc(v||'');return `<div class="${t==='area'?'w':''}"><dt>${n}</dt><dd>${link}</dd></div>`}).join('')+(l.motivoPerda?`<div class="w"><dt>Motivo</dt><dd>${esc(l.motivoPerda)}</dd></div>`:'');
  }
  const st0=doSite(l);$('#siteBox').hidden=!st0?.resumo;$('#siteOut').textContent=st0?.resumo||'';
  $('#sysInfo').textContent=[l.criado?(l.criadoPor?'Criado por '+nm(l.criadoPor):'Chegou pelo site')+' em '+fmtT(l.criado):'',l.convertidoEm?'Convertido por '+nm(l.convertidoPor)+' em '+fmtT(l.convertidoEm):'',l.atualizado?'Última modificação por '+autor(l.atualizadoPor)+' em '+fmtT(l.atualizado):''].filter(Boolean).join(' · ');
  // notas
  const ns=notesOf(l.id);$('#nCount').textContent=ns.length?'('+ns.length+')':'';
  if(!editNote)$('#noteList').innerHTML=ns.map(n=>`<article class="nt" data-n="${esc(n.id)}"><b>${esc(n.titulo||'Sem título')}</b><p>${esc(n.corpo)}</p><small>Por ${esc(nm(n.autor))} em ${fmtT(n.t)}${n.editadoEm?' · editada por '+esc(nm(n.editadoPor))+' em '+fmtT(n.editadoEm):''}</small><div class="row"><button class="link" data-ne="${esc(n.id)}">Editar</button><button class="link" data-nd="${esc(n.id)}" style="color:var(--bad)">Excluir</button></div></article>`).join('')||'<p class="mute small">Nenhuma anotação ainda. O que uma pessoa escreve aqui a outra vê na hora.</p>';
  rQual(l);
}
function actLi(a){
  const T={ligacao:['C','Chamada · '+(a.resultado||'')+(a.duracao?' · '+a.duracao+' min':'')],mensagem:['M',(a.canal||'Mensagem')+' enviada · '+(a.objetivo||'')],ia:['IA','Qualificação pela IA · nota '+(a.score??'')],etapa:['E',a.texto],conversao:['O','Convertido em oportunidade'],ganho:['$','Venda fechada · '+brl(a.valor)],perda:['X','Oportunidade perdida'],tarefa:['T','Tarefa concluída · '+(a.texto||'')],criacao:['N','Registro criado'],dono:['P','Proprietário alterado para '+nm(a.novoDono)]}[a.tipo]||['•',a.tipo];
  const body=['etapa','tarefa'].includes(a.tipo)?'':a.texto;
  return `<li class="ti t-${esc(a.tipo)}"><span class="tico">${esc(T[0])}</span><div><b>${esc(T[1])}</b><small>${esc(autor(a.autor))} · ${fmtT(a.t)}</small>${body?`<p>${esc(body)}</p>`:''}</div></li>`;
}
function rPath(l){
  const lead=isLead(l),steps=[...(lead?LS:OS),{k:'fechado',n:'Fechado'}],st=stageOf(l),closed=isClosed(l),ci=closed?steps.length-1:steps.findIndex(s=>s.k===st);
  const ck=(closed?'fechado':st)+l.id;if(rPath.last!==ck){rPath.last=ck;pathSel=null}
  if(!pathSel)pathSel=closed?'fechado':st;
  $('#rPath').innerHTML=steps.map((s,i)=>{let c=i<ci?'done':i===ci?'cur':'';if(s.k==='fechado'&&closed)c=st==='ganho'?'won':'lost';if(s.k===pathSel&&i!==ci)c+=' sel';const n=s.k==='fechado'&&closed?LBL[st]:s.n;return `<button class="st ${c}" data-s="${s.k}" title="${esc(n)}">${i<ci?'✓ ':''}${esc(n)}</button>`}).join('');
  const b=$('#pMark');const curK=closed?'fechado':st;
  if(pathSel==='fechado')b.textContent=closed?'Alterar status fechado':'Selecionar status fechado';
  else if(pathSel===curK){const nx=steps[ci+1];b.textContent=nx?.k==='fechado'?'Selecionar status fechado':'Concluir etapa'}
  else b.textContent='Marcar como etapa atual';
}
function rQual(l){
  const q=temNota(l)?l.ia:null;
  $('#aiMini').innerHTML=q?`<div class="qmini"><span class="qbig">${esc(l.score)}</span><div><b>${esc((l.temp||'').replace(/^./,c=>c.toUpperCase()))}</b><br><span class="small">${esc(q.resumo)}</span></div></div><p class="small" style="margin:0">Qualificado por ${esc(nm(l.qualificadoPor))}${l.qualificadoEm?' em '+fmtT(l.qualificadoEm):''}.</p>`:'<p class="small mute" style="margin:0">'+(doSite(l)?'Veio do site. ':'')+'Ainda sem nota. A IA lê os dados, as chamadas e as anotações da equipe e devolve nota, BANT e próximo passo.</p>';
  const o=$('#qualOut');
  if(!q){o.innerHTML='<p class="mute small">'+(doSite(l)?'As respostas do site estão em Detalhes. ':'')+'Clique em Qualificar no painel da IA para ter a nota.</p>';return}
  const list=a=>Array.isArray(a)&&a.length?'<ul>'+a.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>':'<p class="mute small">Nada identificado.</p>';
  const sug=q.etapaSugerida&&q.etapaSugerida!==stageOf(l)&&LBL[q.etapaSugerida]&&q.etapaSugerida!=='ganho'&&q.etapaSugerida!=='perdido';
  o.innerHTML=`<div class="qmini"><span class="qbig">${esc(l.score)}</span><div><b>${esc((l.temp||'').replace(/^./,c=>c.toUpperCase()))}</b><br>${esc(q.resumo)}</div></div>
   <div class="bant">${[['Orçamento','orcamento'],['Autoridade','autoridade'],['Necessidade','necessidade'],['Prazo','prazo']].map(([n,k])=>`<div><b>${n}</b>${esc(q.bant?.[k]||'—')}</div>`).join('')}</div>
   <div><h3>Dores</h3>${list(q.dores)}</div><div><h3>Objeções prováveis</h3>${list(q.objecoes)}</div>${q.faltaPerguntar?.length?`<div><h3>Perguntar na próxima conversa</h3>${list(q.faltaPerguntar)}</div>`:''}
   <p class="small mute" style="margin:0">${esc(q.justificativa)}</p>${sug?`<div class="row"><button class="btn" id="qMove" data-s="${esc(q.etapaSugerida)}">Mover para ${esc(LBL[q.etapaSugerida])}</button></div>`:''}`;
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
  await act(id,'etapa',(isLead(l)?'Status: ':'Estágio: ')+from+' → '+LBL[k]);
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
  box.innerHTML=lead?`<h3>Fechar lead</h3><div class="radios"><label><input type="radio" name="cl" value="conv" ${pre!=='desq'?'checked':''}> Converter em oportunidade</label><label><input type="radio" name="cl" value="desq" ${pre==='desq'?'checked':''}> Desqualificar</label></div>
    <div class="fields" data-for="conv"><label>Valor da oportunidade (R$)<input id="cv_val" type="number" min="0" step="50" value="${esc(l.valor||icp.ticket||'')}"></label><label>Fechamento previsto<input id="cv_date" type="date" value="${esc(l.dataFechamento||plusDays(30))}"></label></div>
    <div class="fields" data-for="desq" hidden><label class="w">Motivo<select id="cv_mot"><option>Sem orçamento</option><option>Sem interesse</option><option>Fora do perfil</option><option>Sem resposta</option><option>Já tem fornecedor</option><option>Outro</option></select></label></div>`
   :`<h3>Fechar oportunidade</h3><div class="radios"><label><input type="radio" name="cl" value="ganho" ${pre!=='perdido'?'checked':''}> Ganha</label><label><input type="radio" name="cl" value="perdido" ${pre==='perdido'?'checked':''}> Perdida</label></div>
    <div class="fields" data-for="ganho"><label>Valor fechado (R$)<input id="cv_val" type="number" min="0" step="50" value="${esc(l.valor||'')}"></label></div>
    <div class="fields" data-for="perdido" hidden><label class="w">Motivo<select id="cv_mot"><option>Preço</option><option>Escolheu concorrente</option><option>Sem resposta</option><option>Adiou a decisão</option><option>Sem orçamento</option><option>Outro</option></select></label></div>`;
  box.insertAdjacentHTML('beforeend','<div class="row"><button class="btn brand" id="cvGo" type="button">Salvar</button><button class="btn" id="cvNo" type="button">Cancelar</button></div>');
  const sync=()=>{const v=box.querySelector('input[name=cl]:checked').value;box.querySelectorAll('[data-for]').forEach(f=>f.hidden=f.dataset.for!==v)};
  box.querySelectorAll('input[name=cl]').forEach(r=>r.onchange=sync);sync();box.hidden=false;
  $('#cvNo').onclick=()=>{box.hidden=true};
  $('#cvGo').onclick=async()=>{
    const v=box.querySelector('input[name=cl]:checked').value,id=cur,now=Date.now();box.hidden=true;
    if(v==='conv'){await touch(id,{tipo:'oportunidade',estagio:'diagnostico',valor:+$('#cv_val').value||0,dataFechamento:$('#cv_date').value,convertidoEm:now,convertidoPor:myId,status:'qualificado'});await act(id,'conversao','Valor '+brl($('#cv_val').value)+', fechamento previsto '+fmtD($('#cv_date').value));pathSel=null;toast('Lead convertido em oportunidade')}
    else if(v==='desq'){const m=$('#cv_mot').value,from=LBL[stageOf(norm(S.leads[id]))];await touch(id,{status:'desqualificado',motivoPerda:m});await act(id,'etapa','Status: '+from+' → Desqualificado ('+m+')');toast('Lead desqualificado')}
    else if(v==='ganho'){const val=+$('#cv_val').value||0;await touch(id,{estagio:'ganho',valor:val,fechadoEm:now,fechadoPor:myId});await act(id,'ganho','',{valor:val});toast('Venda registrada: '+brl(val))}
    else{const m=$('#cv_mot').value;await touch(id,{estagio:'perdido',motivoPerda:m,fechadoEm:now,fechadoPor:myId});await act(id,'perda',m);toast('Oportunidade marcada como perdida')}
  };
}
$('#qualOut').addEventListener('click',async e=>{const b=e.target.closest('#qMove');if(!b)return;const k=b.dataset.s;if(k==='desqualificado'){pathSel='fechado';rPath(norm(S.leads[cur]));openClose('desq');return}await setStage(cur,k);pathSel=k});
$('#rOwner').onchange=async e=>{const v=e.target.value;await touch(cur,{dono:v});await act(cur,'dono','',{novoDono:v});toast('Proprietário alterado')};

// chamada, tarefa, notas
$('#callForm').addEventListener('submit',async e=>{
  e.preventDefault();const id=cur,res=$('#cl_res').value,nx=$('#cl_next').value.trim(),dt=$('#cl_date').value;
  await act(id,'ligacao',$('#cl_txt').value.trim(),{resultado:res,duracao:+$('#cl_dur').value||0});
  const l=norm(S.leads[id]);const f={};if(nx){f.proximaAcao=nx;f.proximaData=dt||plusDays(1);await put('tarefas',{id:uid(),leadId:id,titulo:nx,data:f.proximaData,dono:myId,feita:false,criadoPor:myId,t:Date.now()})}
  if(isLead(l)&&(l.status||'novo')==='novo'&&res!=='Número errado'){f.status='contato';await act(id,'etapa','Status: Novo → Em contato')}
  await touch(id,f);e.target.reset();toast('Chamada registrada');
});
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
$('#dFields').innerHTML=FD.map(([k,n,t])=>`<label class="${t==='area'?'w':''}">${n}${t==='area'?`<textarea id="d_${k}" rows="3"></textarea>`:t==='origem'?`<select id="d_${k}">${ORIGENS.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input id="d_${k}" type="${t==='number'?'number':t||'text'}"${t==='number'?' min="0" step="50"':''}>`}</label>`).join('');
$('#nFields').innerHTML=NF.map(k=>{const[,n,t]=FD.find(f=>f[0]===k);return `<label class="${t==='area'?'w':''}">${n}${t==='area'?`<textarea id="n_${k}" rows="3"></textarea>`:t==='origem'?`<select id="n_${k}">${ORIGENS.map(o=>`<option>${o}</option>`).join('')}</select>`:`<input id="n_${k}" type="${t==='number'?'number':t||'text'}" autocomplete="off"${t==='number'?' min="0" step="50"':''}>`}</label>`}).join('')+'<label>Proprietário<select id="n_dono"></select></label>';
$('#dEdit').onclick=()=>{const l=norm(S.leads[cur]);editing=true;FD.forEach(([k])=>{$('#d_'+k).value=l[k]??''});const os=$('#d_origem'),oa=l.origem||'Outro';os.innerHTML=[...(ORIGENS.includes(oa)?[]:[oa]),...ORIGENS].map(o=>`<option value="${esc(o)}">${esc(ORIGENS.includes(o)?o:origemN(o))}</option>`).join('');os.value=oa;$('#dForm').hidden=false;$('#dView').hidden=true;$('#d_empresa').focus()};
$('#dCancel').onclick=()=>{editing=false;$('#dForm').hidden=true;$('#dView').hidden=false;schedule()};
$('#dForm').addEventListener('submit',async e=>{e.preventDefault();const l=S.leads[cur],f={};FD.forEach(([k,,t])=>{const v=t==='number'?(+$('#d_'+k).value||0):k==='instagram'?igN($('#d_'+k).value):$('#d_'+k).value.trim();if((l[k]??(t==='number'?0:''))!==v)f[k]=v});editing=false;$('#dForm').hidden=true;$('#dView').hidden=false;if(Object.keys(f).length){await touch(cur,f);toast('Alterações salvas')}else schedule()});
$('#aDel').onclick=async()=>{if(!delArm){delArm=true;$('#aDel').textContent='Confirmar exclusão do registro';return}const id=cur;for(const t of tasksOf(id))await remove('tarefas',t.id);for(const n of notesOf(id))await remove('notas',n.id);await remove('leads',id);toast('Registro excluído');location.hash='leads'};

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
gs.addEventListener('input',()=>{const q=gs.value.trim().toLowerCase();if(q.length<2){gsr.hidden=true;return}const r=L().filter(l=>[l.empresa,l.telefone,l.email,l.instagram,l.nome,l.segmento].join(' ').toLowerCase().includes(q)).slice(0,10);gsr.innerHTML=r.map(l=>`<a href="#r-${esc(l.id)}"><span class="oi ${isLead(l)?'lead':'opp'}" style="width:24px;height:24px;font-size:12px">${isLead(l)?'L':'O'}</span><span><b>${esc(title(l))}</b><br><span class="small mute">${esc([l.empresa?l.nome:'',LBL[stageOf(l)]].filter(Boolean).join(' · '))}</span></span></a>`).join('')||'<p class="small mute" style="padding:10px 12px;margin:0">Nada encontrado.</p>';gsr.hidden=false});
gsr.addEventListener('click',()=>{gsr.hidden=true;gs.value=''});
document.addEventListener('click',e=>{if(!e.target.closest('.gsearch'))gsr.hidden=true});

/* ---------- novo lead ---------- */
function modal(open){$('#mNew').hidden=!open;$('#shade').hidden=!open;if(open){fillOwners();$('#n_dono').value=myId;$('#csvDono').value=dist.modo!=='manual'?'':myId;$('#n_empresa').focus()}}
function mtab(m){$$('.mtabs button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));$$('[data-mp]').forEach(p=>p.hidden=p.dataset.mp!==m)}
$('.mtabs').addEventListener('click',e=>{const b=e.target.closest('button[data-m]');if(b)mtab(b.dataset.m)});
document.addEventListener('click',e=>{if(e.target.closest('[data-new]')){mtab('manual');modal(true)}if(e.target.closest('[data-import]')){mtab('csv');modal(true)}if(e.target.closest('[data-close]'))modal(false)});
$('#shade').onclick=()=>modal(false);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#mNew').hidden)modal(false)});
async function createLead(f,origemTxt){const l={id:uid(),tipo:'lead',status:'novo',criado:Date.now(),criadoPor:myId,atualizado:Date.now(),atualizadoPor:myId,...f};await put('leads',l);if(!l.dono){const{data}=await sb.from('leads').select('*').eq('id',l.id).maybeSingle();if(data){S.leads[l.id]=fromDb(data);schedule()}}await act(l.id,'criacao',origemTxt||('Origem: '+(l.origem||'—')));return l}
$('#newForm').addEventListener('submit',async e=>{
  e.preventDefault();const f={};NF.forEach(k=>f[k]=k==='valor'?(+$('#n_valor').value||0):k==='instagram'?igN($('#n_'+k).value):$('#n_'+k).value.trim());f.dono=$('#n_dono').value;
  if(!f.nome&&!f.empresa){toast('Informe ao menos o nome ou a empresa');return}
  const l=await createLead(f);const auto=$('#n_auto').checked;e.target.reset();$('#paste').value='';modal(false);go(l.id);
  if(auto)qualify(l.id).then(()=>toast('Lead qualificado pela IA')).catch(aiErr);
});
const csvCell=v=>{v=String(v??'');return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
$('#bCsv').onclick=async()=>{const cols=['empresa','telefone','email','instagram','nome','cargo','segmento','cidade','origem','valor','status','score','temp','dono','proximaAcao','proximaData'];const txt=[cols.join(','),...lvRows().map(l=>cols.map(c=>csvCell(c==='status'?LBL[l.status||'novo']:c==='dono'?nm(l.dono):l[c])).join(','))].join('\n');try{await navigator.clipboard.writeText(txt);toast('CSV copiado, cole numa planilha')}catch(e){toast('Não foi possível copiar')}};
function parseCSV(t){const first=t.split('\n')[0],sep=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?';':',';const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===sep){r.push(f);f=''}else if(c==='\n'){r.push(f);rows.push(r);r=[];f=''}else if(c!=='\r')f+=c}if(f||r.length){r.push(f);rows.push(r)}return rows.filter(x=>x.some(v=>v.trim()))}
const nz=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'');
const MAP={nome:'nome',contato:'nome',name:'nome',responsavel:'nome',empresa:'empresa',company:'empresa',negocio:'empresa',cargo:'cargo',email:'email',telefone:'telefone',whatsapp:'telefone',celular:'telefone',phone:'telefone',fone:'telefone',segmento:'segmento',setor:'segmento',cidade:'cidade',bairro:'cidade',regiao:'cidade',origem:'origem',fonte:'origem',canal:'origem',valor:'valor',ticket:'valor',site:'site',instagram:'instagram',insta:'instagram',perfil:'instagram',interesse:'interesse',observacao:'interesse',obs:'interesse'};
$('#csvFile').onchange=async e=>{const f=e.target.files[0];if(f)$('#csvIn').value=await f.text()};
$('#bImportGo').onclick=async()=>{
  const rows=parseCSV($('#csvIn').value.trim());if(rows.length<2){$('#importMsg').textContent='Preciso do cabeçalho e de ao menos uma linha.';return}
  const keys=rows[0].map(h=>MAP[nz(h)]);if(!keys.some(Boolean)){$('#importMsg').textContent='Não reconheci as colunas. Use nomes como empresa, telefone, email, instagram, nome.';return}
  const b=$('#bImportGo');b.disabled=true;let n=0;
  for(const r of rows.slice(1)){const f={dono:$('#csvDono').value};keys.forEach((k,i)=>{if(k&&r[i]?.trim())f[k]=k==='valor'?(+String(r[i]).replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3})/g,'').replace(',','.')||0):k==='instagram'?igN(r[i]):r[i].trim()});if(!f.nome&&!f.empresa)continue;if(!ORIGENS.includes(f.origem))f.origem='Outro';await createLead(f,'Importado por planilha');n++;$('#importMsg').textContent=n+' importados…'}
  b.disabled=false;$('#importMsg').textContent=n+(n===1?' lead importado.':' leads importados.');$('#csvIn').value='';$('#csvFile').value='';
};

/* ---------- ICP ---------- */
const I=['oferta','icp','ticket','regiao','nao','tom'];
function fillIcp(){for(const k of I){const el=$('#i_'+k);if(el&&document.activeElement!==el)el.value=icp[k]??''}}
$('#icpForm').addEventListener('submit',async e=>{e.preventDefault();icp=Object.fromEntries(I.map(k=>[k,$('#i_'+k).value.trim()]));icp.atualizadoPor=myId;icp.atualizado=Date.now();const{error}=await sb.from('config').upsert({chave:'icp',valor:icp,atualizado_por:myId,atualizado:Date.now()});$('#icpMsg').textContent=error?'Não salvou: '+error.message:'Salvo para a equipe.'});
const mIcp=o=>{$('#mIcp').hidden=!o;$('#shade').hidden=!o;if(o){fillIcp();$('#icpMsg').textContent='';$('#i_oferta').focus()}};
$('#bIcp').onclick=()=>mIcp(true);$('[data-icpx]').onclick=()=>mIcp(false);$('#shade').addEventListener('click',()=>mIcp(false));addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#mIcp').hidden)mIcp(false)});

/* ---------- distribuição de leads ---------- */
$('#distForm').addEventListener('change',()=>{distSujo=true;$('#distMsg').textContent='Ainda não salvo.';if(['rodizio','carga'].includes($('input[name=dmodo]:checked')?.value)&&!$('#distLista input:checked'))$$('#distLista input').forEach(c=>c.checked=true);rDist()});
$('#distForm').addEventListener('submit',async e=>{e.preventDefault();if(!admin)return;
  const modo=$('input[name=dmodo]:checked')?.value||'manual',pessoas=$$('#distLista input:checked').map(c=>c.value),v={modo,pessoas,fixo:$('#distFixo').value};
  if(['rodizio','carga'].includes(modo)&&!pessoas.length){$('#distMsg').textContent='Marque pelo menos uma pessoa.';return}
  const{error}=await sb.from('config').upsert({chave:'distribuicao',valor:v,atualizado_por:myId,atualizado:Date.now()});
  if(error){$('#distMsg').textContent='Não salvou: '+error.message;return}
  dist=v;distSujo=false;$('#distMsg').textContent='Salvo. Vale para os próximos leads.';schedule()});
$('#distAgora').onclick=async()=>{const b=$('#distAgora');b.disabled=true;const{data,error}=await sb.rpc('distribuir_sem_dono');b.disabled=false;if(error){toast('Não distribuiu: '+error.message);return}toast(data+(data===1?' lead distribuído':' leads distribuídos'));load()};
$('#clearEx').onclick=async()=>{const b=$('#clearEx');if(!b.dataset.arm){b.dataset.arm=1;b.textContent='Confirmar remoção';return}delete b.dataset.arm;b.textContent='Remover exemplos';const ex=L().filter(l=>l.exemplo);for(const l of ex){for(const t of tasksOf(l.id))await remove('tarefas',t.id);for(const n of notesOf(l.id))await remove('notas',n.id);for(const a of actsOf(l.id))await remove('atividades',a.id);await remove('leads',l.id)}toast(ex.length+' exemplos removidos')};

/* ---------- IA ---------- */
function ctx(){if(!I.some(k=>icp[k]))return'OFERTA E CLIENTE IDEAL: ainda não preenchidos. Avalie de forma genérica para venda B2B de serviços a pequenos negócios e diga na justificativa que preencher o cliente ideal melhora a nota.';return `OFERTA: ${icp.oferta||'—'}\nCLIENTE IDEAL: ${icp.icp||'—'}\nTICKET MÉDIO: ${icp.ticket?brl(icp.ticket):'—'}\nREGIÃO: ${icp.regiao||'—'}\nDESQUALIFICAR QUANDO: ${icp.nao||'—'}\nTOM DE VOZ: ${icp.tom||'próximo e direto'}`}
function leadText(id){const l=norm(S.leads[id]);const base=[['Tipo',isLead(l)?'Lead':'Oportunidade'],['Etapa',LBL[stageOf(l)]],['Empresa',l.empresa],['Instagram',l.instagram],['Contato',l.nome],['Cargo',l.cargo],['Segmento',l.segmento],['Cidade',l.cidade],['Origem',origemN(l.origem)],['Respostas no site',String(doSite(l)?.resumo||'').slice(0,3000)],['Valor estimado',l.valor?brl(l.valor):''],['Interesse',l.interesse],['Próxima ação',l.proximaAcao]].filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join('\n');
  const acts=actsOf(id).slice(0,12).map(a=>'- '+fmtT(a.t)+' '+({ligacao:'Chamada ('+a.resultado+')',mensagem:'Mensagem '+(a.canal||''),ia:'Qualificação IA',etapa:'Etapa',conversao:'Conversão',ganho:'Ganho',perda:'Perda',tarefa:'Tarefa concluída',criacao:'Criação',dono:'Troca de dono'}[a.tipo]||a.tipo)+': '+String(a.texto||'').slice(0,300)).join('\n');
  const ns=notesOf(id).slice(0,6).map(n=>'- '+(n.titulo||'Anotação')+': '+String(n.corpo||'').slice(0,600)).join('\n');
  return base+(acts?'\nHISTÓRICO:\n'+acts:'')+(ns?'\nANOTAÇÕES DA EQUIPE:\n'+ns:'')}
const ai={
  async json(prompt,o){const r=await fetch('/api/ia',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode:'json',prompt})});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.erro||('Erro '+r.status));return j},
  async stream(prompt,o){const r=await fetch('/api/ia',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode:'text',prompt}),signal:o?.signal});if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(j.erro||('Erro '+r.status))}const rd=r.body.getReader(),dec=new TextDecoder();let t='';for(;;){const{done,value}=await rd.read();if(done)break;t+=dec.decode(value,{stream:true});o?.onText?.({text:t})}return{text:t}}
};
const sample=ai;
function aiErr(e){if(e?.name==='AbortError')return;toast('A IA não respondeu: '+(e?.message||'erro'))}
async function busy(btn,fn){const t=btn.textContent;btn.disabled=true;btn.textContent='Trabalhando…';try{return await fn()}catch(e){aiErr(e)}finally{btn.disabled=false;btn.textContent=t}}
async function qualify(id){
  const l=norm(S.leads[id]),lead=isLead(l),opts=lead?'"novo", "contato", "qualificado" ou "desqualificado"':'"diagnostico", "proposta" ou "negociacao"';
  const q=await ai.json(`Você é um SDR sênior que qualifica leads B2B no Brasil. Qualifique o registro abaixo pelo critério BANT e pela aderência ao cliente ideal, usando também o histórico de chamadas e as anotações da equipe.\n\n${ctx()}\n\nREGISTRO:\n${leadText(id)}\n\nResponda apenas JSON válido, em português: {"score": inteiro 0-100, "temperatura": "quente" se 70+, "morno" se 40-69, "frio" abaixo, "resumo": "até 2 frases", "bant": {"orcamento":"...","autoridade":"...","necessidade":"...","prazo":"..."}, "dores": ["até 3"], "objecoes": ["até 3"], "faltaPerguntar": ["até 3 perguntas"], "proximaAcao": "ação concreta e curta, verbo no infinitivo", "prazoDias": inteiro 0-14, "etapaSugerida": ${opts}, "justificativa": "por que essa nota, citando os dados"}. Onde faltar dado, escreva "não informado" e reduza a nota. Não invente fatos.`,{modelTier:'default'});
  const sc=Math.max(0,Math.min(100,Math.round(+q.score||0))),tp=['quente','morno','frio'].includes(q.temperatura)?q.temperatura:tempOf(sc);
  const site=doSite(l);// a qualificação não apaga o que a pessoa respondeu no site nem o consentimento
  await touch(id,{score:sc,temp:tp,ia:{...q,score:sc,temperatura:tp,...(site?{site}:{})},proximaAcao:q.proximaAcao||l.proximaAcao||'',proximaData:plusDays(q.prazoDias??2),qualificadoPor:myId,qualificadoEm:Date.now()});
  await act(id,'ia',q.resumo||'',{score:sc});
}
$('#bQual').onclick=()=>busy($('#bQual'),()=>qualify(cur).then(()=>{tab('ia');toast('Qualificação atualizada')}));
$('#bPrep').onclick=async()=>{prepAbort?.abort();prepAbort=new AbortController();const out=$('#prepOut'),b=$('#bPrep');out.hidden=false;out.textContent='Preparando…';b.disabled=true;
  try{await ai.stream(`Prepare um roteiro de ligação de vendas em português do Brasil para a pessoa que vai ligar agora.\n\n${ctx()}\n\nREGISTRO:\n${leadText(cur)}\n\nFormato em tópicos curtos: 1) Objetivo da ligação em uma linha. 2) Abertura de 15 segundos. 3) Três perguntas de descoberta que preencham o que falta. 4) Como responder às objeções prováveis. 5) Fechamento pedindo um próximo passo com data. Use o que já foi dito no histórico e nas anotações, sem repetir perguntas já respondidas. Não invente números, clientes ou resultados.`,{signal:prepAbort.signal,cache:false,onText:({text})=>{out.textContent=text}});$('#bPrepCopy').hidden=false}
  catch(e){if(e?.name!=='AbortError'){out.hidden=true;aiErr(e)}}finally{b.disabled=false}};
$('#bPrepCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#prepOut').textContent);toast('Roteiro copiado')}catch(e){toast('Selecione o texto e copie')}};
$('#bMsg').onclick=async()=>{msgAbort?.abort();msgAbort=new AbortController();const out=$('#msgOut'),canal=$('#m_canal').value,obj=$('#m_obj').value;out.hidden=false;out.textContent='Escrevendo…';$('#bMsg').disabled=true;
  const rules={'WhatsApp':'curta (até 600 caracteres), parágrafos de 1 a 2 linhas, termina com uma pergunta fácil de responder','E-mail':'comece com "Assunto: ..." numa linha, depois corpo com até 120 palavras e uma chamada clara','LinkedIn':'até 300 caracteres','Direct do Instagram':'até 400 caracteres, informal, sem links'}[canal];
  try{await ai.stream(`Escreva uma mensagem de vendas em português do Brasil.\nCanal: ${canal} (${rules}).\nObjetivo: ${obj}.\n\n${ctx()}\n\nREGISTRO:\n${leadText(cur)}\n\nPersonalize com o que se sabe, fale do problema antes da solução, uma única chamada para ação. Não invente números, clientes, depoimentos ou resultados. Escreva só a mensagem.`,{signal:msgAbort.signal,cache:false,onText:({text})=>{out.textContent=text}});$('#bMsgCopy').hidden=false;$('#bMsgLog').hidden=false}
  catch(e){if(e?.name!=='AbortError'){out.hidden=true;aiErr(e)}}finally{$('#bMsg').disabled=false}};
$('#bMsgCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#msgOut').textContent);toast('Mensagem copiada')}catch(e){toast('Selecione o texto e copie')}};
$('#bMsgLog').onclick=async()=>{const id=cur,l=norm(S.leads[id]);await act(id,'mensagem',$('#msgOut').textContent.slice(0,1500),{canal:$('#m_canal').value,objetivo:$('#m_obj').value});if(isLead(l)&&(l.status||'novo')==='novo'){await touch(id,{status:'contato'});await act(id,'etapa','Status: Novo → Em contato')}else await touch(id);$('#bMsgLog').hidden=true;toast('Registrado no histórico')};
$('#bExtract').onclick=()=>busy($('#bExtract'),async()=>{
  const t=$('#paste').value.trim();if(!t){toast('Cole um texto primeiro');return}
  const r=await ai.json(`Extraia os dados de um lead comercial do texto abaixo (conversa, e-mail, bio de perfil, cartão ou anotação). Responda apenas JSON com as chaves: empresa, telefone, email, instagram (só o @perfil), nome, cargo, segmento, cidade, site, origem (uma destas: ${ORIGENS.join(', ')}), valor (número em reais, 0 se não houver), interesse (uma frase sobre o que a pessoa quer). Use "" quando o texto não disser. Não invente.\n\nTEXTO:\n"""${t.slice(0,6000)}"""`,{modelTier:'quick'});
  NF.forEach(k=>{if(r?.[k]!==undefined&&r[k]!==null&&r[k]!=='')$('#n_'+k).value=k==='origem'?(ORIGENS.includes(r[k])?r[k]:'Outro'):String(r[k])});
  mtab('manual');toast('Confira os dados e salve');
});
$('#bBrief').onclick=()=>busy($('#bBrief'),async()=>{
  const act0=L().filter(l=>openLeadR(l)||openOpp(l));if(!act0.length){$('#briefList').innerHTML='<li class="mute">Nada em aberto.</li>';return}
  const data=act0.slice(0,60).map(l=>({id:l.id,nome:title(l),tipo:isLead(l)?'lead':'oportunidade',etapa:LBL[stageOf(l)],nota:l.score??null,valor:+l.valor||0,dono:l.dono===myId?'eu':(l.dono?'colega':'ninguém'),proximaAcao:l.proximaAcao||'',proximaData:l.proximaData||'',diasParado:Math.floor((Date.now()-(l.atualizado||l.criado||Date.now()))/864e5)}));
  const r=await ai.json(`Hoje é ${today()}. Você é gestor comercial de uma equipe de duas pessoas. Escolha até 5 registros para EU contatar hoje (dono "eu" ou "ninguém"; os do colega só se estiverem muito atrasados), em ordem de prioridade, pesando valor, nota, etapa avançada, ação atrasada e tempo parado.\n\n${ctx()}\n\nREGISTROS (JSON):\n${JSON.stringify(data)}\n\nResponda apenas JSON: {"prioridades":[{"id":"id exato","porque":"até 15 palavras","acao":"até 10 palavras"}],"alerta":"um risco do pipeline em uma frase, ou vazio"}`,{modelTier:'default'});
  const ps=(r?.prioridades||[]).filter(p=>S.leads[p.id]);
  $('#briefList').innerHTML=ps.map((p,i)=>`<li data-id="${esc(p.id)}" tabindex="0"><b>${i+1}. ${esc(title(norm(S.leads[p.id])))} · ${esc(p.acao)}</b><span class="mute">${esc(p.porque)}</span></li>`).join('')+(r?.alerta?`<li class="mute"><b>Atenção</b>${esc(r.alerta)}</li>`:'');
});
$('#briefList').addEventListener('click',e=>{const li=e.target.closest('li[data-id]');if(li)go(li.dataset.id)});
$('#briefList').addEventListener('keydown',e=>{const li=e.target.closest('li[data-id]');if(li&&e.key==='Enter')go(li.dataset.id)});
let bulkStop=false;
$('#bBulk').onclick=async()=>{const b=$('#bBulk'),p=$('#bulkProg');if(b.dataset.run){bulkStop=true;return}
  const todo=L().filter(l=>openLeadR(l)&&typeof l.score!=='number');if(!todo.length){toast('Todos os leads abertos já têm nota');return}
  bulkStop=false;b.dataset.run=1;b.textContent='Parar';p.hidden=false;let i=0;
  try{for(const l of todo){if(bulkStop)break;p.textContent=`Qualificando ${i+1} de ${todo.length}: ${title(l)}`;await qualify(l.id);i++}p.textContent=i+' leads qualificados.'}catch(e){aiErr(e);p.textContent='Parou depois de '+i+' leads.'}finally{delete b.dataset.run;b.textContent='Qualificar sem nota'}};
/* ---------- convites ---------- */
async function loadConvites(){if(!admin)return;const{data}=await sb.from('convites').select('*').order('criado',{ascending:false});convites=data||[];rInv()}
function rInv(){$('#inviteBox').hidden=!admin;if(!admin)return;$('#invList').innerHTML=convites.map(c=>`<li><div style="flex:1"><b>${esc(c.email)}</b> · ${c.papel==='admin'?'Administrador':'Vendedor'}<small>${c.usado?'Cadastro feito em '+fmtT(c.usado):'Aguardando cadastro'}</small></div>${c.usado?'':`<div class="row"><button class="btn" type="button" data-copy="${esc(c.email)}">Copiar link</button><button class="link" type="button" data-cancel="${esc(c.email)}" style="color:var(--bad)">Cancelar</button></div>`}</li>`).join('')||'<li class="mute">Nenhum convite ainda.</li>'}
const invLink=e=>location.origin+'/cadastro?email='+encodeURIComponent(e);
async function copyInv(e){try{await navigator.clipboard.writeText(invLink(e));toast('Link copiado. Envie pelo WhatsApp.')}catch(er){toast(invLink(e))}}
$('#invForm').addEventListener('submit',async e=>{e.preventDefault();const em=$('#inv_email').value.trim().toLowerCase();if(!em)return;const{error}=await sb.from('convites').insert({email:em,papel:$('#inv_papel').value,convidado_por:myId});if(error){toast(error.code==='23505'?'Esse e-mail já foi convidado':'Não convidou: '+error.message);return}e.target.reset();await loadConvites();copyInv(em)});
$('#invList').addEventListener('click',async e=>{const c=e.target.closest('[data-copy]'),x=e.target.closest('[data-cancel]');if(c)copyInv(c.dataset.copy);if(x){await sb.from('convites').delete().eq('email',x.dataset.cancel);loadConvites()}});

/* ---------- carga e tempo real ---------- */
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document.body,{childList:true,subtree:true});
function config(c){if(c?.chave==='icp'){icp=c.valor||{};fillIcp()}else if(c?.chave==='distribuicao'){dist={modo:'manual',pessoas:[],...c.valor}}}
async function load(){
  for(const t of COLS){const{data,error}=await sb.from(t).select('*').limit(10000);if(error){status('Erro ao ler '+t+': '+error.message);continue}S[t]=Object.fromEntries(data.map(r=>{const o=fromDb(r);return[o.id,o]}));loaded[t]=true}
  const{data:cs}=await sb.from('config').select('*').in('chave',['icp','distribuicao']);for(const c of cs||[])config(c)
  if(COLS.every(t=>loaded[t]))status('');schedule();
}
document.body.classList.remove('noai');
route();status('Carregando…');load();loadConvites();
const ch=sb.channel('crm-'+myId);
COLS.forEach(t=>ch.on('postgres_changes',{event:'*',schema:'public',table:t},p=>{if(p.eventType==='DELETE'){if(p.old?.id)delete S[t][p.old.id]}else{const o=fromDb(p.new);S[t][o.id]=o}schedule()}));
ch.on('postgres_changes',{event:'*',schema:'public',table:'config'},p=>{config(p.new);schedule()});
ch.subscribe();
addEventListener('focus',()=>{if(Date.now()-(load.t||0)>60000){load.t=Date.now();load()}});
return()=>{sb.removeChannel(ch)};

}
