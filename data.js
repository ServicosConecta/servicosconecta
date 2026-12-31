/* ============================================================
   ServiçosConecta — dados do piloto Muriaé-MG (v1)
   ------------------------------------------------------------
   Prestadores iniciais: os 10 da lista de validação de
   22/12/2026 (cadastros públicos). Por decisão do piloto:
   - só nome, categoria e endereço público aparecem na tela;
   - NENHUM telefone é exibido nem guardado aqui;
   - whatsapp: null = contato ainda não aprovado pelo
     prestador;
   - horario: dias (0=domingo ... 6=sábado) e faixa de
     atendimento que alimentam o ícone de disponibilidade.
     Nos perfis em validação é horário de REFERÊNCIA do piloto
     (horarioConfirmado: false), a confirmar com o prestador na
     conversa de validação — não é promessa de atendimento. Quando ele aprovar na validação, preencher
     whatsapp com DDI+DDD+número (ex.: "5532999999999") e
     mudar status para "ativo" — o botão de orçamento passa
     a abrir o WhatsApp dele automaticamente.
   Categorias ainda sem prestador (ex.: pedreiro, encanador,
   bombeiro hidráulico, dedetização, diarista, ar-condicionado,
   pintor, montador de móveis, marido de aluguel, chaveiro, motorista
   particular e motoboy) mostram captação por indicação. Bombeiro
   hidráulico, dedetização, motorista particular, motoboy e chaveiro
   entraram em 31/12/2026 e nascem vazias, aguardando
   cadastro/validação — nenhum prestador inventado.
   Os ids das categorias são os mesmos dos links por serviço
   (ex.: /eletricista -> ?categoria=eletricista).
   ============================================================ */

const CATEGORIAS = [
  { id: 'pedreiro', nome: 'Pedreiro e Reformas', icone: '🧱',
    descricao: 'Reformas, construção, reboco, pisos, telhados e ampliações em Muriaé-MG.' },
  { id: 'eletricista', nome: 'Eletricista', icone: '⚡',
    descricao: 'Instalações e reparos elétricos, tomadas, disjuntores e energia solar em Muriaé-MG.' },
  { id: 'encanador', nome: 'Encanador Residencial', icone: '🔧',
    descricao: 'Torneiras, canos, pias, chuveiros e reparos hidráulicos em Muriaé-MG.' },
  { id: 'bombeiro-hidraulico', nome: 'Bombeiro Hidráulico', icone: '🪠',
    descricao: 'Desentupimento de canos, vasos, ralos e esgoto, caixa de gordura e vazamentos grandes em Muriaé-MG.' },
  { id: 'dedetizacao', nome: 'Dedetização', icone: '🐜',
    descricao: 'Controle de pragas — baratas, cupins, formigas e mosquitos — e limpeza de caixa d’água quando o prestador oferecer, em Muriaé-MG.' },
  { id: 'diarista', nome: 'Diarista e Limpeza', icone: '🧹',
    descricao: 'Faxina, diarista e limpeza residencial ou comercial em Muriaé-MG.' },
  { id: 'ar-condicionado', nome: 'Ar-Condicionado', icone: '❄️',
    descricao: 'Instalação, manutenção e limpeza de ar-condicionado em Muriaé-MG.' },
  { id: 'pintor', nome: 'Pintor', icone: '🎨',
    descricao: 'Pintura residencial e comercial, textura e acabamento em Muriaé-MG.' },
  { id: 'montador-de-moveis', nome: 'Montador de Móveis', icone: '🪑',
    descricao: 'Montagem e desmontagem de guarda-roupas, armários e móveis em Muriaé-MG.' },
  { id: 'marido-de-aluguel', nome: 'Marido de Aluguel / Pequenos Reparos', icone: '🛠️',
    descricao: 'Pequenos reparos e consertos do dia a dia em casa ou na empresa, em Muriaé-MG.' },
  { id: 'chaveiro', nome: 'Chaveiro', icone: '🔑',
    descricao: 'Abertura de portas, troca e cópia de chaves e fechaduras em Muriaé-MG, com atendimento de urgência combinado pelo WhatsApp.' },
  { id: 'frete-e-mudanca', nome: 'Frete e Mudança', icone: '🚚',
    descricao: 'Fretes, carretos e mudanças residenciais ou comerciais em Muriaé-MG.' },
  { id: 'motorista-particular', nome: 'Motorista Particular', icone: '🚘',
    descricao: 'Viagens e busca de encomendas combinadas pelo WhatsApp, com preço fechado antes, em Muriaé-MG e região. Não é táxi nem corrida por aplicativo.' },
  { id: 'motoboy', nome: 'Motoboy', icone: '🏍️',
    descricao: 'Entregas e coletas rápidas na cidade — documentos, encomendas e compras — combinadas pelo WhatsApp, com preço fechado antes, em Muriaé-MG. Não é transporte de passageiro.' },
  { id: 'jardinagem', nome: 'Jardinagem', icone: '🌿',
    descricao: 'Jardinagem, poda, paisagismo e cuidados com quintais em Muriaé-MG.' },
  { id: 'beleza', nome: 'Beleza', icone: '✂️',
    descricao: 'Barbeiro, cabeleireiro, manicure e cuidados de beleza em Muriaé-MG.' },
  { id: 'mecanico', nome: 'Mecânico', icone: '🚗',
    descricao: 'Mecânica automotiva, revisão, freios e reparos em veículos em Muriaé-MG.' },
  { id: 'celular-e-informatica', nome: 'Celular e Informática', icone: '📱',
    descricao: 'Assistência para celular, computador, rede Wi-Fi e informática em Muriaé-MG.' },
  { id: 'confeitaria', nome: 'Confeitaria', icone: '🎂',
    descricao: 'Bolos, doces e encomendas para festas e aniversários em Muriaé-MG.' },
  { id: 'professor-particular', nome: 'Professor Particular', icone: '📚',
    descricao: 'Aulas particulares e reforço escolar em Muriaé-MG.' },
  { id: 'limpeza-de-estofados', nome: 'Limpeza de Estofados', icone: '🛋️',
    descricao: 'Limpeza e higienização de sofás, colchões e estofados em Muriaé-MG.' },
  { id: 'hidraulica-e-pocos', nome: 'Hidráulica e Poços', icone: '💧',
    descricao: 'Poços artesianos, bombas e tratamento de água em Muriaé-MG e região.' }
];

