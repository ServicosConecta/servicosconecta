# ServiçosConecta — aplicativo piloto Muriaé-MG (v1)

Primeira versão funcional (PWA) do ServiçosConecta, construída a partir do
protótipo oficial, do logotipo aprovado e da tela de abertura oficial.
Sem dependências pagas, sem chaves de API, sem servidor nesta versão.

## Como abrir/testar

PWA precisa ser servido por HTTP(S) (o service worker não roda em `file://`):

```bash
cd ~/workspace/servicosconecta/app
python3 -m http.server 8000
# abrir http://localhost:8000 no navegador
# no celular (mesma rede): http://IP-DO-COMPUTADOR:8000
```

No celular, pelo navegador: menu → **Adicionar à tela inicial / Instalar
aplicativo**. Ele passa a abrir como aplicativo (tela cheia, ícone próprio).

## Arquivos

| Arquivo | O que é |
|---|---|
| `index.html` | Estrutura, tela de abertura oficial e navegação |
| `app.css` | Visual mobile-first nas cores da identidade aprovada |
| `data.js` | 22 categorias do piloto, sinônimos de busca e os 10 prestadores da lista de validação |
| `<categoria>/index.html` | Páginas-atalho dos links por serviço (ex.: `eletricista/`) |
| `app.js` | Telas e fluxos (busca, perfil, orçamento, cadastro, favoritos, avaliações, Meu negócio, perfil assistido) |
| `manifest.webmanifest` | Manifesto PWA (nome, ícones, tela cheia) |
| `sw.js` | Service worker: cache do app para abrir offline |
| `icons/` | Ícones 192/512, maskable e Apple touch (do ícone aprovado) |
| `img/` | Tela de abertura oficial, logotipo principal e símbolo (aprovados, sem alteração) |

## O que funciona de verdade nesta v1

- Tela de abertura oficial com botões funcionais (Começar / Entrar / Sou profissional).
- Busca por nome, categoria e palavras do dia a dia ("vazamento" → encanador,
  "faxina" → diarista), por regras, sem custo.
- 22 categorias do piloto, ordenadas pela demanda da pesquisa de mercado
  (pedreiro e reformas, eletricista, encanador, bombeiro hidráulico,
  dedetização, diarista, ar-condicionado, pintor, montador de móveis,
  marido de aluguel/pequenos reparos, chaveiro, frete e mudança,
  motorista particular, motoboy, jardinagem, beleza, mecânico, celular
  e informática, confeitaria, professor particular, limpeza de
  estofados, hidráulica e poços). Bombeiro hidráulico, dedetização,
  motorista particular, motoboy e chaveiro entraram em 31/12/2026
  (decisões de Patrick, após pesquisa local de
  desentupimento/vidros/estofados) e nascem vazias, aguardando
  cadastro/validação — nenhum prestador inventado. Motorista particular
  é viagem e busca de encomendas combinadas pelo WhatsApp, com preço
  fechado antes; não é táxi nem corrida por aplicativo. Motoboy é
  entrega e coleta rápida na cidade, combinada pelo WhatsApp com preço
  fechado antes; não é transporte de passageiro (sem sinônimo de
  mototáxi na busca). Chaveiro é abertura de portas, troca e cópia de
  chaves e fechaduras, com urgência combinada pelo WhatsApp.
  Dedetização inclui controle de pragas e limpeza de caixa d'água
  quando o prestador oferecer.
  Categorias ainda sem prestador mostram tela de captação por indicação.
- Links por serviço: uma página-atalho por categoria (ex.: `eletricista/`,
  `pedreiro/`, `ar-condicionado/`) que abre o aplicativo já filtrado via
  `?categoria=<id>`, sem exigir cadastro; `?origem=` é guardado na sessão.
- Perfis dos 10 prestadores reais da lista de validação (só nome, categoria
  e endereço público — **nenhum telefone é exibido nem guardado no código**).
- **Ícone de disponibilidade** no cartão e no perfil, nas cores e
  palavras de Patrick (31/12/2026), sempre com bolinha e texto:
  verde **"Disponível para atendimento"** dentro do horário de
  atendimento, cinza **"Em atendimento"** quando ainda não está livre
  mas abre em até 60 minutos (detalhe "abre às HHh" — estado de
  transição/pausa curta inferido do horário na v1) e vermelho
  **"Indisponível"** fora do horário, calculado pelo relógio do
  aparelho. O horário (dias + faixa) é informado pelo prestador no
  cadastro e editável em "Meu negócio"; nos 10 perfis em validação é
  horário de referência do piloto, exibido como "a confirmar com o
  prestador". Quem está disponível aparece primeiro nas listas. Na
  fase 2, com o "disponível agora ao vivo", o prestador poderá marcar
  "Em atendimento" manualmente em tempo real.
