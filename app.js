/* ============================================================
   ServiçosConecta — aplicativo piloto Muriaé-MG (v1)
   ------------------------------------------------------------
   ARQUITETURA DESTA VERSÃO
   - PWA estático (HTML/CSS/JS), sem dependências e sem custo.
   - Dados do usuário (cadastro, favoritos, avaliações e
     solicitações) ficam no localStorage DESTE aparelho.
     Isso é proposital no piloto: valida o fluxo sem servidor.
   - PARA LIGAR O BACKEND depois, basta substituir as funções
     do objeto `Store` e de `enviarSolicitacao` por chamadas
     fetch() à API (login real, banco por cidade, aprovação
     de prestadores e notificações). As telas não mudam.
   - Senha: guardada só como hash SHA-256 local para o fluxo
     de "entrar" funcionar no piloto. NÃO é autenticação real
     nem deve ser reaproveitada em produção.
   ============================================================ */
'use strict';

/* App instalado: garante o nome + município visíveis no topo. Com
   viewport-fit=cover e barra de status translúcida, o cabeçalho pode
   nascer sob a barra de status/Dynamic Island. A classe já é ligada por
   script inline no index.html (primeiro desenho); aqui só reforçamos.
   Não medimos mais o inset: a reserva anterior, condicionada à medição
   e de apenas 58px, deixava o topo parcialmente cortado ao abrir —
   o CSS agora garante no mínimo 78px no modo standalone. */
(function garantirTopoVisivel() {
  try {
    const standalone = window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
    if (!standalone) return;
    document.documentElement.classList.add('standalone', 'safe-top-fallback');
  } catch (e) { /* segue o CSS padrão */ }
})();

/* ---------------- Utilidades ---------------- */
const $ = (sel, el) => (el || document).querySelector(sel);
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const digits = (s) => String(s || '').replace(/\D/g, '');
const uid = () => 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const CATEGORIA_ALIASES = {
  barbeiro: 'beleza', celular: 'celular-e-informatica',
  'tecnico-de-celular': 'celular-e-informatica', frete: 'frete-e-mudanca',
  professor: 'professor-particular', hidraulica: 'hidraulica-e-pocos',
  jardineiro: 'jardinagem', 'limpeza-estofados': 'limpeza-de-estofados', 'pequenos-reparos': 'marido-de-aluguel'
};
const normalizarCategoria = (id) => CATEGORIA_ALIASES[id] || id;
const catById = (id) => CATEGORIAS.find((c) => c.id === normalizarCategoria(id)) ||
  { nome: id, icone: '🛠️' };
const iniciais = (nome) => nome.split(/\s+/).filter(Boolean).slice(0, 2)
  .map((p) => p[0].toUpperCase()).join('');

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => { t.hidden = true; }, 3400);
}

async function hashSenha(senha) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(senha));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    return 'plain:' + senha; // contexto sem crypto.subtle (ex.: arquivo local)
  }
}

/* ---------------- Store local (trocar por API depois) ---------------- */
const Store = {
  KEY: 'servicosconecta_v1',
  load() {
    try {
      return Object.assign(
        { contas: [], sessao: null, prestadores: [], favoritos: [], avaliacoes: [], solicitacoes: [] },
        JSON.parse(localStorage.getItem(this.KEY) || '{}')
      );
    } catch (e) {
      return { contas: [], sessao: null, prestadores: [], favoritos: [], avaliacoes: [], solicitacoes: [] };
    }
  },
  save(db) { localStorage.setItem(this.KEY, JSON.stringify(db)); }
};
let db = Store.load();
db.prestadores.forEach((p) => { p.categoria = normalizarCategoria(p.categoria); });
const persist = () => Store.save(db);
const contaAtual = () => db.contas.find((c) => c.id === db.sessao) || null;
const todosPrestadores = () => PRESTADORES_SEED.concat(db.prestadores);
const prestadorById = (id) => todosPrestadores().find((p) => p.id === id) || null;
const avaliacoesDe = (pid) => db.avaliacoes.filter((a) => a.prestadorId === pid);
function mediaDe(pid) {
  const av = avaliacoesDe(pid);
  if (!av.length) return null;
  return av.reduce((s, a) => s + a.nota, 0) / av.length;
}

/* ---------------- Navegação ---------------- */
let rotaAtual = 'home';
function navegar(rota, params) {
  rotaAtual = rota;
  $('#splash').hidden = true;
  $('#app').hidden = false;
  document.querySelectorAll('[data-nav]').forEach((b) => {
    b.classList.toggle('active', b.dataset.nav === rota ||
      (rota === 'lista' && b.dataset.nav === 'buscar') ||
      (rota === 'detalhe' && b.dataset.nav === 'buscar'));
  });
  const view = $('#view');
  view.innerHTML = VIEWS[rota] ? VIEWS[rota](params || {}) : VIEWS.home();
  window.scrollTo(0, 0);
  if (AFTER[rota]) AFTER[rota](params || {});
}
/* ---------------- Fechar / sair ----------------
   Botão "Sair" no topo (pedido de Patrick em 31/12/2026; palavra em
   vez de ✕, mais intuitiva). Limite honesto:
   aplicativo web instalado no iPhone não se fecha pelo código — quem
   fecha é o sistema, deslizando de baixo para cima. Ao tocar, tentamos
   window.close() (fecha em alguns navegadores/abas abertas por script)
   e, se a janela continuar aberta, mostramos a tela de saída limpa com
   a orientação e botão para voltar. Nada de tela morta. */
function fecharApp() {
  try { window.close(); } catch (e) { /* segue para a tela de saída */ }
  setTimeout(() => {
    const tela = $('#exit-screen');
    if (!tela) return;
    tela.hidden = false;
    const voltar = tela.querySelector('[data-close-back]');
    if (voltar) voltar.focus();
  }, 350);
}
function voltarDoFechar() {
  const tela = $('#exit-screen');
  if (tela) tela.hidden = true;
  const fechar = document.querySelector('[data-close-app]');
  if (fechar) fechar.focus();
}
document.addEventListener('click', (ev) => {
  if (ev.target.closest('[data-close-app]')) { fecharApp(); return; }
  if (ev.target.closest('[data-close-back]')) { voltarDoFechar(); return; }
  if (ev.target.closest('[data-install-dismiss]')) { dispensarConviteInstalar(); return; }
  if (ev.target.closest('[data-install]')) { instalarApp(); return; }
  const go = ev.target.closest('[data-go]');
  if (go) { navegar(go.dataset.go); return; }
  const nav = ev.target.closest('[data-nav]');
  if (nav) navegar(nav.dataset.nav);
});

/* ---------------- Componentes ---------------- */
function estrelas(media) {
  if (media == null) return '<span class="muted">Ainda sem avaliações</span>';
  const cheias = Math.round(media);
  return '<span class="stars" aria-label="Nota ' + media.toFixed(1) + ' de 5">' +
    '★'.repeat(cheias) + '☆'.repeat(5 - cheias) + '</span> ' +
    '<b>' + media.toFixed(1).replace('.', ',') + '</b>';
}
function badgeStatus(p) {
  return p.status === 'ativo'
    ? '<span class="badge ativo">✓ Contato liberado</span>'
    : '<span class="badge">Em validação — contato mediante solicitação</span>';
}

/* DISPONIBILIDADE:INICIO
   Ícone de disponibilidade da v1 (decisões de Patrick em
   31/12/2026), nas cores e palavras dele, para qualquer pessoa
   entender sem aprender símbolo:
   - verde    "Disponível para atendimento": dentro do horário
              de atendimento informado pelo prestador;
   - cinza    "Em atendimento": ainda não está livre para um
              novo atendimento, mas abre em até 60 minutos
              (o detalhe mostra "abre às HHh"). É o estado de
              transição/pausa curta que dá para inferir do
              horário na v1;
   - vermelho "Indisponível": fora do horário.
   Calculado pelo horário informado (dias + faixa) e pelo relógio
   do aparelho, no fuso local. NÃO é presença ao vivo: na fase 2,
   com o "disponível agora ao vivo", o prestador poderá marcar
   "Em atendimento" manualmente (e ligar o verde) em tempo real
   (ver fase-2-banco-e-painel-admin.md). Nos perfis em validação o
   horário é de referência do piloto, a confirmar com o prestador. */