/* Palavras do dia a dia -> categoria (busca em linguagem natural, por regras) */
const SINONIMOS = {
  // Pedreiro e reformas
  pedreiro: 'pedreiro', pedreiros: 'pedreiro', reforma: 'pedreiro', reformas: 'pedreiro',
  construcao: 'pedreiro', parede: 'pedreiro', reboco: 'pedreiro', piso: 'pedreiro',
  azulejo: 'pedreiro', revestimento: 'pedreiro', telhado: 'pedreiro', muro: 'pedreiro',
  laje: 'pedreiro', gesso: 'pedreiro', drywall: 'pedreiro', empreiteiro: 'pedreiro',
  // Eletricista
  eletricista: 'eletricista', eletricistas: 'eletricista', eletrica: 'eletricista',
  luz: 'eletricista', tomada: 'eletricista', fiacao: 'eletricista', disjuntor: 'eletricista',
  solar: 'eletricista', energia: 'eletricista', chuveiro: 'eletricista',
  // Encanador residencial (serviço leve)
  encanador: 'encanador', encanadores: 'encanador',
  torneira: 'encanador', cano: 'encanador', pia: 'encanador', esgoto: 'encanador',
  descarga: 'encanador', 'caca vazamento': 'encanador',
  // Bombeiro hidráulico (urgência/pesado: desentupimento e vazamento grande)
  'bombeiro hidraulico': 'bombeiro-hidraulico', desentupidor: 'bombeiro-hidraulico',
  desentupidora: 'bombeiro-hidraulico', desentupimento: 'bombeiro-hidraulico',
  entupido: 'bombeiro-hidraulico', entupida: 'bombeiro-hidraulico',
  'esgoto entupido': 'bombeiro-hidraulico', 'vaso entupido': 'bombeiro-hidraulico',
  'cano entupido': 'bombeiro-hidraulico', 'ralo entupido': 'bombeiro-hidraulico',
  'caixa de gordura': 'bombeiro-hidraulico', vazamento: 'bombeiro-hidraulico',
  // Dedetização (controle de pragas)
  dedetizacao: 'dedetizacao', dedetizadora: 'dedetizacao',
  'controle de pragas': 'dedetizacao', pragas: 'dedetizacao', praga: 'dedetizacao',
  barata: 'dedetizacao', baratas: 'dedetizacao', cupim: 'dedetizacao',
  cupins: 'dedetizacao', formiga: 'dedetizacao', formigas: 'dedetizacao',
  mosquito: 'dedetizacao', mosquitos: 'dedetizacao', dengue: 'dedetizacao',
  'caixa dagua': 'dedetizacao', "caixa d'agua": 'dedetizacao', 'caixa d’agua': 'dedetizacao',
  'limpeza de caixa dagua': 'dedetizacao',
  // Diarista e limpeza
  faxina: 'diarista', faxineira: 'diarista', diarista: 'diarista', diaristas: 'diarista',
  limpar: 'diarista', limpeza: 'diarista', domestica: 'diarista',
  // Ar-condicionado
  'ar condicionado': 'ar-condicionado', 'ar-condicionado': 'ar-condicionado',
  ar: 'ar-condicionado', climatizacao: 'ar-condicionado', split: 'ar-condicionado',
  'limpeza de ar condicionado': 'ar-condicionado',
  // Pintor
  pintor: 'pintor', pintores: 'pintor', pintura: 'pintor', pintar: 'pintor',
  tinta: 'pintor', textura: 'pintor',
  // Montador de móveis
  'montador de moveis': 'montador-de-moveis', montador: 'montador-de-moveis',
  montagem: 'montador-de-moveis', montar: 'montador-de-moveis',
  'montar guarda roupa': 'montador-de-moveis', 'guarda roupa': 'montador-de-moveis',
  movel: 'montador-de-moveis', moveis: 'montador-de-moveis', armario: 'montador-de-moveis',
  // Marido de aluguel / pequenos reparos
  'marido de aluguel': 'marido-de-aluguel', 'pequenos reparos': 'marido-de-aluguel',
  reparo: 'marido-de-aluguel', reparos: 'marido-de-aluguel', conserto: 'marido-de-aluguel',
  consertos: 'marido-de-aluguel', prateleira: 'marido-de-aluguel',
  // Chaveiro (urgência: porta trancada, chave e fechadura)
  chaveiro: 'chaveiro', chaveiros: 'chaveiro', chave: 'chaveiro',
  chaves: 'chaveiro', fechadura: 'chaveiro', fechaduras: 'chaveiro',
  trancado: 'chaveiro', trancada: 'chaveiro', 'abrir porta': 'chaveiro',
  'porta trancada': 'chaveiro', 'copia de chave': 'chaveiro',
  'troca de fechadura': 'chaveiro',
  // Frete e mudança
  frete: 'frete-e-mudanca', mudanca: 'frete-e-mudanca', mudancas: 'frete-e-mudanca',
  carreto: 'frete-e-mudanca', transporte: 'frete-e-mudanca',
  // Motorista particular (viagem/encomenda combinadas; não é táxi nem corrida)
  'motorista particular': 'motorista-particular', motorista: 'motorista-particular',
  viagem: 'motorista-particular', viagens: 'motorista-particular',
  aeroporto: 'motorista-particular', encomenda: 'motorista-particular',
  encomendas: 'motorista-particular', 'buscar encomenda': 'motorista-particular',
  'levar encomenda': 'motorista-particular',
  // Motoboy (entrega/coleta na cidade; NÃO é mototáxi/passageiro)
  motoboy: 'motoboy', motoboys: 'motoboy', motofrete: 'motoboy',
  entrega: 'motoboy', entregas: 'motoboy', 'entrega rapida': 'motoboy',
  'entregas rapidas': 'motoboy', coleta: 'motoboy', coletas: 'motoboy',
  'buscar documento': 'motoboy', 'levar documento': 'motoboy',
  'entregar documento': 'motoboy',
  // Jardinagem
  jardineiro: 'jardinagem', jardinagem: 'jardinagem', jardim: 'jardinagem',
  grama: 'jardinagem', poda: 'jardinagem', paisagismo: 'jardinagem',
  // Beleza (antes: barbeiro)
  beleza: 'beleza', barbeiro: 'beleza', barbearia: 'beleza', cabeleireiro: 'beleza',
  cabeleireira: 'beleza', manicure: 'beleza', pedicure: 'beleza', sobrancelha: 'beleza',
  maquiagem: 'beleza', depilacao: 'beleza', cabelo: 'beleza', barba: 'beleza',
  corte: 'beleza', unha: 'beleza', unhas: 'beleza',
  // Mecânico
  mecanico: 'mecanico', mecanica: 'mecanico', carro: 'mecanico', freio: 'mecanico',
  motor: 'mecanico', revisao: 'mecanico', oficina: 'mecanico',
  // Celular e informática (antes: técnico de celular)
  celular: 'celular-e-informatica', informatica: 'celular-e-informatica',
  'tecnico de celular': 'celular-e-informatica', 'conserto de celular': 'celular-e-informatica',
  tela: 'celular-e-informatica', iphone: 'celular-e-informatica',
  bateria: 'celular-e-informatica', smartphone: 'celular-e-informatica',
  computador: 'celular-e-informatica', notebook: 'celular-e-informatica',
  formatacao: 'celular-e-informatica', wifi: 'celular-e-informatica',
  rede: 'celular-e-informatica', 'cameras de seguranca': 'celular-e-informatica',
  // Confeitaria
  confeitaria: 'confeitaria', bolo: 'confeitaria', doce: 'confeitaria',
  festa: 'confeitaria', aniversario: 'confeitaria',
  // Professor particular
  professor: 'professor-particular', professora: 'professor-particular',
  aula: 'professor-particular', matematica: 'professor-particular',
  reforco: 'professor-particular', escola: 'professor-particular',
  // Limpeza de estofados
  'limpeza de estofados': 'limpeza-de-estofados', 'limpeza de sofa': 'limpeza-de-estofados',
  sofa: 'limpeza-de-estofados', estofado: 'limpeza-de-estofados',
  estofados: 'limpeza-de-estofados', colchao: 'limpeza-de-estofados',
  // Hidráulica e poços
  hidraulica: 'hidraulica-e-pocos', poco: 'hidraulica-e-pocos', pocos: 'hidraulica-e-pocos',
  artesiano: 'hidraulica-e-pocos', bomba: 'hidraulica-e-pocos', agua: 'hidraulica-e-pocos'
};