- Solicitação de orçamento com validação: registra o pedido e, quando o
  prestador tiver WhatsApp aprovado, abre o WhatsApp dele com a mensagem pronta.
- Cadastro de cliente e de prestador com validação e consentimento LGPD;
  prestador cadastrado passa a aparecer na lista. Se ele autorizar, o
  WhatsApp dele é liberado no perfil; senão, fica "mediante solicitação".
- **Perfil assistido**: perguntas rápidas montam a descrição do prestador
  (versão por regras, sem custo de API) — item nº 1 da lista de IA do MVP.
- Favoritos, avaliações com nota e comentário, área "Meu negócio" com
  perfil público, contadores e solicitações recebidas (com botão de
  responder no WhatsApp do cliente).
- Instalável no celular e abre offline depois da primeira visita.
- **Área segura do celular**: cabeçalho, tela de abertura e barra inferior
  respeitam `env(safe-area-inset-*)`, para o nome do aplicativo não ficar
  cortado atrás da barra de status/Dynamic Island no app instalado
  (correção de 31/12/2026). O cabeçalho com o nome é persistente — aparece
  na tela inicial e nas telas internas, com o município ao lado do nome
  (vínculo dos prestadores, estratégico para a expansão regional). No app
  instalado, um script inline no `index.html` liga a reserva de altura
  (`.safe-top-fallback`) já no primeiro desenho, com respiro superior
  mínimo de 78px — a reserva anterior de 58px deixava o topo parcialmente
  sob a Dynamic Island ao abrir (relato de 31/12/2026). Página, CSS e JS
  são servidos "rede primeiro" pelo service worker
  (cache `servicosconecta-v16`, arquivos com `?v=16`),
  para a versão nova entrar na primeira abertura depois de publicar, sem
  ficar presa no cache antigo.
- **Botão "Sair" no topo**, ao lado do município (pedido de
  31/12/2026; palavra em vez de ✕, mais intuitiva, sem espremer o nome
  do município), visível na tela inicial e nas telas internas. Limite
  honesto: aplicativo web instalado no iPhone não se fecha pelo código
  — quem fecha é o sistema. Ao tocar, o app tenta `window.close()` e,
  se a janela continuar aberta, mostra tela de saída limpa orientando
  deslizar de baixo para cima, com botão "Voltar ao aplicativo".
- Convite forte para instalar, **sem trava**: quem chega pelo QR/link vê os
  prestadores na hora; o convite aparece na home, na entrada da categoria e
  após o pedido de orçamento (botão com prompt nativo no Android e instrução
  Compartilhar → Adicionar à Tela de Início no iPhone). Fechar o convite o
  esconde na visita e por 7 dias; já instalado, ele não aparece.

## O que é local/simulado (importante)

- **Não há servidor nem banco de dados.** Cadastro, login, favoritos,
  avaliações e solicitações ficam no `localStorage` **deste aparelho**.
  Outro celular não vê esses dados.
- Login é só fluxo de piloto (hash local da senha) — não é autenticação real.
- Os 10 prestadores estão como "em validação": a solicitação de orçamento
  para eles fica registrada no aparelho do cliente e **não chega ao
  prestador** até ele aprovar o perfil e o contato ser liberado
  (em `data.js`: preencher `whatsapp` e mudar `status` para `"ativo"`).
- Sem notificações, sem pagamento no app e sem chat próprio (decisão do piloto).

## O que falta para publicar

1. **Domínio**: concluir o registro de `servicosconecta.app.br`
   (pausado na validação da conta do Registro.br).
2. **Hospedagem HTTPS** dos arquivos estáticos desta pasta (qualquer
   hospedagem estática serve; apontar o DNS do domínio para ela).
   HTTPS é obrigatório para instalar o PWA e para o service worker.
3. **Backend** (fase seguinte, quando a validação aprovar): contas reais,
   banco de prestadores por cidade, aprovação de perfil/contato,
   solicitações chegando ao prestador (WhatsApp/e-mail), avaliações
   públicas e moderação. Os pontos de troca estão marcados em `app.js`
   (`Store` e `enviarSolicitacao`).
4. **LGPD/termos**: texto de privacidade e termos de uso antes de abrir
   cadastro público de verdade.
5. Depois: lojas de aplicativo (se fizer sentido), pagamento/destaque pago,
   chat próprio e IA de verdade no perfil assistido/busca.

## Publicação (preparado em 27/12/2026 — nada publicado ainda)

O app está pronto para hospedagem estática: todos os caminhos são
**relativos**, então funciona na raiz do domínio
(`servicosconecta.app.br/`) e também em subpasta
(ex.: `usuario.github.io/servicosconecta/`). Já inclui Termos de Uso
(`termos.html`), Política de Privacidade LGPD (`privacidade.html`),
página `404.html`, favicon, meta tags Open Graph/Twitter com o logotipo
aprovado (`img/og-image.png`) e service worker v2 com as páginas legais
em cache.