const HORARIO_PADRAO = { dias: [1, 2, 3, 4, 5, 6], abre: '08:00', fecha: '18:00' };
const DIAS_ABREV = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function minutosDe(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  if (!m) return null;
  const total = Number(m[1]) * 60 + Number(m[2]);
  return total >= 0 && total < 24 * 60 ? total : null;
}
function normalizarHorario(h) {
  if (!h || !Array.isArray(h.dias)) return null;
  const dias = [...new Set(h.dias.map(Number).filter((d) => d >= 0 && d <= 6))];
  const abre = minutosDe(h.abre), fecha = minutosDe(h.fecha);
  if (!dias.length || abre == null || fecha == null || fecha <= abre) return null;
  return { dias, abre: h.abre, fecha: h.fecha };
}
const fmtHora = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return m ? h + 'h' + String(m).padStart(2, '0') : h + 'h';
};
function textoDias(dias) {
  const chave = dias.slice().sort((a, b) => a - b).join(',');
  if (chave === '0,1,2,3,4,5,6') return 'todos os dias';
  if (chave === '1,2,3,4,5') return 'seg a sex';
  if (chave === '1,2,3,4,5,6') return 'seg a sáb';
  if (chave === '0,6') return 'sáb e dom';
  return [1, 2, 3, 4, 5, 6, 0].filter((d) => dias.includes(d))
    .map((d) => DIAS_ABREV[d]).join(', ');
}
function textoHorario(p) {
  const h = normalizarHorario(p && p.horario) || HORARIO_PADRAO;
  return textoDias(h.dias) + ', das ' + fmtHora(h.abre) + ' às ' + fmtHora(h.fecha);
}
function disponibilidade(p, agora) {
  const h = normalizarHorario(p && p.horario) || HORARIO_PADRAO;
  const confirmado = Boolean(p && p.horarioConfirmado);
  const agoraDate = agora instanceof Date ? agora : new Date();
  const minutos = agoraDate.getHours() * 60 + agoraDate.getMinutes();
  const abre = minutosDe(h.abre), fecha = minutosDe(h.fecha);
  if (h.dias.includes(agoraDate.getDay()) && minutos >= abre && minutos < fecha) {
    return { estado: 'disponivel', rotulo: 'Disponível para atendimento',
      detalhe: 'até ' + fmtHora(h.fecha), horario: h, confirmado };
  }
  // Próxima abertura nos próximos 7 dias: se for em até 60 minutos,
  // cinza "Em atendimento" (transição: ainda não livre, mas abrindo
  // já — o detalhe diz a hora); senão, vermelho "Indisponível".
  let menorEspera = Infinity;
  for (let soma = 0; soma <= 7; soma++) {
    const dia = (agoraDate.getDay() + soma) % 7;
    if (!h.dias.includes(dia)) continue;
    const espera = soma * 24 * 60 + abre - minutos;
    if (espera > 0 && espera < menorEspera) menorEspera = espera;
  }
  if (menorEspera <= 60) {
    return { estado: 'em-atendimento', rotulo: 'Em atendimento',
      detalhe: 'abre às ' + fmtHora(h.abre), horario: h, confirmado };
  }
  return { estado: 'indisponivel', rotulo: 'Indisponível',
    detalhe: textoHorario(p), horario: h, confirmado };
}
/* Quem está disponível para atendimento aparece primeiro; o
   restante mantém a ordem atual (ordenação estável). */
function ordenarPorDisponibilidade(lista, agora) {
  const momento = agora instanceof Date ? agora : new Date();
  return lista
    .map((p, i) => ({ p, i, disponivel: disponibilidade(p, momento).estado === 'disponivel' }))
    .sort((a, b) => (b.disponivel - a.disponivel) || (a.i - b.i))
    .map((x) => x.p);
}
/* DISPONIBILIDADE:FIM */
function badgeDisponibilidade(p) {
  const d = disponibilidade(p);
  const fonte = d.confirmado
    ? 'Horário informado pelo prestador: ' + textoHorario(p)
    : 'Horário de referência do piloto, a confirmar com o prestador: ' + textoHorario(p);
  return '<span class="badge disp disp-' + d.estado + '" title="' + esc(fonte) + '">' +
    '<span class="disp-dot" aria-hidden="true"></span>' +
    esc(d.rotulo) + (d.estado === 'indisponivel' ? '' : ' · ' + esc(d.detalhe)) +
    '</span>' +
    (d.confirmado ? '' :
      '<span class="disp-note">horário a confirmar com o prestador</span>');
}
/* Campos de horário de atendimento (cadastro e Meu negócio):
   dias da semana + faixa abre/fecha, editáveis pelo prestador. */
function camposHorario(prefixo, horario) {
  const h = normalizarHorario(horario) || HORARIO_PADRAO;
  const ordem = [1, 2, 3, 4, 5, 6, 0];
  return '<div class="field"><label>Dias de atendimento</label>' +
    '<div class="radio-row dias-row">' + ordem.map((d) =>
      '<label><input type="checkbox" name="dias-' + prefixo + '" value="' + d + '"' +
      (h.dias.includes(d) ? ' checked' : '') + '>' + DIAS_ABREV[d] + '</label>').join('') +
    '</div></div>' +
    '<div class="time-row">' +
      '<div class="field"><label for="' + prefixo + '-abre">Abre às</label>' +
        '<input id="' + prefixo + '-abre" type="time" value="' + esc(h.abre) + '"></div>' +
      '<div class="field"><label for="' + prefixo + '-fecha">Fecha às</label>' +
        '<input id="' + prefixo + '-fecha" type="time" value="' + esc(h.fecha) + '"></div>' +
    '</div>' +
    '<div class="error" id="erro-horario-' + prefixo + '" hidden>' +
      'Escolha ao menos um dia e um horário de fechamento depois da abertura.</div>';
}
function lerHorario(prefixo) {
  const dias = Array.from(
    document.querySelectorAll('input[name="dias-' + prefixo + '"]:checked'))
    .map((el) => Number(el.value));
  const abreEl = document.getElementById(prefixo + '-abre');
  const fechaEl = document.getElementById(prefixo + '-fecha');
  const h = normalizarHorario({
    dias, abre: abreEl ? abreEl.value : '', fecha: fechaEl ? fechaEl.value : ''
  });
  const erro = document.getElementById('erro-horario-' + prefixo);
  if (erro) erro.hidden = Boolean(h);
  return h;
}
/* Convite forte para instalar, SEM trava: quem chega pelo QR/link
   vê os prestadores na hora; o convite só incentiva a fidelização.
   Fechar o convite o esconde nesta visita e por 7 dias no aparelho. */
const CONVITE_INSTALAR_KEY = 'servicosconecta_convite_instalar_dispensado_ate';
const CONVITE_INSTALAR_DIAS = 7;
function conviteInstalarDispensado() {
  try {
    if (sessionStorage.getItem(CONVITE_INSTALAR_KEY) === '1') return true;
  } catch (e) { /* sem sessão: vale o prazo guardado abaixo */ }
  try {
    return Number(localStorage.getItem(CONVITE_INSTALAR_KEY) || 0) > Date.now();
  } catch (e) { return false; }
}
function dispensarConviteInstalar() {
  try { sessionStorage.setItem(CONVITE_INSTALAR_KEY, '1'); } catch (e) { /* segue sem sessão */ }
  try {
    localStorage.setItem(CONVITE_INSTALAR_KEY,
      String(Date.now() + CONVITE_INSTALAR_DIAS * 24 * 60 * 60 * 1000));
  } catch (e) { /* aparelho sem armazenamento: some ao menos nesta tela */ }
  document.querySelectorAll('[data-install-invite]').forEach((el) => { el.hidden = true; });
}
const ICONE_INSTALAR = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" ' +
  'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ' +
  'aria-hidden="true"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 21h16"/></svg>';