const PRESTADORES_SEED = [
  { id: 'p1', nome: 'Elétrica André', categoria: 'eletricista',
    especialidade: 'Eletricista geral e energia solar',
    endereco: 'R. Padre Delfino, Muriaé-MG', horario: { dias: [1,2,3,4,5,6], abre: '08:00', fecha: '18:00' }, horarioConfirmado: false, whatsapp: null, status: 'em-validacao' },
  { id: 'p2', nome: 'WR Mecânica', categoria: 'mecanico',
    especialidade: 'Mecânica automotiva',
    endereco: 'R. José Máximo Ribeiro, 301, Muriaé-MG', horario: { dias: [1,2,3,4,5,6], abre: '08:00', fecha: '18:00' }, horarioConfirmado: false, whatsapp: null, status: 'em-validacao' },
  { id: 'p3', nome: 'LBM Tech Assistência Técnica Celular', categoria: 'celular-e-informatica',
    especialidade: 'Assistência técnica de celulares',
    endereco: 'R. Santa Rita, 242, Muriaé-MG', horario: { dias: [1,2,3,4,5,6], abre: '09:00', fecha: '18:00' }, horarioConfirmado: false, whatsapp: null, status: 'em-validacao' },
  { id: 'p4', nome: 'JR Barber Shop', categoria: 'beleza',
    especialidade: 'Barbearia',
    endereco: 'R. São Cristóvão, 281, Muriaé-MG', horario: { dias: [1,2,3,4,5,6], abre: '09:00', fecha: '19:00' }, horarioConfirmado: false, whatsapp: null, status: 'em-validacao' },
  { id: 'p5', nome: 'Fretes e Mudanças Nelsinho', categoria: 'frete-e-mudanca',
    especialidade: 'Fretes e mudanças',
    endereco: 'R. Izanel Conceição do Nascimento, 77, Muriaé-MG', horario: { dias: [1,2,3,4,5,6], abre: '07:00', fecha: '19:00' }, horarioConfirmado: false, whatsapp: null, status: 'em-validacao' },
  { id: 'p6', nome: 'Passos Confeitaria', categoria: 'confeitaria',
    especialidade: 'Confeitaria',
    endereco: 'R. Irmã Joaquina, Muriaé-MG', horario: { dias: [1,2,3,4,5,6], abre: '08:00', fecha: '18:00' }, horarioConfirmado: false, whatsapp: null, status: 'em-validacao' },
  { id: 'p7', nome: 'Professora Particular', categoria: 'professor-particular',
    especialidade: 'Todas as matérias',
    endereco: 'R. Cel. Márciano Rodrigues, 268, Muriaé-MG', horario: { dias: [1,2,3,4,5], abre: '08:00', fecha: '20:00' }, horarioConfirmado: false, whatsapp: null, status: 'em-validacao' },
  { id: 'p8', nome: 'VM Paisagismo & Jardinagem', categoria: 'jardinagem',
    especialidade: 'Paisagismo e jardinagem',
    endereco: 'Av. Amaro Goularte, 398, Muriaé-MG', horario: { dias: [1,2,3,4,5,6], abre: '07:00', fecha: '17:00' }, horarioConfirmado: false, whatsapp: null, status: 'em-validacao' },
  { id: 'p9', nome: 'LG Limpeza de Estofados', categoria: 'limpeza-de-estofados',
    especialidade: 'Limpeza de estofados',
    endereco: 'R. Fardelas, 135, Muriaé-MG', horario: { dias: [1,2,3,4,5,6], abre: '08:00', fecha: '18:00' }, horarioConfirmado: false, whatsapp: null, status: 'em-validacao' },
  { id: 'p10', nome: 'Hidrosonda', categoria: 'hidraulica-e-pocos',
    especialidade: 'Poços artesianos e tratamento de água',
    endereco: 'R. Dr. Mário Inácio Carneiro, 645, Muriaé-MG', horario: { dias: [1,2,3,4,5], abre: '08:00', fecha: '18:00' }, horarioConfirmado: false, whatsapp: null, status: 'em-validacao' }
];
