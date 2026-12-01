const cfg = $('Config disparo').first().json;

function normalizarTelefone(bruto) {
  let d = String(bruto == null ? '' : bruto).replace(/\D/g, '');
  if (!d) return null;
  d = d.replace(/^0+/, '');
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) return d;
  if (d.length === 10 || d.length === 11) return '55' + d;
  if (d.length === 12 || d.length === 13) return d;
  return null;
}
function hash(s) {
  let h = 0;
  for (let i = 0; i < String(s).length; i++) { h = (h * 31 + String(s).charCodeAt(i)) | 0; }
  return Math.abs(h);
}
function dinheiro(v) {
  return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
const PALAVRAS_NEGOCIO = ['AUTO', 'PECA', 'RETIF', 'MECAN', 'LTDA', 'COMERCIO', 'DIESEL',
  'CENTRO', 'DISTRIB', 'TRANSP', 'OFICINA', 'AGRO', 'MAQ', 'MOTOR', 'TRUCK', 'CAR ', 'EIRELI'];
function saudacao(nome) {
  const n = String(nome == null ? '' : nome).trim();
  if (!n) return '';
  const limpo = n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const palavras = limpo.split(/\s+/).filter(Boolean);
  if (palavras.length !== 1) return '';
  if (PALAVRAS_NEGOCIO.some(function (k) { return limpo.includes(k); })) return '';
  return ', ' + n.charAt(0).toUpperCase() + n.slice(1).toLowerCase();
}
function unidade(und) {
  const u = String(und == null ? '' : und).trim().toUpperCase();
  if (u === 'JG') return 'o jogo';
  return 'a unidade';
}
function pedido(und) {
  const u = String(und == null ? '' : und).trim().toUpperCase();
  if (u === 'JG') return 'Quantos jogos a gente separa pra você?';
  return 'Quantas unidades a gente separa pra você?';
}

// ---------- Mensagem 1: 2 variacoes por abordagem -------------------------
const TEMPLATES = {
  DESCOBERTA: [
    function (n) { return 'Oi' + n + '! Aqui é a RP Motores.\n\nA Black foi prorrogada e termina hoje. Queremos mandar só o que faz sentido pra você: qual linha você mais trabalha - motor leve, pesado, ou os dois?\n\nResponde aqui que a gente separa.'; },
    function (n) { return 'Bom dia' + n + '! Aqui é a RP Motores.\n\nA Black foi prorrogada até hoje. Antes de te mandar a condição, queria acertar: o que entra mais aí no seu dia - retífica, oficina, ou revenda de balcão?\n\nMe diz que a gente manda a peça certa.'; }
  ],
  REATIVACAO: [
    function (n) { return 'Quanto tempo' + n + '! Aqui é a RP Motores.\n\nA Black foi prorrogada e termina hoje. Separamos uma condição pra clientes que a gente quer ver de volta.\n\nTe mandamos?'; },
    function (n) { return 'Oi' + n + '! Aqui é a RP Motores.\n\nFaz um tempo que a gente não atende você. A Black foi prorrogada até hoje e é uma boa pra retomar.\n\nPosso mandar?'; }
  ],
  RETIFICA: [
    function (n, p) { return 'Bom dia' + n + '! Aqui é a RP Motores.\n\nQual motor mais tem entrado aí na retífica esse mês? Pergunto porque tem uma condição em ' + p + ' na Black, que foi prorrogada e termina hoje.\n\nResponde aqui que a gente confere.'; },
    function (n, p) { return 'Olá' + n + '! Aqui é a RP Motores.\n\nA Black foi prorrogada até hoje e ainda tem uma condição em ' + p + '. O lote é pequeno.\n\nQuer que a gente mande?'; }
  ],
  OFICINA: [
    function (n, p) { return 'Fala' + n + '! Aqui é a RP Motores.\n\nA Black foi prorrogada e termina hoje. Tem uma condição em ' + p + ' com um preço que a gente não sabe se vai repetir.\n\nQuer ver?'; },
    function (n, p) { return 'Oi' + n + ', tudo bem? Aqui é a RP Motores.\n\nA Black foi prorrogada até hoje e tem uma condição em ' + p + ' que pode valer a pena pro que você atende.\n\nPosso mandar?'; }
  ],
  FROTA: [
    function (n, p) { return 'Oi' + n + '! Aqui é a RP Motores.\n\nA Black foi prorrogada e termina hoje. Separamos uma condição em ' + p + ' de linha pesada - dá pra deixar reposição em estoque bem abaixo da tabela.\n\nTe mandamos?'; },
    function (n, p) { return 'Bom dia' + n + '! Aqui é a RP Motores.\n\nÚltimo dia da Black, que foi prorrogada. Tem uma condição em ' + p + ' pra linha pesada, enquanto durar o estoque.\n\nQuer que a gente passe?'; }
  ],
  AUTOPECAS: [
    function (n, p) { return 'Oi' + n + '! Aqui é a RP Motores.\n\nA Black foi prorrogada e termina hoje. Tem uma condição em ' + p + ' com margem bem melhor pra revenda.\n\nPosso te passar o número?'; },
    function (n, p) { return 'Olá' + n + '! Aqui é a RP Motores.\n\nÚltimo dia da Black, que foi prorrogada. Tem uma condição em ' + p + ' bem abaixo do que costuma sair.\n\nQuer dar uma olhada?'; }
  ]
};

function montarMensagem1(contato, promo) {
  const n = saudacao(contato.nome);
  const peca = String(promo.tipo_peca || 'peça de motor').toLowerCase();
  const v = hash(String(contato.telefone) + '|variante') % 2;
  const modo = String(contato.modo_abordagem || 'OFERTA').trim().toUpperCase();
  const faixa = String(contato.faixa || '').trim();
  const seg = String(contato.segmento || '').trim().toUpperCase();

  if (modo === 'DESCOBERTA') return { texto: TEMPLATES.DESCOBERTA[v](n), tpl: 'DESCOBERTA', variante: v === 0 ? 'A' : 'B' };
  if (faixa.startsWith('4.') || faixa.startsWith('5.')) return { texto: TEMPLATES.REATIVACAO[v](n), tpl: 'REATIVACAO', variante: v === 0 ? 'A' : 'B' };
  if (seg === 'RETIFICA') return { texto: TEMPLATES.RETIFICA[v](n, peca), tpl: 'RETIFICA', variante: v === 0 ? 'A' : 'B' };
  if (seg === 'OFICINA') return { texto: TEMPLATES.OFICINA[v](n, peca), tpl: 'OFICINA', variante: v === 0 ? 'A' : 'B' };
  if (seg === 'FROTA') return { texto: TEMPLATES.FROTA[v](n, peca), tpl: 'FROTA', variante: v === 0 ? 'A' : 'B' };
  return { texto: TEMPLATES.AUTOPECAS[v](n, peca), tpl: 'AUTOPECAS', variante: v === 0 ? 'A' : 'B' };
}

function montarMensagem2(contato, promo) {
  const n = saudacao(contato.nome);
  const de = dinheiro(promo.preco_de);
  const por = dinheiro(promo.preco_por);
  const cod = String(promo.codigo_original || '').trim();
  const forn = String(promo.fornecedor || '').trim();
  const linhaCod = (forn ? forn : '') + (forn && cod ? ' - ' : '') + (cod ? 'cód. ' + cod : '');
  return 'Show' + n + '! Segue a condição da Black:\n\n' +
    '*' + String(promo.descricao || '').trim() + '*\n' +
    (linhaCod ? linhaCod + '\n' : '') + '\n' +
    'De ~R$ ' + de + '~ por *R$ ' + por + '* ' + unidade(promo.und) + '\n\n' +
    'Pagamento à vista no Pix ou no débito, ou parcelado no cartão de crédito.\n\n' +
    'A Black foi *prorrogada até hoje, ' + String(promo.validade || '').trim() + '*, ou enquanto durar o estoque.\n\n' +
    pedido(promo.und) + '\n\n' +
    'Se preferir falar direto com um vendedor, é só avisar que é *sobre esta promoção* - ou encaminhar esta mensagem com a foto pra ele. Só isso já basta.\n\n' +
    '_Valores para PJ - Para não receber mais, responda SAIR_';
}

// ---------- so dia util ----------------------------------------------------
const agora = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
const dia = agora.getDay();
if (dia < 1 || dia > 5) return [];

// ---------- promocoes ativas ----------------------------------------------
const promos = {};
let ativas = 0;
for (const it of $('Ler promocoes').all()) {
  const p = it.json || {};
  if (String(p.ativo || '').trim().toUpperCase() !== 'SIM') continue;
  promos[String(p.id_item).trim()] = p;
  ativas++;
}
if (ativas === 0) throw new Error('Nenhuma promocao com ativo = SIM na aba Promocoes.');

// ---------- fila ------------------------------------------------------------
const cota = Number(cfg.cota_diaria) || 50;
const vistos = new Set();
const fila = [];

for (const item of $input.all()) {
  const c = item.json || {};

  // ja pediu para sair: nunca mais
  if (String(c.optout == null ? '' : c.optout).trim()) continue;
  // ja entrou no funil nesta rodada
  if (String(c.estagio == null ? '' : c.estagio).trim()) continue;

  const numero = normalizarTelefone(c.telefone);
  if (!numero || vistos.has(numero)) continue;

  const promo = promos[String(c.item_designado).trim()];
  if (!promo) continue;   // item desativado ou sem designacao

  vistos.add(numero);
  const m = montarMensagem1(c, promo);
  fila.push({
    numero: numero,
    telefone: String(c.telefone),
    nome: c.nome,
    texto: m.texto,
    template: m.tpl,
    variante: m.variante,
    item: promo.id_item,
    peca: promo.descricao,
  });
  if (fila.length >= cota) break;
}

if (fila.length === 0) {
  throw new Error('Nenhum contato elegivel hoje. Pode ser que toda a base ja esteja com estagio preenchido, ou que nenhuma promocao esteja ativa.');
}

return fila.map(function (c, i) {
  return { json: Object.assign({}, c, { indice: i, total_hoje: fila.length }) };
});