function conviteInstalar(contexto) {
  const posPedido = contexto === 'pedido';
  const titulo = posPedido
    ? 'Guarde o ServiçosConecta na tela do celular'
    : 'Instale o ServiçosConecta e tenha o serviço na tela do celular';
  const texto = posPedido
    ? 'Assim você acompanha seus pedidos e encontra novos serviços em um toque, sem cadastro.'
    : 'Grátis e sem cadastro para quem busca serviço. Volte em um toque quando precisar.';
  return '<aside class="install-invite" data-install-invite="' + contexto + '" hidden ' +
    'aria-label="Convite para instalar o aplicativo">' +
    '<img class="install-invite-icon" src="icons/icon-192.png" alt="" width="54" height="54">' +
    '<div class="install-invite-main"><strong>' + titulo + '</strong>' +
    '<p>' + texto + '</p></div>' +
    '<button class="install-invite-close" data-install-dismiss ' +
      'aria-label="Fechar convite para instalar o aplicativo">×</button>' +
    '<button class="btn btn-gold install-invite-btn" data-install hidden>' +
      ICONE_INSTALAR + 'Instalar o aplicativo</button>' +
  '</aside>';
}

function cardPrestador(p) {
  const fav = db.favoritos.includes(p.id);
  return '<article class="card">' +
    '<div class="provider-card">' +
      '<div class="avatar" aria-hidden="true">' + esc(iniciais(p.nome)) + '</div>' +
      '<div class="provider-main">' +
        '<div class="provider-name">' + esc(p.nome) + '</div>' +
        '<div class="provider-spec">' + esc(p.especialidade || catById(p.categoria).nome) + '</div>' +
        '<div class="provider-addr">📍 ' + esc(p.endereco) + '</div>' +
        '<div style="margin-top:5px">' + estrelas(mediaDe(p.id)) + '</div>' +
        '<div>' + badgeDisponibilidade(p) + '</div>' +
        badgeStatus(p) +
      '</div>' +
      '<button class="fav-btn' + (fav ? ' on' : '') + '" data-fav="' + p.id + '" ' +
        'aria-label="' + (fav ? 'Remover dos favoritos' : 'Favoritar') + ' ' + esc(p.nome) + '">' +
        (fav ? '♥' : '♡') + '</button>' +
    '</div>' +
    '<button class="btn btn-gold" data-detalhe="' + p.id + '">Ver perfil e pedir orçamento</button>' +
  '</article>';
}
function listaPrestadores(lista, vazioHtml) {
  if (!lista.length) return vazioHtml;
  return ordenarPorDisponibilidade(lista).map(cardPrestador).join('');
}
const VAZIO_CATEGORIA = (cat) =>
  '<div class="empty"><span class="big">' + cat.icone + '</span>' +
  '<b>Ainda não há colaborador cadastrado em ' + esc(cat.nome) + ' no piloto.</b><br>' +
  (cat.descricao ? esc(cat.descricao) + '<br>' : '') +
  'Estamos captando empresas e prestadores por indicação em Muriaé. ' +
  'Cadastre-se como colaborador ou indique alguém de confiança.</div>' +
  '<button class="btn btn-gold" data-go="cadastro-prestador">Sou profissional ou empresa — quero entrar</button>';

function ligarCards() {
  document.querySelectorAll('[data-detalhe]').forEach((b) =>
    b.addEventListener('click', () => navegar('detalhe', { id: b.dataset.detalhe })));
  document.querySelectorAll('[data-fav]').forEach((b) =>
    b.addEventListener('click', () => {
      const id = b.dataset.fav;
      if (db.favoritos.includes(id)) {
        db.favoritos = db.favoritos.filter((f) => f !== id);
        toast('Removido dos favoritos.');
      } else {
        db.favoritos.push(id);
        toast('Adicionado aos favoritos ❤️');
      }
      persist();
      navegar(rotaAtual, ultimoParams);
    }));
}
let ultimoParams = {};
const _navegar = navegar;
navegar = function (rota, params) { ultimoParams = params || {}; _navegar(rota, params); };

/* Busca: nome, categoria, especialidade e sinônimos do dia a dia.
   Expressões mais longas vencem ("limpeza de estofados" não cai em
   diarista; "conserto de celular" não cai em pequenos reparos). */
function categoriaPorSinonimo(q) {
  const chaves = Object.keys(SINONIMOS).sort((a, b) => b.length - a.length);
  const chave = chaves.find((k) => q === k || q.startsWith(k + ' ') ||
    q.endsWith(' ' + k) || q.includes(' ' + k + ' '));
  return chave ? SINONIMOS[chave] : null;
}
function buscar(termo) {
  const q = norm(termo).trim();
  if (!q) return todosPrestadores();
  const catSinonimo = categoriaPorSinonimo(q);
  return todosPrestadores().filter((p) => {
    const cat = catById(p.categoria);
    const texto = norm(p.nome + ' ' + p.especialidade + ' ' + cat.nome + ' ' + p.endereco);
    return texto.includes(q) || norm(cat.nome).includes(q) ||
      (catSinonimo && normalizarCategoria(p.categoria) === catSinonimo);
  });
}

/* ---------------- Telas ---------------- */
const VIEWS = {};
const AFTER = {};

VIEWS.home = () => {
  const conta = contaAtual();
  return '<section class="hero">' +
    '<h1>' + (conta ? 'Olá, ' + esc(conta.nome.split(' ')[0]) + '! 👋' : 'O que você precisa hoje?') + '</h1>' +
    '<p>Profissionais e empresas de Muriaé-MG, perto de você.</p>' +
    '<div class="searchbox"><span aria-hidden="true">🔎</span>' +
      '<input id="busca-home" type="search" placeholder="Ex.: reforma, faxina, ar-condicionado…" ' +
      'aria-label="Buscar serviço ou prestador"></div>' +
  '</section>' +
  conviteInstalar('entrada') +
  '<div class="section-title"><h2>Categorias do piloto</h2></div>' +
  '<div class="cat-grid">' + CATEGORIAS.map((c) =>
    '<button class="cat-tile" data-cat="' + c.id + '">' +
    '<span class="cat-emoji" aria-hidden="true">' + c.icone + '</span>' + esc(c.nome) + '</button>'
  ).join('') + '</div>' +
  '<div class="section-title"><h2>Prestadores em Muriaé</h2></div>' +
  '<div class="notice">🚧 <b>Piloto em validação:</b> estes prestadores foram convidados ' +
  'para testar o aplicativo. O contato direto é liberado após a aprovação de cada um — ' +
  'por enquanto, registre sua solicitação de orçamento pelo perfil.</div>' +
  listaPrestadores(todosPrestadores(), '') +
  (conta ? '' :
    '<button class="btn btn-outline" data-go="conta">Entrar ou criar conta</button>') +
  '<button class="btn btn-blue" data-go="cadastro-prestador">Sou profissional ou empresa</button>' +
  '<footer class="app-footer">ServiçosConecta — piloto Muriaé-MG<br>' +
  'Conectando quem precisa a quem sabe fazer.<br>' +
  '<a href="termos.html">Termos de Uso</a> · ' +
  '<a href="privacidade.html">Política de Privacidade</a></footer>';
};
AFTER.home = () => {
  ligarCards();
  atualizarBotoesInstalar();
  document.querySelectorAll('[data-cat]').forEach((b) =>
    b.addEventListener('click', () => navegar('lista', { categoria: b.dataset.cat })));
  const input = $('#busca-home');
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') navegar('lista', { termo: input.value });
  });
};

VIEWS.buscar = () =>
  '<section class="hero"><h1>Buscar</h1>' +
  '<p>Escreva do seu jeito: “reforma na cozinha”, “faxina sexta”, “montar guarda-roupa”…</p>' +
  '<div class="searchbox"><span aria-hidden="true">🔎</span>' +
  '<input id="busca-input" type="search" placeholder="Qual serviço você procura?" aria-label="Buscar serviço"></div>' +
  '</section><div id="busca-resultados" style="margin-top:16px"></div>';
AFTER.buscar = () => {
  const input = $('#busca-input');
  const box = $('#busca-resultados');
  const render = () => {
    const res = buscar(input.value);
    box.innerHTML = input.value.trim()
      ? '<p class="muted">' + res.length + ' resultado(s) para “' + esc(input.value.trim()) + '”</p>' +
        listaPrestadores(res, '<div class="empty"><span class="big">🔍</span>Nada encontrado. ' +
          'Tente outra palavra ou veja as categorias na tela inicial.</div>')
      : '<p class="muted">Todos os prestadores do piloto:</p>' + listaPrestadores(res, '');
    ligarCards();
  };
  input.addEventListener('input', render);
  render();
  input.focus();
};

