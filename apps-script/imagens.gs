/**
 * RP Motores — preenche a coluna imagem_url da aba Promocoes
 * a partir das fotos de uma pasta do Drive.
 *
 * COMO USAR
 *   1. Nomeie cada foto comecando pelo SKU:  133372.jpg
 *      (pode ter texto depois:  133372-cabo-vela.jpg)
 *   2. Cole os dois IDs abaixo: o da pasta e o da planilha.
 *      Os dois saem da URL:
 *        pasta    -> .../folders/ESTE_PEDACO
 *        planilha -> .../spreadsheets/d/ESTE_PEDACO/edit
 *   3. Executar > atualizarImagens.  Pronto.
 *
 * Rode de novo toda vez que adicionar ou trocar fotos.
 */

const PASTA_ID    = 'COLE_AQUI_O_ID_DA_PASTA';
const PLANILHA_ID = 'COLE_AQUI_O_ID_DA_PLANILHA';

const ABA       = 'Promocoes';
const COL_SKU   = 'sku';
const COL_IMG   = 'imagem_url';
const TORNAR_PUBLICAS = true;   // garante que cada foto abre sem login

function atualizarImagens() {
  if (PASTA_ID === 'COLE_AQUI_O_ID_DA_PASTA') {
    throw new Error('Preencha o PASTA_ID antes de executar.');
  }

  // funciona tanto em projeto avulso quanto preso a planilha
  let ss;
  if (PLANILHA_ID && PLANILHA_ID !== 'COLE_AQUI_O_ID_DA_PLANILHA') {
    ss = SpreadsheetApp.openById(PLANILHA_ID);
  } else {
    ss = SpreadsheetApp.getActiveSpreadsheet();
  }
  if (!ss) {
    throw new Error('Nao achei a planilha. Preencha o PLANILHA_ID.');
  }

  const aba = ss.getSheetByName(ABA);
  if (!aba) throw new Error('Aba "' + ABA + '" nao encontrada nesta planilha.');

  const dados = aba.getDataRange().getValues();
  const cab   = dados[0].map(function (v) { return String(v).trim(); });

  const iSku = cab.indexOf(COL_SKU);
  if (iSku === -1) throw new Error('Coluna "' + COL_SKU + '" nao encontrada na aba ' + ABA + '.');

  let iImg = cab.indexOf(COL_IMG);
  if (iImg === -1) {
    iImg = cab.length;
    aba.getRange(1, iImg + 1).setValue(COL_IMG);
  }

  // ---- le a pasta e monta o mapa SKU -> URL --------------------------------
  const mapa = {};
  const repetidos = [];
  const ignorados = [];
  const arquivos = DriveApp.getFolderById(PASTA_ID).getFiles();

  while (arquivos.hasNext()) {
    const f = arquivos.next();
    const nome = f.getName();

    const m = nome.match(/^(\d+)/);        // o nome precisa COMECAR pelo SKU
    if (!m) { ignorados.push(nome); continue; }
    const sku = m[1];

    if (mapa[sku]) { repetidos.push(sku); continue; }

    if (TORNAR_PUBLICAS) {
      try {
        f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (e) {
        // pasta ja compartilhada ou sem permissao para alterar: segue o jogo
      }
    }

    mapa[sku] = 'https://lh3.googleusercontent.com/d/' + f.getId();
  }

  // ---- escreve na planilha -------------------------------------------------
  const coluna = [];
  const semFoto = [];
  let comFoto = 0;

  for (let r = 1; r < dados.length; r++) {
    const sku = String(dados[r][iSku]).replace(/\D/g, '');
    if (!sku) { coluna.push(['']); continue; }

    if (mapa[sku]) {
      coluna.push([mapa[sku]]);
      comFoto++;
    } else {
      coluna.push(['']);
      semFoto.push(sku);
    }
  }

  if (coluna.length) {
    aba.getRange(2, iImg + 1, coluna.length, 1).setValues(coluna);
  }

  // ---- relatorio -----------------------------------------------------------
  let msg = comFoto + ' de ' + (dados.length - 1) + ' itens com foto.';
  if (semFoto.length)   msg += '\n\nSKU sem foto na pasta: ' + semFoto.join(', ');
  if (ignorados.length) msg += '\n\nArquivos ignorados (nome nao comeca com numero): ' + ignorados.join(', ');
  if (repetidos.length) msg += '\n\nSKU repetido na pasta (usei o primeiro): ' + repetidos.join(', ');

  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { /* rodando por gatilho */ }
}
