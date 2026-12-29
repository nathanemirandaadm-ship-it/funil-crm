const ic = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const I = {
  inicio: ic('<path d="M4 11.5 12 5l8 6.500V20h-5.500v-5h-5v5H4z"/>'),
  leads: ic('<circle cx="9.500" cy="8.500" r="3.500"/><path d="M3 20c.6-3.600 3.200-5.500 6.500-5.500S15.400 16.400 16 20M16 5.500a3.200 3.200 0 0 1 0 6M18 15c1.700.9 2.700 2.600 3 5"/>'),
  vendas: ic('<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>'),
  tarefas: ic('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.500 12 2.500 2.500 4.500-5"/>'),
  ajustes: ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
}
export const LOGO = `<span class="nv-logo" role="img" aria-label="Nova Visita"><span class="nv-sim" aria-hidden="true"><img src="/marca/balao.webp" alt="" width="480" height="430"><img class="nv-br" src="/marca/brilho.webp" alt="" width="160" height="162"><img src="/marca/selo.webp" alt="" width="480" height="430"></span><span aria-hidden="true">nova visita</span></span>`

export const MARKUP = `
<header class="gh"><div class="ghi">
  <a href="#inicio" class="marca">${LOGO}</a>
  <div class="gsearch"><input id="gs" type="search" placeholder="Buscar empresa, telefone ou @" autocomplete="off" aria-label="Buscar em leads e oportunidades"><div id="gsr" class="gsr" hidden></div></div>
  <button class="btn brand" data-new id="novoTopo">+ Novo lead</button>
  <div class="me"><span class="av" id="meAv">?</span><span class="mename" id="meName">Você</span><a href="/sair" class="link small">Sair</a></div>
</div></header>
<nav class="nb" aria-label="Páginas"><div class="tabs">
  <a href="#inicio">${I.inicio}<span>Início</span></a><a href="#leads">${I.leads}<span>Leads</span></a><a href="#oportunidades">${I.vendas}<span class="lg">Oportunidades</span><span class="sm">Vendas</span></a><a href="#tarefas">${I.tarefas}<span>Tarefas</span></a><a href="#configuracoes">${I.ajustes}<span class="lg">Configurações</span><span class="sm">Ajustes</span></a>
</div></nav>

<div class="page">
<div class="note" id="status" role="status"></div>

<section class="view" data-view="inicio">
  <div class="topo"><h1 id="ola">Olá!</h1><p id="olaSub" class="mute"></p></div>
  <div class="kpis">
    <div class="cardx kpi main"><span>Previsão de vendas</span><strong id="kFc">R$ 0</strong><small>oportunidades abertas, pela chance de cada etapa</small></div>
    <div class="cardx kpi"><span>Em negociação</span><strong id="kPipe">R$ 0</strong><small id="kPipeN"></small></div>
    <div class="cardx kpi"><span>Vendido no mês</span><strong id="kWon">R$ 0</strong><small id="kWonN"></small></div>
    <div class="cardx kpi"><span>Leads abertos</span><strong id="kLeads">0</strong><small id="kLeadsN"></small></div>
    <div class="cardx kpi"><span>Ligações hoje</span><strong id="kCalls">0</strong><small id="kCallsN"></small></div>
  </div>
  <div class="hgrid">
    <div class="stackc">
      <div class="cardx"><div class="ch"><h2>Para falar hoje</h2><span class="small mute" id="hojeN"></span></div><ul id="hojeList" class="hoje"></ul></div>
      <div class="cardx"><div class="ch"><h2>Minhas tarefas</h2><a href="#tarefas" class="link small">Ver todas</a></div><ul id="hTasks" class="tlist"></ul></div>
    </div>
    <div class="stackc">
      <div class="cardx"><div class="ch"><h2>Placar da equipe</h2><span class="small mute">este mês</span></div>
        <table class="stack"><thead><tr><th>Pessoa</th><th class="n">Ligações</th><th class="n">Mensagens</th><th class="n">Oportunidades</th><th class="n">Vendas</th></tr></thead><tbody id="hBoard"></tbody></table></div>
      <div class="cardx"><div class="ch"><h2>Últimas atividades</h2></div><ul id="hFeed" class="feed"></ul></div>
    </div>
  </div>
</section>

<section class="view" data-view="leads" hidden>
  <div class="cab">
    <div class="lvt"><h1>Leads</h1><select id="lvSel" class="lvsel" aria-label="Quais leads mostrar">
      <option value="abertos">Todos em aberto</option><option value="meus">Meus leads</option><option value="novos">Ainda sem contato</option><option value="quentes">Quentes</option><option value="mornos">Mornos</option><option value="frios">Frios</option><option value="junk">Junk e repetidos</option><option value="site">Vindos do site</option><option value="semdono">Sem responsável</option><option value="desq">Descartados</option><option value="todos">Todos</option></select></div>
    <div class="row"><button class="btn brand" data-new>+ Novo lead</button><button class="btn" data-import>Importar planilha</button><button class="btn" id="bCsv">Copiar lista</button></div>
  </div>
  <div class="lvbar"><span class="small mute"><span id="lvCount"></span> <button class="link" type="button" id="lvJunk" hidden></button> <button class="link" type="button" data-classe>Como classificamos</button></span><input id="lvQ" type="search" placeholder="Filtrar esta lista" aria-label="Filtrar esta lista"></div>
  <div class="cardx tw"><table class="stack" id="lvTbl"><thead><tr><th>Empresa</th><th>Telefone</th><th>E-mail</th><th>Instagram</th><th>Etapa</th><th>Temperatura</th><th>Responsável</th><th>Próxima ação</th></tr></thead><tbody id="lvBody"></tbody></table></div>
</section>

<section class="view" data-view="oportunidades" hidden>
  <div class="cab">
    <div class="lvt"><h1>Oportunidades</h1><select id="opSel" class="lvsel" aria-label="Quais oportunidades mostrar">
      <option value="abertas">Em aberto</option><option value="minhas">Minhas em aberto</option><option value="mes">Fecham este mês</option><option value="ganhas">Ganhas</option><option value="perdidas">Perdidas</option><option value="todas">Todas</option></select></div>
    <div class="seg" role="group" aria-label="Como mostrar"><button id="opKan" class="on">Quadro</button><button id="opList">Lista</button></div>
  </div>
  <div class="lvbar"><span id="opCount" class="small mute"></span><input id="opQ" type="search" placeholder="Filtrar oportunidades" aria-label="Filtrar oportunidades"></div>
  <div id="opKanW" class="kan" aria-label="Oportunidades por etapa"></div>
  <div id="opListW" class="cardx tw" hidden><table class="stack"><thead><tr><th>Empresa</th><th>Etapa</th><th class="n">Valor</th><th class="n">Chance</th><th>Previsão</th><th>Responsável</th></tr></thead><tbody id="opBody"></tbody></table></div>
</section>

<section class="view" data-view="tarefas" hidden>
  <div class="cab"><div class="lvt"><h1>Tarefas</h1><select id="tkSel" class="lvsel" aria-label="Quais tarefas mostrar"><option value="minhas">Minhas em aberto</option><option value="todas">Todas em aberto</option><option value="atrasadas">Atrasadas</option><option value="feitas">Concluídas</option></select></div></div>
  <p class="small mute lvbar" id="tkCount"></p>
  <div class="cardx"><ul id="tkList" class="tlist"></ul></div>
  <p class="small mute dica">Para criar uma tarefa, abra um lead ou uma oportunidade.</p>
</section>

<section class="view" data-view="configuracoes" hidden>
  <div class="cab"><div class="lvt"><h1>Configurações</h1></div></div>
  <div class="grid2">
    <form class="cardx box" id="distForm">
      <h2>Distribuição de leads</h2>
      <p class="mute small">Decide quem recebe os leads do site, os importados e os cadastrados sem responsável.</p>
      <div class="opts" id="distModos" role="radiogroup" aria-label="Como distribuir">
        <label><input type="radio" name="dmodo" value="rodizio"><span><b>Rodízio</b>Um lead para cada pessoa, na ordem.</span></label>
        <label><input type="radio" name="dmodo" value="carga"><span><b>Quem tem menos em aberto</b>Vai para quem está com menos leads e oportunidades.</span></label>
        <label><input type="radio" name="dmodo" value="fixo"><span><b>Sempre a mesma pessoa</b>Todos vão para quem você escolher.</span></label>
        <label><input type="radio" name="dmodo" value="manual"><span><b>Manual</b>O lead chega sem responsável e alguém da equipe assume.</span></label>
      </div>
      <div id="distPessoas"><h3>Quem recebe</h3><p class="small mute">Desmarque quem estiver de folga.</p><ul class="feed" id="distLista"></ul></div>
      <label id="distFixoW">Quem recebe<select id="distFixo"></select></label>
      <div class="row"><button class="btn brand" type="submit" id="distSalvar">Salvar</button><span id="distMsg" class="small mute" role="status"></span></div>
      <div class="row distagora" id="distAgoraW"><span class="small" id="distSem"></span><button class="btn" type="button" id="distAgora">Distribuir agora</button></div>
    </form>
    <div class="stackc">
      <div class="cardx box"><h2>Equipe</h2><p class="small mute">Quem tem acesso ao CRM e pode receber leads e tarefas.</p><ul id="teamList" class="feed"></ul></div>
      <div class="cardx box" id="inviteBox" hidden><h2>Convidar para a equipe</h2><p class="small mute">Convide pelo e-mail e envie o link. A pessoa cria a senha e ativa a verificação em duas etapas.</p>
        <form id="invForm" class="row"><input id="inv_email" type="email" placeholder="nome@empresa.com.br" required style="flex:1 1 220px;width:auto" aria-label="E-mail"><select id="inv_papel" style="width:auto" aria-label="Tipo de acesso"><option value="vendedor">Vendas</option><option value="admin">Administração</option></select><button class="btn brand" type="submit">Convidar</button></form>
        <ul id="invList" class="feed"></ul></div>
      <div class="cardx box" id="exBox" hidden><h2>Dados de exemplo</h2><p class="small mute" id="exInfo"></p><div class="row"><button class="btn danger" id="clearEx">Remover exemplos</button></div></div>
    </div>
  </div>
</section>

<section class="view" data-view="record" hidden>
  <a class="link small volta" id="rVolta" href="#leads">‹ Leads</a>
  <div class="cardx hl">
    <div class="hlt">
      <div class="hln"><small id="rType">Lead</small><h1 id="rName">…</h1></div>
      <div class="row"><button class="btn" id="aCall">Registrar ligação</button><button class="btn" id="aTask">Nova tarefa</button><button class="btn" id="aNote">Anotar</button><button class="btn brand" id="aConvert">Virar oportunidade</button></div>
    </div>
    <dl class="hlf" id="rHl"></dl>
  </div>
  <div class="cardx pathc">
    <div class="path scroll" id="rPath" aria-label="Etapas"></div>
    <div class="pathact"><span id="rGuide" class="small"></span><button class="btn brand" id="pMark">Avançar etapa</button></div>
    <div id="closeBox" class="closebox" hidden></div>
  </div>
  <div class="rgrid">
    <div class="cardx">
      <div class="rtabs"><button data-t="atividade" class="on">Atividades</button><button data-t="detalhes">Dados</button><button data-t="anotacoes">Anotações <span id="nCount"></span></button></div>
      <div data-p="atividade">
        <div class="comp">
          <div class="ctabs"><button data-c="call" class="on">Ligação</button><button data-c="msg">Mensagem</button><button data-c="task">Tarefa</button></div>
          <form data-cp="call" id="callForm">
            <div class="fields">
              <label>Como foi<select id="cl_res"><option>Conversou</option><option>Não atendeu</option><option>Caixa postal</option><option>Pediu retorno</option><option>Número errado</option></select></label>
              <label>Duração, em minutos<input id="cl_dur" type="number" min="0" step="1" inputmode="numeric"></label>
              <label class="w">O que foi falado<textarea id="cl_txt" rows="3" placeholder="Necessidade, dúvidas e o que ficou combinado"></textarea></label>
              <label>Próxima ação (vira tarefa)<input id="cl_next" placeholder="Ex.: enviar a proposta"></label>
              <label>Para quando<input id="cl_date" type="date"></label>
            </div>
            <div class="row"><button class="btn brand" type="submit">Salvar ligação</button></div>
          </form>
          <form data-cp="msg" id="msgForm" hidden>
            <div class="fields">
              <label>Canal<select id="m_canal"><option>WhatsApp</option><option>E-mail</option><option>Instagram</option></select></label>
              <label>Assunto<select id="m_obj"><option>Primeiro contato</option><option>Retorno</option><option>Marcar conversa</option><option>Enviar proposta</option><option>Tirar dúvida</option><option>Pedir indicação</option><option>Outro</option></select></label>
              <label class="w">Mensagem<textarea id="m_txt" rows="4" placeholder="Escreva aqui. O texto abre pronto no WhatsApp ou no e-mail." required></textarea></label>
            </div>
            <div class="row"><button class="btn" id="bMsgAbre" type="button">Abrir no WhatsApp</button><button class="btn brand" type="submit">Registrar como enviada</button></div>
          </form>
          <form data-cp="task" id="taskForm" hidden>
            <div class="fields">
              <label class="w">O que precisa ser feito<input id="tk_tit" placeholder="Ex.: ligar para apresentar a proposta" required></label>
              <label>Para quando<input id="tk_date" type="date"></label>
              <label>Responsável<select id="tk_dono"></select></label>
            </div>
            <div class="row"><button class="btn brand" type="submit">Criar tarefa</button></div>
          </form>
        </div>
        <h3>A fazer</h3><ul class="tl" id="tlNext"></ul>
        <h3>Histórico</h3><ul class="tl" id="tlPast"></ul>
      </div>
      <div data-p="detalhes" hidden>
        <div class="dhead"><h3>Dados do contato</h3><button class="btn" id="dEdit">Editar</button></div>
        <dl class="dgrid" id="dView"></dl>
        <form id="dForm" hidden><div class="fields" id="dFields"></div><div class="row" style="margin-top:12px"><button class="btn brand" type="submit">Salvar</button><button class="btn" type="button" id="dCancel">Cancelar</button></div></form>
        <div id="siteBox" hidden><h3>O que a pessoa respondeu no site</h3><div class="out" id="siteOut"></div></div>
        <p class="sys" id="sysInfo"></p>
        <div class="row" style="margin-top:12px"><button class="btn danger" id="aDel">Excluir</button></div>
      </div>
      <div data-p="anotacoes" hidden>
        <form id="noteForm" class="box">
          <label>Título<input id="nt_tit" placeholder="Ex.: Reunião de apresentação"></label>
          <label>Anotação<textarea id="nt_body" rows="5" placeholder="O que a equipe precisa saber sobre este contato"></textarea></label>
          <div class="row"><button class="btn brand" type="submit">Salvar anotação</button></div>
        </form>
        <div class="notes" id="noteList"></div>
      </div>
    </div>
    <aside class="side">
      <div class="cardx box"><h2>Responsável</h2><select id="rOwner" aria-label="Responsável"></select></div>
      <div class="cardx box"><h2>Temperatura</h2><div class="seg temps" id="rTemp" role="group" aria-label="Temperatura"><button data-v="quente">Quente</button><button data-v="morno">Morno</button><button data-v="frio">Frio</button><button data-v="junk">Junk</button></div><p class="small mute tpq" id="rTempPq"></p><button class="link" type="button" data-classe>Como classificamos</button></div>
      <div class="cardx box"><h2>Tarefas em aberto <span id="rTkN" class="mute"></span></h2><ul id="rTasks" class="tlist"></ul></div>
    </aside>
  </div>
</section>
</div>

<div class="shade" id="shade" hidden></div>
<div class="modal" id="mNew" hidden role="dialog" aria-modal="true" aria-label="Novo lead">
  <div class="mh"><h2>Novo lead</h2><button class="btn" data-close aria-label="Fechar">✕</button></div>
  <div class="mtabs"><button data-m="manual" class="on">Cadastrar</button><button data-m="csv">Importar planilha</button></div>
  <form data-mp="manual" id="newForm" class="mb">
    <div class="fields" id="nFields"></div>
    <div class="aviso" id="nDup" role="alert" hidden></div>
    <div class="row"><button class="btn brand" type="submit" id="nSalvar">Salvar lead</button><button class="btn" type="button" data-close>Cancelar</button></div>
  </form>
  <div data-mp="csv" class="mb" hidden>
    <p class="small mute">Escolha um arquivo CSV ou cole as linhas aqui. A primeira linha precisa ter o nome das colunas.</p>
    <input id="csvFile" type="file" accept=".csv,text/csv" aria-label="Arquivo CSV">
    <textarea id="csvIn" rows="6" aria-label="Linhas da planilha" placeholder="empresa,telefone,email,instagram,nome,segmento,cidade,origem,valor"></textarea>
    <label>Responsável pelos importados<select id="csvDono"></select></label>
    <div class="row"><button class="btn brand" id="bImportGo" type="button">Importar</button><span id="importMsg" class="small mute" role="status"></span></div>
  </div>
</div>
<div class="modal" id="mClasse" hidden role="dialog" aria-modal="true" aria-labelledby="mcT">
  <div class="mh"><h2 id="mcT">Como classificamos os leads</h2><button class="btn" data-fc aria-label="Fechar">✕</button></div>
  <div class="mb classes">
    <p>O CRM olha quantos canais de contato o lead tem e se eles funcionam: <b>celular ou WhatsApp</b>, <b>e-mail</b> e <b>Instagram</b>.</p>
    <dl><div><dt><span class="sc quente">Quente</span></dt><dd>Nome, celular, e-mail e Instagram. Também quem pediu contato pelo site.</dd></div>
    <div><dt><span class="sc morno">Morno</span></dt><dd>Nome, celular e mais um canal: e-mail ou Instagram.</dd></div>
    <div><dt><span class="sc frio">Frio</span></dt><dd>Só um canal, ou sem celular: por exemplo, só telefone fixo ou 0800.</dd></div>
    <div><dt><span class="sc junk">Junk</span></dt><dd>Sem nome, sem nenhum contato que funcione, ou repetido. Sai da lista de trabalho, mas não é apagado.</dd></div></dl>
    <p>Quando você completa um dado, a temperatura muda sozinha. Depois de falar com a pessoa, escolha a temperatura à mão: a sua escolha sempre vale mais.</p>
  </div>
</div>
<div class="toast" id="toast" hidden role="status"></div>
`