VIEWS.lista = (params) => {
  if (params.categoria) params = Object.assign({}, params,
    { categoria: normalizarCategoria(params.categoria) });
  const cat = catById(params.categoria);
  const lista = params.categoria
    ? todosPrestadores().filter((p) => p.categoria === params.categoria)
    : buscar(params.termo || '');
  const titulo = params.categoria ? cat.icone + ' ' + cat.nome : 'Resultados da busca';
  return '<button class="back-btn" data-go="home">‹ Voltar</button>' +
    '<section class="hero"><h1>' + esc(titulo) + '</h1>' +
    '<p>' + lista.length + ' prestador(es) em Muriaé-MG</p></section>' +
    (params.categoria ? conviteInstalar('entrada') : '') +
    listaPrestadores(lista, params.categoria ? VAZIO_CATEGORIA(cat) :
      '<div class="empty"><span class="big">🔍</span>Nada encontrado para essa busca.</div>');
};
AFTER.lista = () => { ligarCards(); atualizarBotoesInstalar(); };

VIEWS.favoritos = () => {
  const lista = todosPrestadores().filter((p) => db.favoritos.includes(p.id));
  return '<section class="hero"><h1>❤️ Favoritos</h1>' +
    '<p>Prestadores que você marcou para chamar de novo.</p></section>' +
    listaPrestadores(lista,
      '<div class="empty"><span class="big">🤍</span>Nenhum favorito ainda.<br>' +
      'Toque no coração de um prestador para guardar aqui.</div>');
};
AFTER.favoritos = ligarCards;

VIEWS.solicitacoes = () => {
  const conta = contaAtual();
  const minhas = db.solicitacoes.slice().reverse();
  if (!minhas.length) {
    return '<section class="hero"><h1>📋 Meus pedidos</h1></section>' +
      '<div class="empty"><span class="big">📋</span>Nenhuma solicitação de orçamento ainda.<br>' +
      'Escolha um prestador e toque em “Pedir orçamento”.</div>' +
      '<button class="btn btn-gold" data-go="buscar">Buscar prestador</button>';
  }
  return '<section class="hero"><h1>📋 Meus pedidos</h1>' +
    '<p>Solicitações registradas neste aparelho' + (conta ? ' para ' + esc(conta.nome) : '') + '.</p></section>' +
    minhas.map((s) => {
      const p = prestadorById(s.prestadorId);
      return '<article class="card">' +
        '<div class="provider-name">' + esc(p ? p.nome : 'Prestador') + '</div>' +
        '<div class="provider-spec">' + esc(s.descricao) + '</div>' +
        '<div class="provider-addr">📍 Bairro: ' + esc(s.bairro) + ' · Urgência: ' + esc(s.urgencia) +
        (s.data ? ' · Data desejada: ' + esc(s.data.split('-').reverse().join('/')) : '') + '</div>' +
        '<div class="provider-addr">Registrado em ' + esc(s.criadoEm) + ' · ' +
        (s.enviadaWhats ? '✅ enviada pelo WhatsApp' : '⏳ aguardando liberação do contato') + '</div>' +
      '</article>';
    }).join('');
};

/* ---------------- Perfil do prestador ---------------- */
VIEWS.detalhe = (params) => {
  const p = prestadorById(params.id);
  if (!p) return '<div class="empty">Prestador não encontrado.</div>';
  const cat = catById(p.categoria);
  const fav = db.favoritos.includes(p.id);
  const avs = avaliacoesDe(p.id).slice().reverse();
  return '<button class="back-btn" id="voltar">‹ Voltar</button>' +
  '<article class="card">' +
    '<div class="provider-card">' +
      '<div class="avatar" aria-hidden="true">' + esc(iniciais(p.nome)) + '</div>' +
      '<div class="provider-main">' +
        '<div class="provider-name" style="font-size:19px">' + esc(p.nome) + '</div>' +
        '<div class="provider-spec">' + esc(p.especialidade || cat.nome) + '</div>' +
        '<span class="badge cat">' + cat.icone + ' ' + esc(cat.nome) + '</span> ' + badgeStatus(p) +
        '<div>' + badgeDisponibilidade(p) + '</div>' +
      '</div>' +
      '<button class="fav-btn' + (fav ? ' on' : '') + '" data-fav="' + p.id + '" aria-label="Favoritar">' +
        (fav ? '♥' : '♡') + '</button>' +
    '</div>' +
    '<p style="line-height:1.6;margin:14px 0 0">' +
      esc(p.descricao || ('Prestador de ' + cat.nome.toLowerCase() + ' em Muriaé-MG, ' +
        'convidado para o piloto do ServiçosConecta. A descrição completa entra ' +
        'quando ele aprovar o perfil na validação.')) + '</p>' +
    '<p class="provider-addr" style="margin-top:12px">📍 ' + esc(p.endereco) + '</p>' +
    '<p class="provider-addr">🕘 Horário de atendimento: ' + esc(textoHorario(p)) +
      (p.horarioConfirmado
        ? ' <span class="muted">(informado pelo prestador)</span>'
        : ' <span class="muted">(horário de referência do piloto, a confirmar com o prestador)</span>') +
    '</p>' +
    '<p style="margin:8px 0 0">' + estrelas(mediaDe(p.id)) +
      (avs.length ? ' <span class="muted">(' + avs.length + ' avaliação(ões) neste aparelho)</span>' : '') + '</p>' +
    (p.whatsapp
      ? '<button class="btn btn-whats" id="btn-orcamento">💬 Pedir orçamento no WhatsApp</button>'
      : '<button class="btn btn-gold" id="btn-orcamento">📋 Solicitar orçamento</button>' +
        '<p class="hint">O telefone não é exibido nesta fase. Sua solicitação fica registrada ' +
        'e o contato direto é liberado após a aprovação do prestador na validação.</p>') +
  '</article>' +

  '<article class="card"><h2 style="margin:0 0 6px;font-size:17px">Avaliações</h2>' +
    (avs.length ? avs.map((a) =>
      '<div class="review"><span class="who">' + esc(a.autor) + '</span> ' +
      '<span class="stars">' + '★'.repeat(a.nota) + '☆'.repeat(5 - a.nota) + '</span>' +
      '<div style="margin-top:4px;line-height:1.5">' + esc(a.comentario) + '</div>' +
      '<div class="muted">' + esc(a.criadoEm) + '</div></div>').join('')
      : '<p class="muted">Nenhuma avaliação ainda. Se já contratou, conte como foi.</p>') +
    '<form id="form-avaliacao" novalidate>' +
      '<div class="field"><label>Sua nota</label>' +
        '<div class="star-input" id="star-input" role="radiogroup" aria-label="Nota de 1 a 5">' +
        [1,2,3,4,5].map((n) => '<button type="button" data-nota="' + n + '" aria-label="' + n + ' estrela(s)">★</button>').join('') +
        '</div><div class="error" id="erro-nota" hidden>Escolha uma nota de 1 a 5.</div></div>' +
      '<div class="field"><label for="av-comentario">Comentário</label>' +
        '<textarea id="av-comentario" placeholder="Como foi o atendimento?" maxlength="400"></textarea></div>' +
      '<button class="btn btn-outline" type="submit">Publicar avaliação</button>' +
      '<p class="hint">Nesta versão piloto, a avaliação fica salva neste aparelho.</p>' +
    '</form></article>';
};
AFTER.detalhe = (params) => {
  ligarCards();
  $('#voltar').addEventListener('click', () => navegar('home'));
  $('#btn-orcamento').addEventListener('click', () =>
    navegar('orcamento', { id: params.id }));
  let nota = 0;
  document.querySelectorAll('#star-input button').forEach((b) =>
    b.addEventListener('click', () => {
      nota = Number(b.dataset.nota);
      document.querySelectorAll('#star-input button').forEach((x) =>
        x.classList.toggle('on', Number(x.dataset.nota) <= nota));
      $('#erro-nota').hidden = true;
    }));
  $('#form-avaliacao').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!nota) { $('#erro-nota').hidden = false; return; }
    const conta = contaAtual();
    db.avaliacoes.push({
      id: uid(), prestadorId: params.id, nota,
      comentario: $('#av-comentario').value.trim() || '(sem comentário)',
      autor: conta ? conta.nome : 'Visitante',
      criadoEm: new Date().toLocaleDateString('pt-BR')
    });
    persist();
    toast('Avaliação publicada. Obrigado! ⭐');
    navegar('detalhe', params);
  });
};