> ⚠️ Antes de abrir ao público: definir o e-mail de contato do
> responsável e substituir `patricktg193@gmail.com` em `termos.html` e
> `privacidade.html`.

### Opções gratuitas de hospedagem estática com HTTPS

**Opção A — GitHub Pages (recomendada: Patrick já tem conta no GitHub)**
1. Criar um repositório (ex.: `servicosconecta`) e enviar **o conteúdo
   desta pasta** (`app/`) para a raiz do repositório — ou manter a pasta
   e configurar o Pages para publicar a partir dela.
2. No repositório: **Settings → Pages → Build and deployment**:
   fonte *Deploy from a branch*, branch `main`, pasta `/ (root)`.
3. Em poucos minutos o site sobe em
   `https://SEU-USUARIO.github.io/servicosconecta/` já com HTTPS.
4. Domínio próprio: em **Settings → Pages → Custom domain**, digitar
   `servicosconecta.app.br` e salvar; depois marcar **Enforce HTTPS**
   quando o certificado for emitido. Criar também um arquivo `CNAME`
   na raiz com o conteúdo `servicosconecta.app.br` (o GitHub cria ao
   salvar pelo painel).
5. Limites do plano gratuito: site público, ~1 GB de repositório,
   100 GB/mês de banda — sobra para o piloto.

**Opção B — Netlify**
1. Criar conta gratuita em netlify.com (dá para entrar com o GitHub).
2. **Add new site → Deploy manually** e arrastar esta pasta, ou conectar
   o repositório do GitHub para publicar a cada atualização.
3. O site ganha endereço `algum-nome.netlify.app` com HTTPS automático.
4. Domínio próprio: **Domain management → Add a domain** →
   `servicosconecta.app.br`; o Netlify mostra os registros DNS a criar
   (ou delega os nameservers para ele).

**Opção C — Cloudflare Pages**
1. Criar conta gratuita em cloudflare.com → **Workers & Pages → Create
   → Pages → Upload assets** (ou conectar o GitHub).
2. Enviar esta pasta; o site sobe em `projeto.pages.dev` com HTTPS.
3. Domínio próprio: **Custom domains → Set up a domain** →
   `servicosconecta.app.br`. Se o DNS do domínio for gerenciado na
   Cloudflare, a configuração é quase automática.

### Apontar o DNS do servicosconecta.app.br (depois do registro pago)

Pré-requisito: concluir o pagamento do registro no Registro.br
(pedido criado em 27/12/2026, prazo até 10/01/2027) e o domínio ficar
**publicado**. Depois, no painel do Registro.br, na área de DNS do
domínio, criar os registros conforme a hospedagem escolhida:

- **GitHub Pages:** quatro registros `A` na raiz (`@`) para
  `185.199.108.153`, `185.199.109.153`, `185.199.110.153`,
  `185.199.111.153` e um `CNAME` de `www` para
  `SEU-USUARIO.github.io`. (Confira os IPs atuais na documentação do
  GitHub Pages antes de salvar.)
- **Netlify:** `A`/`ALIAS` na raiz conforme o painel indicar
  (geralmente `75.2.60.5`) e `CNAME` de `www` para o endereço
  `*.netlify.app` do site.
- **Cloudflare Pages:** seguir o assistente de domínio personalizado;
  se delegar os nameservers para a Cloudflare, trocar os servidores DNS
  no Registro.br pelos indicados por ela.

A propagação do DNS leva de minutos a algumas horas. O HTTPS é emitido
automaticamente pelas três opções depois que o DNS aponta certo.
Enquanto o domínio não estiver pago/publicado, dá para testar tudo no
endereço gratuito da hospedagem (github.io / netlify.app / pages.dev).

### O que muda quando entrar o backend

Hoje tudo é local (localStorage). Com backend (ex.: Supabase, Firebase
ou servidor próprio — a decidir pelo custo):

1. `Store`/`persist()` em `app.js` passam a chamar uma API com contas
   reais (autenticação de verdade, senha no servidor com hash forte).
2. `enviarSolicitacao()` passa a gravar o pedido no banco e notificar o
   prestador (WhatsApp/e-mail); hoje o pedido fica só no aparelho do
   cliente, exceto quando abre o WhatsApp de prestador já aprovado.
3. Perfis dos 10 prestadores em validação migram para o banco com
   status de aprovação; telefone só aparece após aprovação expressa.
4. Avaliações viram públicas e moderáveis; favoritos sincronizam entre
   aparelhos.
5. Termos/Privacidade precisam de revisão: indicar onde os dados ficam
   hospedados, prazos de retenção e o e-mail oficial do responsável.
6. A hospedagem estática continua servindo o front-end; o backend roda
   em serviço separado e o domínio não muda.
