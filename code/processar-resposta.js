const cfg = $('Config resposta').first().json;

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

const FRASES = [
  'nao quero mais', 'nao quero receber', 'nao me manda', 'nao me mande',
  'nao mande mais', 'nao manda mais', 'para de mandar', 'pare de mandar',
  'me tira da lista', 'me tire da lista', 'sair da lista', 'nao tenho interesse',
  'sem interesse', 'nao me interessa', 'me remove', 'me remova', 'descadastr',
  'nao perturbe', 'e spam', 'isso e spam', 'nao autorizei', 'como conseguiram meu numero'
];
const CURTAS = ['sair', 'sai', 'parar', 'pare', 'para', 'stop', 'remover', 'remove',
  'cancelar', 'cancela', 'spam', 'nao', 'nao obrigado', 'nao obrigada', 'nao quero'];
function pediuParaSair(texto) {
  const limpo = String(texto || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ').trim();
  const palavras = limpo ? limpo.split(' ') : [];
  if (FRASES.some(function (f) { return limpo.includes(f); })) return true;
  if (palavras.length > 0 && palavras.length <= 3) return CURTAS.indexOf(limpo) !== -1;
  return false;
}

const w = $('Webhook Uazapi').first().json;
const b = w.body || w || {};
const m = b.message || {};

if (b.EventType !== 'messages') return [];
if (m.fromMe === true || m.wasSentByApi === true) return [];
if (m.isGroup === true) return [];

const texto = String(m.text || m.content || '').trim();
if (!texto) return [];

// ---------- numero real -----------------------------------------------------
let bruto = String(m.sender_pn || '');
if (!bruto || bruto.includes('@lid')) bruto = String(m.chatid || '');
if (!bruto || bruto.includes('@lid')) bruto = String((b.chat && b.chat.wa_chatid) || '');
let numero = bruto.split('@')[0].split(':')[0].replace(/\D/g, '');
if (numero.length === 10 || numero.length === 11) numero = '55' + numero;
if (numero.length < 12) return [];

const agoraBR = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

// ---------- acha o contato (8 ultimos digitos) -------------------------------
const chave = numero.slice(-8);
let contato = null;
for (const it of $('Ler contatos resposta').all()) {
  const t = String((it.json || {}).telefone || '').replace(/\D/g, '');
  if (t && t.slice(-8) === chave) { contato = it.json; break; }
}
if (!contato) {
  return [{ json: { acao: 'ignorar', motivo: 'numero fora da base', numero: numero } }];
}

// ---------- ja saiu: silencio total -----------------------------------------
if (String(contato.optout == null ? '' : contato.optout).trim()) {
  return [{ json: { acao: 'ignorar', motivo: 'optout', numero: numero } }];
}

// ---------- pediu para sair agora -------------------------------------------
if (pediuParaSair(texto)) {
  return [{ json: {
    acao: 'optout', numero: numero, telefone: String(contato.telefone),
    optout: 'SIM', optout_data: agoraBR, optout_texto: texto.slice(0, 200)
  } }];
}

const estagio = String(contato.estagio == null ? '' : contato.estagio).trim();

// ---------- estagio 1: responde com a oferta ---------------------------------
if (estagio === '1') {
  const promos = {};
  for (const it of $('Ler promocoes resposta').all()) {
    const p = it.json || {};
    promos[String(p.id_item).trim()] = p;
  }
  const promo = promos[String(contato.item_designado).trim()];
  if (!promo) {
    return [{ json: { acao: 'ignorar', motivo: 'item designado nao encontrado', numero: numero } }];
  }
  const img = String(promo.imagem_url == null ? '' : promo.imagem_url).trim();

  return [{ json: {
    acao: 'oferta', numero: numero, telefone: String(contato.telefone),
    nome: contato.nome, texto: montarMensagem2(contato, promo),
    item: promo.id_item, data_msg2: agoraBR,
    imagem_url: img,
    endpoint: img ? '/send/media' : '/send/text',
    resposta_cliente: texto.slice(0, 200)
  } }];
}

// ---------- estagio 2: ja viu preco, agora vao os cartoes ---------------------
if (estagio === '2') {
  const n = saudacao(contato.nome);
  const aviso = 'Perfeito' + n + '! \ud83d\udc4b\n\n' +
    'Obrigado pelo interesse! Vou te encaminhar para os nossos vendedores - os contatos chegam logo abaixo, é só tocar em um deles.\n\n' +
    '*Importante:* ao chamar o vendedor, avise que é *sobre a promoção*. Ou, mais rápido ainda, *encaminhe pra ele a foto ou a mensagem da promoção* que você recebeu aqui - só isso já basta.\n\n' +
    '*RP Motores*';
  return [{ json: {
    acao: 'cartoes', numero: numero, telefone: String(contato.telefone),
    nome: contato.nome, texto: aviso, data_msg3: agoraBR
  } }];
}

// ---------- estagio 3 ou sem estagio -----------------------------------------
return [{ json: { acao: 'ignorar', motivo: 'estagio ' + (estagio || 'vazio'), numero: numero } }];