/* ---------------- Solicitação de orçamento ---------------- */
function montarMensagemWhats(p, s) {
  return 'Olá, ' + p.nome + '! Vi seu perfil no ServiçosConecta (Muriaé) e quero um orçamento.\n\n' +
    'Serviço: ' + s.descricao + '\n' +
    'Bairro: ' + s.bairro + '\n' +
    'Urgência: ' + s.urgencia + '\n' +
    (s.data ? 'Data desejada: ' + s.data.split('-').reverse().join('/') + '\n' : '') +
    'Meu nome: ' + s.nome + '\n' +
    'Meu telefone: ' + s.telefone;
}
/* Ponto de integração: com backend, esta função vira POST /solicitacoes
   + notificação ao prestador. Hoje registra local e, se houver WhatsApp
   aprovado, abre a conversa com a mensagem pronta. */
function enviarSolicitacao(p, s) {
  s.id = uid();
  s.prestadorId = p.id;
  s.criadoEm = new Date().toLocaleString('pt-BR');
  s.enviadaWhats = Boolean(p.whatsapp);
  db.solicitacoes.push(s);
  persist();
  if (p.whatsapp) {
    window.open('https://wa.me/' + digits(p.whatsapp) + '?text=' +
      encodeURIComponent(montarMensagemWhats(p, s)), '_blank');
  }
  return s;
}
VIEWS.orcamento = (params) => {
  const p = prestadorById(params.id);
  if (!p) return '<div class="empty">Prestador não encontrado.</div>';
  const conta = contaAtual();
  return '<button class="back-btn" id="voltar">‹ Voltar ao perfil</button>' +
  '<section class="hero"><h1>Pedir orçamento</h1>' +
  '<p>Para <b>' + esc(p.nome) + '</b> · ' + esc(catById(p.categoria).nome) + '</p></section>' +
  '<form id="form-orcamento" class="card" novalidate>' +
    '<div class="field"><label for="or-desc">O que você precisa?</label>' +
      '<textarea id="or-desc" placeholder="Ex.: vazamento embaixo da pia da cozinha" maxlength="500"></textarea>' +
      '<div class="error" id="erro-desc" hidden>Descreva o serviço (mínimo 10 letras).</div></div>' +
    '<div class="field"><label for="or-bairro">Seu bairro em Muriaé</label>' +
      '<input id="or-bairro" type="text" placeholder="Ex.: Centro, Barra, São Cristóvão…" autocomplete="address-level3">' +
      '<div class="error" id="erro-bairro" hidden>Informe o bairro.</div></div>' +
    '<div class="field"><label>Urgência</label><div class="radio-row">' +
      ['Hoje', 'Esta semana', 'Sem pressa'].map((u, i) =>
        '<label><input type="radio" name="urgencia" value="' + u + '"' + (i === 1 ? ' checked' : '') + '>' + u + '</label>').join('') +
    '</div></div>' +
    '<div class="field"><label for="or-data">Data desejada (opcional)</label>' +
      '<input id="or-data" type="date"></div>' +
    '<div class="field"><label for="or-nome">Seu nome</label>' +
      '<input id="or-nome" type="text" autocomplete="name" value="' + esc(conta ? conta.nome : '') + '">' +
      '<div class="error" id="erro-nome" hidden>Informe seu nome.</div></div>' +
    '<div class="field"><label for="or-tel">Seu WhatsApp (com DDD)</label>' +
      '<input id="or-tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="(32) 99999-9999" value="' +
        esc(conta ? conta.telefone : '') + '">' +
      '<div class="error" id="erro-tel" hidden>Informe um telefone válido com DDD.</div></div>' +
    '<button class="btn ' + (p.whatsapp ? 'btn-whats' : 'btn-gold') + '" type="submit">' +
      (p.whatsapp ? '💬 Enviar pelo WhatsApp' : '📋 Registrar solicitação') + '</button>' +
    (p.whatsapp ? '' : '<p class="hint">Este prestador ainda está em validação e o contato ' +
      'direto não foi liberado. A solicitação fica registrada neste aparelho e aparece em “Pedidos”.</p>') +
  '</form><div id="orcamento-ok"></div>';
};
AFTER.orcamento = (params) => {
  const p = prestadorById(params.id);
  $('#voltar').addEventListener('click', () => navegar('detalhe', params));
  $('#form-orcamento').addEventListener('submit', (e) => {
    e.preventDefault();
    const s = {
      descricao: $('#or-desc').value.trim(),
      bairro: $('#or-bairro').value.trim(),
      urgencia: (document.querySelector('input[name=urgencia]:checked') || {}).value || 'Esta semana',
      data: $('#or-data').value,
      nome: $('#or-nome').value.trim(),
      telefone: $('#or-tel').value.trim()
    };
    let ok = true;
    const marca = (id, invalido) => { $(id).hidden = !invalido; if (invalido) ok = false; };
    marca('#erro-desc', s.descricao.length < 10);
    marca('#erro-bairro', s.bairro.length < 2);
    marca('#erro-nome', s.nome.length < 2);
    marca('#erro-tel', digits(s.telefone).length < 10 || digits(s.telefone).length > 11);
    if (!ok) { toast('Confira os campos marcados.'); return; }
    enviarSolicitacao(p, s);
    $('#form-orcamento').hidden = true;
    $('#orcamento-ok').innerHTML =
      '<div class="success-box"><b>✅ Solicitação registrada!</b><br>' +
      (p.whatsapp
        ? 'Abrimos o WhatsApp de ' + esc(p.nome) + ' com a mensagem pronta — é só apertar enviar por lá.'
        : 'Ela ficou salva em “Pedidos” neste aparelho. Assim que ' + esc(p.nome) +
          ' aprovar o perfil na validação, o contato direto será liberado.') +
      '</div>' +
      conviteInstalar('pedido') +
      '<button class="btn btn-gold" data-go="solicitacoes">Ver meus pedidos</button>' +
      '<button class="btn btn-outline" data-go="home">Voltar ao início</button>';
    atualizarBotoesInstalar();
    window.scrollTo(0, 0);
  });
};

/* ---------------- Conta: entrar / cadastrar cliente ---------------- */
function campoSenha(id) {
  return '<div class="field"><label for="' + id + '">Senha</label>' +
    '<input id="' + id + '" type="password" autocomplete="new-password" placeholder="Mínimo 6 caracteres">' +
    '<div class="error" id="erro-' + id + '" hidden>A senha precisa de pelo menos 6 caracteres.</div></div>';
}
function validarBase(nome, email, telefone) {
  let ok = true;
  const marca = (id, invalido) => { const el = $(id); if (el) el.hidden = !invalido; if (invalido) ok = false; };
  marca('#erro-nome', nome.length < 2);
  marca('#erro-email', !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email));
  marca('#erro-telefone', digits(telefone).length < 10 || digits(telefone).length > 11);
  return ok;
}
const camposBase = (conta) =>
  '<div class="field"><label for="f-nome">Nome completo</label>' +
    '<input id="f-nome" type="text" autocomplete="name" value="' + esc(conta ? conta.nome : '') + '">' +
    '<div class="error" id="erro-nome" hidden>Informe seu nome.</div></div>' +
  '<div class="field"><label for="f-email">E-mail</label>' +
    '<input id="f-email" type="email" autocomplete="email" placeholder="voce@email.com" value="' + esc(conta ? conta.email : '') + '">' +
    '<div class="error" id="erro-email" hidden>Informe um e-mail válido.</div></div>' +
  '<div class="field"><label for="f-telefone">WhatsApp (com DDD)</label>' +
    '<input id="f-telefone" type="tel" inputmode="tel" autocomplete="tel" placeholder="(32) 99999-9999" value="' + esc(conta ? conta.telefone : '') + '">' +
    '<div class="error" id="erro-telefone" hidden>Informe um telefone válido com DDD.</div></div>';

