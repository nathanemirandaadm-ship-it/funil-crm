export const MARKUP = String.raw`


<header class="gh"><div class="ghi">
  <span class="dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
  <b class="logo">Nathan &amp; Miranda CRM</b>
  <div class="gsearch"><input id="gs" type="search" placeholder="Pesquisar leads e oportunidades" autocomplete="off" aria-label="Pesquisa global"><div id="gsr" class="gsr" hidden></div></div>
  <div class="me"><span class="av" id="meAv">?</span><span class="mename" id="meName">Você</span><a href="/sair" class="link small">Sair</a></div>
</div></header>
<nav class="nb" aria-label="Navegação"><span class="app">Vendas</span><div class="tabs scroll">
  <a href="#inicio">Início</a><a href="#leads">Leads</a><a href="#oportunidades">Oportunidades</a><a href="#tarefas">Tarefas</a><a href="#configuracoes">Configurações</a>
</div></nav>

<div class="page">
<div class="note" id="status" role="status"></div>




<section class="view" data-view="inicio">
  <div class="kpis">
    <div class="cardx kpi main"><span>Receita prevista</span><strong id="kFc">R$ 0</strong><small>oportunidades abertas × probabilidade</small></div>
    <div class="cardx kpi"><span>Pipeline aberto</span><strong id="kPipe">R$ 0</strong><small id="kPipeN"></small></div>
    <div class="cardx kpi"><span>Vendas no mês</span><strong id="kWon">R$ 0</strong><small id="kWonN"></small></div>
    <div class="cardx kpi"><span>Leads abertos</span><strong id="kLeads">0</strong><small id="kLeadsN"></small></div>
    <div class="cardx kpi"><span>Ligações hoje</span><strong id="kCalls">0</strong><small id="kCallsN"></small></div>
  </div>
  <div class="hgrid">
    <div class="stackc">
      <div class="cardx"><div class="ch"><h2>Minhas tarefas</h2><a href="#tarefas" class="link small">Ver todas</a></div><ul id="hTasks" class="tlist"></ul></div>
      <div class="cardx aionly"><div class="ch"><h2>Prioridades de hoje</h2><button id="bBrief" class="btn ai">Montar com IA</button></div><ol id="briefList" class="brief"><li class="mute">A IA olha etapa, nota, valor, dono e tempo parado e diz quem contatar primeiro.</li></ol></div>
    </div>
    <div class="stackc">
      <div class="cardx"><div class="ch"><h2>Placar da equipe</h2><span class="small mute">este mês</span></div>
        <table class="stack"><thead><tr><th>Pessoa</th><th class="n">Ligações</th><th class="n">Qualificações</th><th class="n">Conversões</th><th class="n">Vendas</th></tr></thead><tbody id="hBoard"></tbody></table></div>
      <div class="cardx"><div class="ch"><h2>Atividade recente</h2></div><ul id="hFeed" class="feed"></ul></div>
    </div>
  </div>
</section>


<section class="view" data-view="leads" hidden>
  <div class="cardx lvh">
    <div class="lvt"><span class="oi lead">L</span><div><small>Leads</small><select id="lvSel" class="lvsel" aria-label="Lista de leads">
      <option value="abertos">Todos os leads abertos</option><option value="meus">Meus leads</option><option value="quentes">Leads quentes (70+)</option><option value="semnota">Sem nota</option><option value="semdono">Sem proprietário</option><option value="desq">Desqualificados</option><option value="todos">Todos os leads</option></select></div></div>
    <div class="row"><button class="btn brand" data-new>Novo</button><button class="btn" data-import>Importar</button><button class="btn ai" id="bBulk">Qualificar sem nota</button><button class="btn" id="bCsv">Copiar CSV</button></div>
  </div>
  <div class="lvbar"><span id="lvCount" class="small mute"></span><input id="lvQ" type="search" placeholder="Pesquisar nesta lista" aria-label="Pesquisar nesta lista"></div>
  <p id="bulkProg" class="prog" hidden></p>
  <div class="cardx tw"><table class="stack" id="lvTbl"><thead><tr><th>Empresa</th><th>Telefone</th><th>E-mail</th><th>Instagram</th><th>Status</th><th>Nota</th><th>Proprietário</th><th>Próxima ação</th></tr></thead><tbody id="lvBody"></tbody></table></div>
</section>

<section class="view" data-view="oportunidades" hidden>
  <div class="cardx lvh">
    <div class="lvt"><span class="oi opp">O</span><div><small>Oportunidades</small><select id="opSel" class="lvsel" aria-label="Lista de oportunidades">
      <option value="abertas">Todas as abertas</option><option value="minhas">Minhas abertas</option><option value="mes">Fechando este mês</option><option value="ganhas">Ganhas</option><option value="perdidas">Perdidas</option><option value="todas">Todas</option></select></div></div>
    <div class="seg" role="group" aria-label="Visualização"><button id="opKan" class="on">Kanban</button><button id="opList">Lista</button></div>
  </div>
  <div class="lvbar"><span id="opCount" class="small mute"></span><input id="opQ" type="search" placeholder="Pesquisar nesta lista" aria-label="Pesquisar oportunidades"></div>
  <div id="opKanW" class="kan" aria-label="Oportunidades por estágio"></div>
  <div id="opListW" class="cardx tw" hidden><table class="stack"><thead><tr><th>Oportunidade</th><th>Estágio</th><th class="n">Valor</th><th class="n">Prob.</th><th>Fechamento</th><th>Proprietário</th></tr></thead><tbody id="opBody"></tbody></table></div>
</section>

<section class="view" data-view="tarefas" hidden>
  <div class="cardx lvh"><div class="lvt"><span class="oi task">T</span><div><small>Tarefas</small><select id="tkSel" class="lvsel" aria-label="Lista de tarefas"><option value="minhas">Minhas abertas</option><option value="todas">Todas as abertas</option><option value="atrasadas">Atrasadas</option><option value="feitas">Concluídas</option></select></div></div></div>
  <div class="cardx"><ul id="tkList" class="tlist"></ul></div>
</section>


<section class="view" data-view="configuracoes" hidden>
  <div class="grid2">
    <form class="cardx box" id="distForm">
      <h2>Distribuição de leads</h2>
      <p class="mute small">Vale para quem chega pelo site, por planilha ou é cadastrado sem proprietário.</p>
      <div class="opts" id="distModos" role="radiogroup" aria-label="Como distribuir">
        <label><input type="radio" name="dmodo" value="rodizio"><span><b>Rodízio</b>Um lead para cada pessoa, na ordem.</span></label>
        <label><input type="radio" name="dmodo" value="carga"><span><b>Quem tem menos em aberto</b>Vai para quem está com menos leads e oportunidades abertos.</span></label>
        <label><input type="radio" name="dmodo" value="fixo"><span><b>Sempre a mesma pessoa</b>Tudo cai com quem você escolher.</span></label>
        <label><input type="radio" name="dmodo" value="manual"><span><b>Manual</b>O lead chega sem proprietário e alguém da equipe assume.</span></label>
      </div>
      <div id="distPessoas"><h3>Quem recebe</h3><p class="small mute">Desmarque quem estiver de folga ou com a agenda cheia.</p><ul class="feed" id="distLista"></ul></div>
      <label id="distFixoW">Quem recebe<select id="distFixo"></select></label>
      <div class="row"><button class="btn brand" type="submit" id="distSalvar">Salvar</button><span id="distMsg" class="small mute" role="status"></span></div>
      <div class="row distagora" id="distAgoraW"><span class="small" id="distSem"></span><button class="btn" type="button" id="distAgora">Distribuir agora</button></div>
    </form>
    <div class="stackc">
      <div class="cardx box"><h2>Equipe</h2><ul id="teamList" class="feed"></ul>
        <p class="small mute">Quem abre o CRM com acesso de edição entra nesta lista e pode ser dono de leads e tarefas. Para trazer alguém, use o convite abaixo.</p></div>
      <div class="cardx box" id="inviteBox" hidden><h2>Convidar pessoa</h2><p class="small mute">Só e-mails convidados conseguem criar conta. Copie o link e envie pelo WhatsApp: a pessoa cria a senha e ativa o app autenticador.</p>
        <form id="invForm" class="row"><input id="inv_email" type="email" placeholder="email@exemplo.com" required style="flex:1 1 220px;width:auto" aria-label="E-mail"><select id="inv_papel" style="width:auto" aria-label="Papel"><option value="vendedor">Vendedor</option><option value="admin">Administrador</option></select><button class="btn brand" type="submit">Convidar</button></form>
        <ul id="invList" class="feed"></ul></div>
      <div class="cardx box" id="exBox" hidden><h2>Dados de exemplo</h2><p class="small mute" id="exInfo"></p><div class="row"><button class="btn danger" id="clearEx">Remover exemplos</button></div></div>
    </div>
  </div>
</section>


<section class="view" data-view="record" hidden>
  <div class="cardx hl">
    <div class="hlt">
      <span class="oi lead" id="rIcon">L</span>
      <div class="hln"><small id="rType">Lead</small><h1 id="rName">…</h1></div>
      <div class="row"><button class="btn" id="aCall">Registrar chamada</button><button class="btn" id="aTask">Nova tarefa</button><button class="btn" id="aNote">Nova anotação</button><button class="btn brand" id="aConvert">Converter</button></div>
    </div>
    <dl class="hlf" id="rHl"></dl>
  </div>
  <div class="cardx pathc">
    <div class="path scroll" id="rPath" aria-label="Etapas"></div>
    <div class="pathact"><span id="rGuide" class="small"></span><button class="btn brand" id="pMark">Marcar como etapa atual</button></div>
    <div id="closeBox" class="closebox" hidden></div>
  </div>
  <div class="rgrid">
    <div class="cardx">
      <div class="rtabs" role="tablist"><button data-t="atividade" class="on">Atividade</button><button data-t="detalhes">Detalhes</button><button data-t="anotacoes">Anotações <span id="nCount"></span></button><button data-t="ia" class="aionly">Qualificação IA</button></div>
      <div data-p="atividade">
        <div class="comp">
          <div class="ctabs"><button data-c="call" class="on">Registrar chamada</button><button data-c="task">Nova tarefa</button><button data-c="msg" class="aionly">Mensagem com IA</button></div>
          <form data-cp="call" id="callForm">
            <div class="fields">
              <label>Resultado<select id="cl_res"><option>Conversou</option><option>Não atendeu</option><option>Caixa postal</option><option>Pediu retorno</option><option>Número errado</option></select></label>
              <label>Duração (min)<input id="cl_dur" type="number" min="0" step="1" inputmode="numeric"></label>
              <label class="w">Comentários<textarea id="cl_txt" rows="3" placeholder="O que foi falado, dores, objeções, combinados"></textarea></label>
              <label>Próxima ação (vira tarefa)<input id="cl_next" placeholder="Ex.: enviar proposta"></label>
              <label>Data<input id="cl_date" type="date"></label>
            </div>
            <div class="row"><button class="btn brand" type="submit">Salvar chamada</button></div>
          </form>
          <form data-cp="task" id="taskForm" hidden>
            <div class="fields">
              <label class="w">Assunto<input id="tk_tit" placeholder="Ex.: ligar para apresentar a proposta" required></label>
              <label>Vencimento<input id="tk_date" type="date"></label>
              <label>Atribuída a<select id="tk_dono"></select></label>
            </div>
            <div class="row"><button class="btn brand" type="submit">Salvar tarefa</button></div>
          </form>
          <div data-cp="msg" hidden>
            <div class="fields">
              <label>Canal<select id="m_canal"><option>WhatsApp</option><option>E-mail</option><option>LinkedIn</option><option>Direct do Instagram</option></select></label>
              <label>Objetivo<select id="m_obj"><option>Primeiro contato</option><option>Follow-up sem resposta</option><option>Agendar reunião</option><option>Enviar proposta</option><option>Contornar objeção</option><option>Reativar lead frio</option><option>Pedir indicação após a venda</option></select></label>
            </div>
            <div class="row"><button class="btn ai" id="bMsg" type="button">Escrever</button><button class="btn" id="bMsgCopy" type="button" hidden>Copiar</button><button class="btn" id="bMsgLog" type="button" hidden>Registrar como enviada</button></div>
            <div id="msgOut" class="out" hidden></div>
          </div>
        </div>
        <h3>Próximas e atrasadas</h3><ul class="tl" id="tlNext"></ul>
        <h3>Histórico</h3><ul class="tl" id="tlPast"></ul>
      </div>
      <div data-p="detalhes" hidden>
        <div class="dhead"><h3>Informações</h3><button class="btn" id="dEdit">Editar</button></div>
        <dl class="dgrid" id="dView"></dl>
        <form id="dForm" hidden><div class="fields" id="dFields"></div><div class="row" style="margin-top:12px"><button class="btn brand" type="submit">Salvar</button><button class="btn" type="button" id="dCancel">Cancelar</button></div></form>
        <div id="siteBox" hidden><h3>O que a pessoa respondeu no site</h3><div class="out" id="siteOut" style="margin-top:6px"></div></div>
        <p class="sys" id="sysInfo"></p>
        <div class="row" style="margin-top:12px"><button class="btn danger" id="aDel">Excluir registro</button></div>
      </div>
      <div data-p="anotacoes" hidden>
        <form id="noteForm" class="box">
          <label>Título<input id="nt_tit" placeholder="Ex.: Reunião de diagnóstico"></label>
          <label>Anotação<textarea id="nt_body" rows="5" placeholder="Escreva o que a equipe precisa saber sobre este lead"></textarea></label>
          <div class="row"><button class="btn brand" type="submit">Salvar anotação</button></div>
        </form>
        <div class="notes" id="noteList"></div>
      </div>
      <div data-p="ia" hidden><div id="qualOut" class="qual"></div></div>
    </div>
    <aside class="side">
      <div class="cardx box aionly">
        <h2>Assistente de IA</h2>
        <div id="aiMini"></div>
        <div class="row"><button class="btn ai" id="bQual">Qualificar</button><button class="btn" id="bPrep">Preparar ligação</button></div>
        <div id="prepOut" class="out" hidden></div>
        <div class="row"><button class="btn" id="bPrepCopy" hidden>Copiar roteiro</button></div>
        <button class="link small" id="bIcp" type="button" style="justify-self:start">Ajustar o que a IA sabe sobre a nossa oferta</button>
      </div>
      <div class="cardx box"><h2>Proprietário</h2><select id="rOwner" aria-label="Proprietário"></select></div>
      <div class="cardx box"><h2>Tarefas abertas <span id="rTkN" class="mute"></span></h2><ul id="rTasks" class="tlist"></ul></div>
    </aside>
  </div>
</section>
</div>


<div class="shade" id="shade" hidden></div>
<div class="modal" id="mNew" hidden role="dialog" aria-label="Novo lead">
  <div class="mh"><h2>Novo lead</h2><button class="btn" data-close aria-label="Fechar">✕</button></div>
  <div class="mtabs"><button data-m="manual" class="on">Cadastro</button><button data-m="colar" class="aionly">Colar com IA</button><button data-m="csv">Importar planilha</button></div>
  <form data-mp="manual" id="newForm" class="mb">
    <div class="fields" id="nFields"></div>
    <label class="chk aionly"><input type="checkbox" id="n_auto" checked> Qualificar com IA ao salvar</label>
    <div class="row"><button class="btn brand" type="submit">Salvar</button><button class="btn" type="button" data-close>Cancelar</button></div>
  </form>
  <div data-mp="colar" class="mb" hidden>
    <p class="small mute" style="margin:0">Cole uma conversa de WhatsApp, um e-mail, a bio de um perfil ou anotações de um evento. A IA preenche o cadastro para você revisar.</p>
    <textarea id="paste" rows="9" placeholder="Ex.: Oi, sou a Renata do Studio Bella, salão em São Miguel..."></textarea>
    <div class="row"><button class="btn ai" id="bExtract" type="button">Extrair dados</button></div>
  </div>
  <div data-mp="csv" class="mb" hidden>
    <p class="small mute" style="margin:0">Cole um CSV com cabeçalho (empresa, telefone, email, instagram, nome, segmento, cidade, origem, valor) ou escolha o arquivo. Os leads entram como Novo.</p>
    <textarea id="csvIn" rows="6" placeholder="empresa,telefone,email,instagram,nome,segmento,cidade,origem,valor"></textarea>
    <label>Proprietário dos importados<select id="csvDono"></select></label>
    <div class="row"><input id="csvFile" type="file" accept=".csv,text/csv" style="flex:1 1 200px;width:auto"><button class="btn brand" id="bImportGo" type="button">Importar</button></div>
    <p id="importMsg" class="small mute" style="margin:0"></p>
  </div>
</div>
<div class="modal" id="mIcp" hidden role="dialog" aria-label="O que a IA sabe sobre a oferta">
  <div class="mh"><h2>O que a IA sabe sobre a oferta</h2><button class="btn" type="button" data-icpx aria-label="Fechar">✕</button></div>
  <form class="mb" id="icpForm">
      <p class="mute small">Vale para a equipe toda. A IA usa estas respostas para dar nota, sugerir o próximo passo e escrever mensagens.</p>
      <label>O que vocês vendem<textarea id="i_oferta" rows="3" placeholder="Produto ou serviço, o resultado que entrega e o preço ou faixa."></textarea></label>
      <label>Quem compra melhor<textarea id="i_icp" rows="3" placeholder="Segmento, porte, faturamento, quem decide, dores típicas."></textarea></label>
      <div class="fields"><label>Ticket médio (R$)<input id="i_ticket" type="number" min="0" step="50"></label><label>Região de atuação<input id="i_regiao"></label></div>
      <label>Quando desqualificar<textarea id="i_nao" rows="2" placeholder="Ex.: sem orçamento mínimo, fora da região, já tem agência."></textarea></label>
      <label>Tom de voz das mensagens<input id="i_tom" placeholder="Ex.: próximo, direto, sem jargão, trata por você"></label>
      <div class="row"><button class="btn brand" type="submit">Salvar</button><span id="icpMsg" class="small mute"></span></div>
    </form>
</div>
<div class="toast" id="toast" hidden role="status"></div>



`;
