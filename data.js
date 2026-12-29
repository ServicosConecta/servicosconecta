/* ============================================================
   ServiçosConecta — dados do piloto Muriaé-MG (v1)
   ------------------------------------------------------------
   Prestadores iniciais: os 10 da lista de validação de
   22/12/2026 (cadastros públicos). Por decisão do piloto:
   - só nome, categoria e endereço público aparecem na tela;
   - NENHUM telefone é exibido nem guardado aqui;
   - whatsapp: null = contato ainda não aprovado pelo
     prestador. Quando ele aprovar na validação, preencher
     whatsapp com DDI+DDD+número (ex.: "5532999999999") e
     mudar status para "ativo" — o botão de orçamento passa
     a abrir o WhatsApp dele automaticamente.
   Encanador residencial e diarista: categorias do piloto
   ainda sem prestador (captação por indicação).
   ============================================================ */

const CATEGORIAS = [
  { id: 'eletricista',        nome: 'Eletricista',            icone: '⚡' },
  { id: 'encanador',          nome: 'Encanador Residencial',  icone: '🔧' },
  { id: 'diarista',           nome: 'Diarista e Limpeza',     icone: '🧹' },
  { id: 'mecanico',           nome: 'Mecânico',               icone: '🚗' },
  { id: 'celular',            nome: 'Técnico de Celular',     icone: '📱' },
  { id: 'barbeiro',           nome: 'Barbeiro',               icone: '✂️' },
  { id: 'frete',              nome: 'Frete e Mudança',        icone: '🚚' },
  { id: 'confeitaria',        nome: 'Confeitaria',            icone: '🎂' },
  { id: 'professor',          nome: 'Professor Particular',   icone: '📚' },
  { id: 'jardinagem',         nome: 'Jardinagem',             icone: '🌿' },
  { id: 'limpeza-estofados',  nome: 'Limpeza de Estofados',   icone: '🛋️' },
  { id: 'hidraulica',         nome: 'Hidráulica e Poços',     icone: '💧' }
];

/* Palavras do dia a dia -> categoria (busca em linguagem natural, por regras) */
const SINONIMOS = {
  vazamento: 'encanador', torneira: 'encanador', cano: 'encanador', pia: 'encanador',
  chuveiro: 'encanador', esgoto: 'encanador', descarga: 'encanador',
  faxina: 'diarista', diarista: 'diarista', limpar: 'diarista', limpeza: 'diarista',
  luz: 'eletricista', tomada: 'eletricista', fiacao: 'eletricista', disjuntor: 'eletricista',
  solar: 'eletricista', energia: 'eletricista',
  carro: 'mecanico', freio: 'mecanico', motor: 'mecanico', revisao: 'mecanico',
  tela: 'celular', iphone: 'celular', bateria: 'celular', smartphone: 'celular',
  cabelo: 'barbeiro', barba: 'barbeiro', corte: 'barbeiro',
  mudanca: 'frete', carreto: 'frete', transporte: 'frete',
  bolo: 'confeitaria', doce: 'confeitaria', festa: 'confeitaria', aniversario: 'confeitaria',
  aula: 'professor', matematica: 'professor', reforco: 'professor', escola: 'professor',
  jardim: 'jardinagem', grama: 'jardinagem', poda: 'jardinagem', paisagismo: 'jardinagem',
  sofa: 'limpeza-estofados', estofado: 'limpeza-estofados', colchao: 'limpeza-estofados',
  poco: 'hidraulica', artesiano: 'hidraulica', agua: 'hidraulica'
};

const PRESTADORES_SEED = [
  { id: 'p1', nome: 'Elétrica André', categoria: 'eletricista',
    especialidade: 'Eletricista geral e energia solar',
    endereco: 'R. Padre Delfino, Muriaé-MG', whatsapp: null, status: 'em-validacao' },
  { id: 'p2', nome: 'WR Mecânica', categoria: 'mecanico',
    especialidade: 'Mecânica automotiva',
    endereco: 'R. José Máximo Ribeiro, 301, Muriaé-MG', whatsapp: null, status: 'em-validacao' },
  { id: 'p3', nome: 'LBM Tech Assistência Técnica Celular', categoria: 'celular',
    especialidade: 'Assistência técnica de celulares',
    endereco: 'R. Santa Rita, 242, Muriaé-MG', whatsapp: null, status: 'em-validacao' },
  { id: 'p4', nome: 'JR Barber Shop', categoria: 'barbeiro',
    especialidade: 'Barbearia',
    endereco: 'R. São Cristóvão, 281, Muriaé-MG', whatsapp: null, status: 'em-validacao' },
  { id: 'p5', nome: 'Fretes e Mudanças Nelsinho', categoria: 'frete',
    especialidade: 'Fretes e mudanças',
    endereco: 'R. Izanel Conceição do Nascimento, 77, Muriaé-MG', whatsapp: null, status: 'em-validacao' },
  { id: 'p6', nome: 'Passos Confeitaria', categoria: 'confeitaria',
    especialidade: 'Confeitaria',
    endereco: 'R. Irmã Joaquina, Muriaé-MG', whatsapp: null, status: 'em-validacao' },
  { id: 'p7', nome: 'Professora Particular', categoria: 'professor',
    especialidade: 'Todas as matérias',
    endereco: 'R. Cel. Márciano Rodrigues, 268, Muriaé-MG', whatsapp: null, status: 'em-validacao' },
  { id: 'p8', nome: 'VM Paisagismo & Jardinagem', categoria: 'jardinagem',
    especialidade: 'Paisagismo e jardinagem',
    endereco: 'Av. Amaro Goularte, 398, Muriaé-MG', whatsapp: null, status: 'em-validacao' },
  { id: 'p9', nome: 'LG Limpeza de Estofados', categoria: 'limpeza-estofados',
    especialidade: 'Limpeza de estofados',
    endereco: 'R. Fardelas, 135, Muriaé-MG', whatsapp: null, status: 'em-validacao' },
  { id: 'p10', nome: 'Hidrosonda', categoria: 'hidraulica',
    especialidade: 'Poços artesianos e tratamento de água',
    endereco: 'R. Dr. Mário Inácio Carneiro, 645, Muriaé-MG', whatsapp: null, status: 'em-validacao' }
];