VIEWS.conta = () => {
  const conta = contaAtual();
  if (conta) {
    return '<section class="hero"><h1>👤 Minha conta</h1></section>' +
    '<article class="card">' +
      '<div class="provider-name">' + esc(conta.nome) + '</div>' +
      '<div class="provider-spec">' + esc(conta.email) + ' · ' + esc(conta.telefone) + '</div>' +
      '<span class="badge cat">' + (conta.tipo === 'prestador' ? '💼 Prestador' : '🙋 Cliente') + '</span>' +
      '<p class="hint">Cadastro salvo neste aparelho (versão piloto, sem servidor).</p>' +
      (conta.tipo === 'prestador'
        ? '<button class="btn btn-gold" data-go="negocio">Ir para Meu negócio</button>' : '') +
      '<button class="btn btn-outline" id="btn-sair">Sair da conta</button>' +
      '<p class="hint legal-links"><a href="termos.html">Termos de Uso</a> · ' +
      '<a href="privacidade.html">Política de Privacidade</a></p>' +
    '</article>';
  }
  return '<img class="logo-full" src="img/logo-principal.png" alt="ServiçosConecta">' +
  '<div class="tabs" role="tablist">' +
    '<button id="tab-entrar" class="active">Entrar</button>' +
    '<button id="tab-cadastrar">Criar conta</button></div>' +
  '<form id="form-entrar" class="card" novalidate>' +
    '<div class="field"><label for="e-email">E-mail</label>' +
      '<input id="e-email" type="email" autocomplete="email" placeholder="voce@email.com"></div>' +
    '<div class="field"><label for="e-senha">Senha</label>' +
      '<input id="e-senha" type="password" autocomplete="current-password"></div>' +
    '<div class="error" id="erro-entrar" hidden>E-mail ou senha não conferem neste aparelho. ' +
      'Se ainda não tem conta, toque em “Criar conta”.</div>' +
    '<button class="btn btn-gold" type="submit">Entrar</button></form>' +
  '<form id="form-cliente" class="card" novalidate hidden>' +
    camposBase(null) + campoSenha('f-senha') +
    '<div class="field"><label class="check"><input type="checkbox" id="f-lgpd">' +
      '<span>Autorizo o uso dos meus dados para contato sobre serviços no ServiçosConecta, ' +
      'conforme a LGPD.</span></label>' +
      '<div class="error" id="erro-lgpd" hidden>É preciso autorizar para criar a conta.</div></div>' +
    '<p class="hint legal-links">Ao criar a conta, você concorda com os ' +
      '<a href="termos.html">Termos de Uso</a> e a ' +
      '<a href="privacidade.html">Política de Privacidade</a>.</p>' +
    '<button class="btn btn-gold" type="submit">Criar conta de cliente</button>' +
    '<p class="hint">Nesta versão piloto, o cadastro fica salvo só neste aparelho.</p></form>' +
  '<button class="btn btn-blue" data-go="cadastro-prestador">Sou profissional ou empresa</button>';
};
AFTER.conta = () => {
  const sair = $('#btn-sair');
  if (sair) {
    sair.addEventListener('click', () => {
      db.sessao = null; persist(); toast('Você saiu da conta.'); navegar('home');
    });
    return;
  }
  const tabEntrar = $('#tab-entrar'), tabCadastrar = $('#tab-cadastrar');
  const alternar = (entrar) => {
    tabEntrar.classList.toggle('active', entrar);
    tabCadastrar.classList.toggle('active', !entrar);
    $('#form-entrar').hidden = !entrar;
    $('#form-cliente').hidden = entrar;
  };
  tabEntrar.addEventListener('click', () => alternar(true));
  tabCadastrar.addEventListener('click', () => alternar(false));
  $('#form-entrar').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#e-email').value.trim().toLowerCase();
    const hash = await hashSenha($('#e-senha').value);
    const conta = db.contas.find((c) => c.email === email && c.senhaHash === hash);
    if (!conta) { $('#erro-entrar').hidden = false; return; }
    db.sessao = conta.id; persist();
    toast('Bem-vindo(a) de volta, ' + conta.nome.split(' ')[0] + '! 👋');
    navegar(conta.tipo === 'prestador' ? 'negocio' : 'home');
  });
  $('#form-cliente').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nome = $('#f-nome').value.trim();
    const email = $('#f-email').value.trim().toLowerCase();
    const telefone = $('#f-telefone').value.trim();
    const senha = $('#f-senha').value;
    let ok = validarBase(nome, email, telefone);
    $('#erro-f-senha').hidden = senha.length >= 6; if (senha.length < 6) ok = false;
    $('#erro-lgpd').hidden = $('#f-lgpd').checked; if (!$('#f-lgpd').checked) ok = false;
    if (db.contas.some((c) => c.email === email)) {
      toast('Já existe conta com este e-mail neste aparelho. Toque em “Entrar”.'); return;
    }
    if (!ok) { toast('Confira os campos marcados.'); return; }
    const conta = { id: uid(), tipo: 'cliente', nome, email, telefone,
      senhaHash: await hashSenha(senha), criadoEm: new Date().toLocaleDateString('pt-BR') };
    db.contas.push(conta); db.sessao = conta.id; persist();
    toast('Conta criada! Bem-vindo(a), ' + nome.split(' ')[0] + ' 🎉');
    navegar('home');
  });
};

/* ---------------- Perfil assistido (regras, sem custo de API) ----------------
   Item nº 1 da lista de IA do MVP: o prestador responde perguntas
   rápidas e o aplicativo monta a descrição. Nesta v1 é montagem
   por modelo de texto; depois pode trocar por IA de verdade sem
   mudar a tela. */
function montarDescricaoAssistida(r) {
  const cat = catById(r.categoria).nome.toLowerCase();
  const partes = [];
  partes.push('Trabalho com ' + (r.oQueFaz || cat) + ' em Muriaé-MG' +
    (r.anos ? ', com ' + r.anos + ' de experiência' : '') + '.');
  if (r.bairros) partes.push('Atendo ' + r.bairros + '.');
  if (r.diferencial) partes.push(r.diferencial.replace(/\.*$/, '') + '.');
  if (r.horario) partes.push('Horário de atendimento: ' + r.horario + '.');
  partes.push('Peça um orçamento pelo ServiçosConecta e receba resposta rápida, sem compromisso.');
  return partes.join(' ');
}

/* ---------------- Cadastro de prestador ---------------- */
VIEWS['cadastro-prestador'] = () => {
  const conta = contaAtual();
  return '<button class="back-btn" data-go="home">‹ Voltar</button>' +
  '<section class="hero"><h1>💼 Sou profissional ou empresa</h1>' +
  '<p>Cadastre seu serviço para aparecer para clientes de Muriaé. ' +
  'Sem custo no piloto.</p></section>' +
  '<form id="form-prestador" class="card" novalidate>' +
    '<div class="field"><label for="p-nome-negocio">Nome do negócio ou seu nome profissional</label>' +
      '<input id="p-nome-negocio" type="text" placeholder="Ex.: Elétrica André">' +
      '<div class="error" id="erro-negocio" hidden>Informe o nome do negócio.</div></div>' +
    '<div class="field"><label for="p-categoria">Categoria</label>' +
      '<select id="p-categoria"><option value="">Escolha a categoria…</option>' +
      CATEGORIAS.map((c) => '<option value="' + c.id + '">' + c.icone + ' ' + esc(c.nome) + '</option>').join('') +
      '</select><div class="error" id="erro-categoria" hidden>Escolha a categoria.</div></div>' +
    '<div class="field"><label for="p-endereco">Bairro / endereço de atendimento</label>' +
      '<input id="p-endereco" type="text" placeholder="Ex.: Centro, Muriaé-MG">' +
      '<div class="error" id="erro-endereco" hidden>Informe bairro ou endereço.</div></div>' +
    camposBase(conta) +
    (conta ? '' : campoSenha('p-senha')) +

    '<h2 style="font-size:17px;margin:20px 0 4px">✨ Perfil assistido</h2>' +
    '<p class="hint" style="margin:0 0 12px">Responda rapidinho e a gente monta a descrição do seu perfil. ' +
    'Você pode editar o texto antes de salvar.</p>' +
    '<div class="field"><label for="a-oque">O que você faz? (em poucas palavras)</label>' +
      '<input id="a-oque" type="text" placeholder="Ex.: instalações elétricas residenciais e energia solar"></div>' +
    '<div class="field"><label for="a-anos">Há quanto tempo trabalha na área?</label>' +
      '<input id="a-anos" type="text" placeholder="Ex.: 8 anos"></div>' +
    '<div class="field"><label for="a-bairros">Quais bairros/regiões atende?</label>' +
      '<input id="a-bairros" type="text" placeholder="Ex.: toda Muriaé e distritos próximos"></div>' +
    '<div class="field"><label for="a-diferencial">Seu diferencial</label>' +
      '<input id="a-diferencial" type="text" placeholder="Ex.: orçamento sem compromisso e garantia do serviço"></div>' +
    '<h3 style="font-size:15px;margin:18px 0 4px">🕘 Horário de atendimento</h3>' +
    '<p class="hint" style="margin:0 0 12px">É este horário que alimenta o ícone de ' +
    'disponibilidade do seu perfil: verde “Disponível para atendimento” ' +
    'dentro do horário, cinza “Em atendimento” perto da abertura e vermelho ' +
    '“Indisponível” fora dele. Você pode ajustar depois em ' +
    '“Meu negócio”.</p>' +
    camposHorario('a', HORARIO_PADRAO) +
    '<button class="btn btn-outline" type="button" id="btn-montar-descricao">✨ Montar minha descrição</button>' +
    '<div class="field" style="margin-top:14px"><label for="p-descricao">Descrição do perfil</label>' +
      '<textarea id="p-descricao" maxlength="800" placeholder="Use o perfil assistido acima ou escreva aqui…"></textarea>' +
      '<div class="error" id="erro-descricao" hidden>Monte ou escreva a descrição (mínimo 20 letras).</div></div>' +

    '<div class="field"><label class="check"><input type="checkbox" id="p-publicar-whats">' +
      '<span>Autorizo liberar meu WhatsApp no perfil para clientes pedirem orçamento ' +
      'direto comigo. (Sem marcar, o contato fica “mediante solicitação”.)</span></label></div>' +
    '<div class="field"><label class="check"><input type="checkbox" id="p-lgpd">' +
      '<span>Autorizo o uso dos meus dados para divulgação do meu serviço no ' +
      'ServiçosConecta, conforme a LGPD.</span></label>' +
      '<div class="error" id="erro-lgpd" hidden>É preciso autorizar para cadastrar.</div></div>' +
    '<p class="hint legal-links">Ao criar a conta, você concorda com os ' +
      '<a href="termos.html">Termos de Uso</a> e a ' +
      '<a href="privacidade.html">Política de Privacidade</a>.</p>' +
    '<button class="btn btn-gold" type="submit">Cadastrar meu serviço</button>' +
    '<p class="hint">Nesta versão piloto, o cadastro fica salvo só neste aparelho e seu perfil ' +
    'aparece na lista de prestadores deste aplicativo.</p>' +
  '</form>';
};
AFTER['cadastro-prestador'] = () => {
  $('#btn-montar-descricao').addEventListener('click', () => {
    const categoria = $('#p-categoria').value;
    if (!categoria) { $('#erro-categoria').hidden = false; toast('Escolha a categoria primeiro.'); return; }
    $('#p-descricao').value = montarDescricaoAssistida({
      categoria,
      oQueFaz: $('#a-oque').value.trim(),
      anos: $('#a-anos').value.trim(),
      bairros: $('#a-bairros').value.trim(),
      diferencial: $('#a-diferencial').value.trim(),
      horario: (() => { const h = lerHorario('a');
        return h ? textoHorario({ horario: h }) : ''; })()
    });
    $('#erro-descricao').hidden = true;
    toast('Descrição montada! Confira e ajuste se quiser ✨');
  });
  $('#form-prestador').addEventListener('submit', async (e) => {
    e.preventDefault();
    const negocio = $('#p-nome-negocio').value.trim();
    const categoria = $('#p-categoria').value;
    const endereco = $('#p-endereco').value.trim();
    const nome = $('#f-nome').value.trim();
    const email = $('#f-email').value.trim().toLowerCase();
    const telefone = $('#f-telefone').value.trim();
    const descricao = $('#p-descricao').value.trim();
    let ok = validarBase(nome, email, telefone);
    const marca = (id, invalido) => { $(id).hidden = !invalido; if (invalido) ok = false; };
    marca('#erro-negocio', negocio.length < 2);
    marca('#erro-categoria', !categoria);
    marca('#erro-endereco', endereco.length < 3);
    marca('#erro-descricao', descricao.length < 20);
    marca('#erro-lgpd', !$('#p-lgpd').checked);
    const horario = lerHorario('a');
    if (!horario) ok = false;
    let conta = contaAtual();
    if (!conta) {
      const senha = $('#p-senha').value;
      marca('#erro-p-senha', senha.length < 6);
      if (db.contas.some((c) => c.email === email)) {
        toast('Já existe conta com este e-mail neste aparelho. Entre primeiro.'); return;
      }
      if (!ok) { toast('Confira os campos marcados.'); return; }
      conta = { id: uid(), tipo: 'prestador', nome, email, telefone,
        senhaHash: await hashSenha(senha), criadoEm: new Date().toLocaleDateString('pt-BR') };
      db.contas.push(conta);
    } else {
      if (!ok) { toast('Confira os campos marcados.'); return; }
      conta.tipo = 'prestador';
    }
    const publicar = $('#p-publicar-whats').checked;
    const perfil = {
      id: uid(), contaId: conta.id, nome: negocio, categoria,
      especialidade: $('#a-oque').value.trim() || catById(categoria).nome,
      endereco, descricao, horario, horarioConfirmado: true,
      whatsapp: publicar ? '55' + digits(telefone) : null,
      status: publicar ? 'ativo' : 'em-validacao'
    };
    db.prestadores.push(perfil);
    db.sessao = conta.id;
    persist();
    toast('Serviço cadastrado! Seu perfil já aparece no aplicativo 🎉');
    navegar('negocio');
  });
};

/* ---------------- Meu negócio ---------------- */
VIEWS.negocio = () => {
  const conta = contaAtual();
  if (!conta || conta.tipo !== 'prestador') {
    return '<section class="hero"><h1>💼 Meu negócio</h1>' +
      '<p>Área do prestador: seu perfil, suas avaliações e as solicitações de orçamento.</p></section>' +
      '<div class="empty"><span class="big">💼</span>Você ainda não tem um serviço cadastrado ' +
      'neste aparelho.</div>' +
      '<button class="btn btn-gold" data-go="cadastro-prestador">Cadastrar meu serviço</button>' +
      (conta ? '' : '<button class="btn btn-outline" data-go="conta">Já tenho conta — entrar</button>');
  }
  const perfis = db.prestadores.filter((p) => p.contaId === conta.id);
  const ids = perfis.map((p) => p.id);
  const pedidos = db.solicitacoes.filter((s) => ids.includes(s.prestadorId)).slice().reverse();
  const totalAv = perfis.reduce((s, p) => s + avaliacoesDe(p.id).length, 0);
  return '<section class="hero"><h1>💼 Meu negócio</h1>' +
    '<p>Olá, ' + esc(conta.nome.split(' ')[0]) + '! Acompanhe seu serviço no ServiçosConecta.</p></section>' +
    '<div class="kpi-row">' +
      '<div class="kpi"><b>' + pedidos.length + '</b><span>solicitações recebidas</span></div>' +
      '<div class="kpi"><b>' + totalAv + '</b><span>avaliações</span></div></div>' +
    '<div class="section-title"><h2>Meu perfil público</h2></div>' +
    (perfis.length ? perfis.map((p) => cardPrestador(p) +
      '<article class="card"><h3 style="margin:0 0 4px;font-size:15px">' +
        '🕘 Horário de atendimento — ' + esc(p.nome) + '</h3>' +
        '<p class="hint" style="margin:0 0 12px">Alimenta o ícone de disponibilidade ' +
        'do seu perfil. Hoje: ' + esc(textoHorario(p)) + '.</p>' +
        camposHorario('h-' + p.id, p.horario) +
        '<button class="btn btn-outline" data-salvar-horario="' + p.id + '">' +
          'Salvar horário</button></article>').join('')
      : '<p class="muted">Nenhum perfil ainda.</p>') +
    '<button class="btn btn-outline" data-go="cadastro-prestador">+ Cadastrar outro serviço</button>' +
    '<div class="section-title"><h2>Solicitações de orçamento</h2></div>' +
    (pedidos.length ? pedidos.map((s) =>
      '<article class="card"><div class="provider-name">' + esc(s.nome) + '</div>' +
      '<div class="provider-spec">' + esc(s.descricao) + '</div>' +
      '<div class="provider-addr">📍 ' + esc(s.bairro) + ' · Urgência: ' + esc(s.urgencia) +
      ' · ' + esc(s.criadoEm) + '</div>' +
      '<a class="btn btn-whats" target="_blank" rel="noopener" href="https://wa.me/55' + digits(s.telefone) +
      '?text=' + encodeURIComponent('Olá, ' + s.nome.split(' ')[0] +
        '! Recebi sua solicitação pelo ServiçosConecta. Podemos conversar sobre o orçamento?') +
      '">💬 Responder no WhatsApp</a></article>').join('')
      : '<div class="empty"><span class="big">📭</span>Nenhuma solicitação ainda.<br>' +
        'Quando um cliente pedir orçamento pelo seu perfil, aparece aqui.</div>') +
    '<button class="btn btn-outline" id="btn-sair-negocio">Sair da conta</button>';
};
AFTER.negocio = () => {
  ligarCards();
  document.querySelectorAll('[data-salvar-horario]').forEach((b) =>
    b.addEventListener('click', () => {
      const perfil = db.prestadores.find((p) => p.id === b.dataset.salvarHorario);
      if (!perfil) return;
      const horario = lerHorario('h-' + perfil.id);
      if (!horario) { toast('Confira os dias e o horário de atendimento.'); return; }
      perfil.horario = horario;
      perfil.horarioConfirmado = true;
      persist();
      toast('Horário de atendimento atualizado 🕘');
      navegar('negocio');
    }));
  const sair = $('#btn-sair-negocio');
  if (sair) sair.addEventListener('click', () => {
    db.sessao = null; persist(); toast('Você saiu da conta.'); navegar('home');
  });
};

/* ---------------- Instalação (PWA) + inicialização ----------------
   Botão "Instalar o aplicativo" na tela de abertura e convite forte
   (sem trava) na home, na entrada da categoria e após o pedido.
   - Android/Chrome/Edge: usa o prompt nativo (beforeinstallprompt).
   - iPhone/iPad (Safari): abre instrução curta de "Adicionar à
     Tela de Início", pois o iOS não oferece prompt nativo.
   - Já instalado (display-mode standalone): botão não aparece.
   Instalar e usar não exige cadastro. */
let promptInstalar = null;
let instalacaoDisponivel = false; // prompt nativo já foi oferecido
const APP_INSTALADO_KEY = 'servicosconecta_app_instalado';
let appInstalado = false;
try { appInstalado = localStorage.getItem(APP_INSTALADO_KEY) === '1'; } catch (e) { /* sem armazenamento */ }
function marcarAppInstalado() {
  appInstalado = true;
  try { localStorage.setItem(APP_INSTALADO_KEY, '1'); } catch (e) { /* segue só nesta visita */ }
}
const ua = navigator.userAgent || '';
const ehIOS = /iphone|ipad|ipod/i.test(ua) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const ehAndroid = /android/i.test(ua);
const jaEhApp = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  navigator.standalone === true;

function atualizarBotoesInstalar() {
  const mostrar = !appInstalado && !jaEhApp() &&
    (instalacaoDisponivel || ehIOS || ehAndroid);
  document.querySelectorAll('[data-install]').forEach((b) => { b.hidden = !mostrar; });
  // Convite forte (entrada da categoria/home e pós-pedido): aparece sem
  // bloquear a navegação e some se já instalado ou se foi dispensado.
  const mostrarConvite = mostrar && !conviteInstalarDispensado();
  document.querySelectorAll('[data-install-invite]').forEach((el) => {
    el.hidden = !mostrarConvite;
  });
}

function abrirAjudaInstalar() {
  const passos = ehIOS
    ? ['Toque no botão <b>Compartilhar</b> do Safari (o quadrado com a seta para cima, na barra do navegador).',
       'Role a lista e toque em <b>Adicionar à Tela de Início</b>.',
       'Toque em <b>Adicionar</b>. Pronto: o ícone do ServiçosConecta aparece na tela do seu aparelho.']
    : ehAndroid
    ? ['Toque no menu <b>⋮</b> do navegador, no canto da tela.',
       'Toque em <b>Instalar aplicativo</b> ou <b>Adicionar à tela inicial</b>.',
       'Confirme em <b>Instalar</b>. Pronto: o ícone do ServiçosConecta aparece na tela do seu celular.']
    : ['Clique no ícone de <b>instalar</b> na barra de endereço do navegador, ou abra o menu <b>⋮</b>.',
       'Clique em <b>Instalar ServiçosConecta</b>.',
       'Confirme em <b>Instalar</b>. Pronto: o aplicativo fica no seu computador, com ícone próprio.'];
  $('#install-help-steps').innerHTML =
    passos.map((p) => '<li>' + p + '</li>').join('');
  $('#install-help').hidden = false;
  $('#install-help-close').focus();
}
function fecharAjudaInstalar() { $('#install-help').hidden = true; }

async function instalarApp() {
  if (promptInstalar) {
    const prompt = promptInstalar;
    promptInstalar = null;
    prompt.prompt();
    const escolha = await prompt.userChoice.catch(() => null);
    if (escolha && escolha.outcome === 'accepted') {
      marcarAppInstalado();
      atualizarBotoesInstalar();
      toast('Aplicativo instalado! Procure o ícone do ServiçosConecta no seu aparelho.');
    }
    // Se recusou, o botão continua: um novo toque mostra o caminho pelo menu.
    return;
  }
  abrirAjudaInstalar();
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  // Se o navegador voltou a oferecer instalação, o app não está instalado
  // (ex.: foi removido): limpa a marca guardada e o convite pode voltar.
  appInstalado = false;
  try { localStorage.removeItem(APP_INSTALADO_KEY); } catch (err) { /* sem armazenamento */ }
  promptInstalar = e;
  instalacaoDisponivel = true;
  atualizarBotoesInstalar();
});
window.addEventListener('appinstalled', () => {
  marcarAppInstalado();
  promptInstalar = null;
  fecharAjudaInstalar();
  atualizarBotoesInstalar();
});
$('#install-help-close').addEventListener('click', fecharAjudaInstalar);
$('#install-help').addEventListener('click', (ev) => {
  if (ev.target === ev.currentTarget) fecharAjudaInstalar();
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && !$('#install-help').hidden) fecharAjudaInstalar();
});
atualizarBotoesInstalar();

/* Link por serviço: /eletricista redireciona para /?categoria=eletricista
   e o aplicativo abre direto na categoria, sem exigir cadastro.
   A marca de origem (?origem=radio etc.) fica guardada na sessão. */
(function abrirCategoriaDoLink() {
  const params = new URLSearchParams(location.search);
  const origem = params.get('origem');
  if (origem) {
    try { sessionStorage.setItem('servicosconecta_origem', origem); } catch (e) { /* sem sessão */ }
  }
  const categoria = normalizarCategoria(params.get('categoria'));
  if (categoria && CATEGORIAS.some((c) => c.id === categoria)) {
    navegar('lista', { categoria });
    if (history.replaceState) {
      history.replaceState(null, '', location.pathname + location.hash);
    }
  }
})();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    /* updateViaCache 'none' + update(): a versão nova é buscada a cada
       abertura, sem depender do cache HTTP do sw.js. */
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
      .then((reg) => reg.update())
      .catch(() => { /* segue sem cache offline */ });
  });
}
