/**
 * Cria/atualiza a aba "Painel" da planilha de campanha.
 * Executar > criarPainel.  Idempotente: pode rodar quantas vezes quiser.
 *
 * Le tudo das abas Contatos e Promocoes. Nenhum dado e duplicado:
 * o painel e so formulas em cima do estado que o agente ja grava.
 */

// Separadores conforme o idioma da planilha.
// Planilha em portugues: ';' e '\\'.  Planilha em ingles: ',' e ','.
const SEP = ';';
const COL = '\\';

const LARANJA = '#F5AF0A';
const ESCURO  = '#282828';
const GRAFITE = '#333333';
const CINZA   = '#787878';
const BRANCO  = '#FFFFFF';
const FONTE   = 'Hanken Grotesk';

const COTA_DIA = 50;

// troca os marcadores pelos separadores do idioma da planilha
function fx(s) { return s.split(',').join(SEP).split('@').join(COL); }

function criarPainel() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName('Contatos'))  throw new Error('Aba "Contatos" nao encontrada.');
  if (!ss.getSheetByName('Promocoes')) throw new Error('Aba "Promocoes" nao encontrada.');

  let p = ss.getSheetByName('Painel');
  if (p) { p.clear(); p.clearConditionalFormatRules(); }
  else   { p = ss.insertSheet('Painel', 0); }

  p.setHiddenGridlines(true);
  p.getRange('A:Z').setFontFamily(FONTE).setVerticalAlignment('middle');

  p.setColumnWidth(1, 30);
  p.setColumnWidth(2, 240);
  p.setColumnWidth(3, 90);
  p.setColumnWidth(4, 240);
  p.setColumnWidth(5, 90);
  p.setColumnWidth(6, 30);

  // ---------------- cabecalho ----------------------------------------------
  p.getRange('A1:F3').setBackground(ESCURO);
  p.getRange('B2').setValue('PAINEL DO AGENTE')
    .setFontSize(20).setFontWeight('bold').setFontColor(BRANCO);
  p.getRange('E2').setFormula(fx('=TEXT(NOW(),"dd/mm/yyyy hh:mm")'))
    .setFontSize(9).setFontColor(CINZA).setHorizontalAlignment('right');
  p.setRowHeight(1, 10); p.setRowHeight(2, 46); p.setRowHeight(3, 10);

  // ---------------- status em uma frase ------------------------------------
  // C9 = receberam a mensagem, C11 = responderam
  p.getRange('B5:E5').merge();
  p.getRange('B5').setFormula(fx(
    '=IF(C9=0,"Ainda nao disparou para ninguem.",' +
    'IF(C11/C9>=12%,"Desempenho bom: "&TEXT(C11/C9,"0%")&" de quem recebeu respondeu.",' +
    'IF(C11/C9>=5%,"Desempenho normal: "&TEXT(C11/C9,"0%")&" de quem recebeu respondeu.",' +
    '"Desempenho fraco: so "&TEXT(C11/C9,"0%")&" de quem recebeu respondeu.")))'))
    .setFontSize(13).setFontWeight('bold').setFontColor(GRAFITE);
  p.setRowHeight(5, 34);

  // ---------------- funil (linhas 8 a 12) -----------------------------------
  p.getRange('B7').setValue('FUNIL').setFontSize(10).setFontWeight('bold').setFontColor(CINZA);
  p.getRange('B7:E7').setBorder(null, null, true, null, null, null, '#DDDDDD', SpreadsheetApp.BorderStyle.SOLID);

  const funil = [
    ['Base total',                  '=COUNTA(Contatos!B2:B)',        '',                     LARANJA],
    ['Receberam a mensagem',        '=COUNTA(Contatos!Q2:Q)',        '=IFERROR(C9/C8,0)',    LARANJA],
    ['Pediram para sair',           '=COUNTIF(Contatos!C2:C,"SIM")', '=IFERROR(C10/C9,0)',   CINZA],
    ['Responderam (viram o preco)', '=COUNTA(Contatos!R2:R)',        '=IFERROR(C11/C9,0)',   LARANJA],
    ['Pediram vendedor',            '=COUNTIF(Contatos!P2:P,3)',     '=IFERROR(C12/C11,0)',  LARANJA]
  ];
  for (let i = 0; i < funil.length; i++) {
    const r = 8 + i;
    p.setRowHeight(r, 30);
    p.getRange(r, 2).setValue(funil[i][0]).setFontSize(11).setFontColor(GRAFITE);
    p.getRange(r, 3).setFormula(fx(funil[i][1])).setFontSize(16).setFontWeight('bold')
      .setFontColor(ESCURO).setNumberFormat('0').setHorizontalAlignment('right');
    p.getRange(r, 4).setFormula(fx(
      '=SPARKLINE(C' + r + ',{"charttype"@"bar";"max"@$C$8;"color1"@"' + funil[i][3] + '"})'));
    if (funil[i][2]) {
      p.getRange(r, 5).setFormula(fx(funil[i][2])).setNumberFormat('0.0%')
        .setFontSize(11).setFontColor(CINZA).setHorizontalAlignment('right');
    }
  }

  // ---------------- ritmo (linhas 15 a 18) ----------------------------------
  p.getRange('B14').setValue('RITMO').setFontSize(10).setFontWeight('bold').setFontColor(CINZA);
  p.getRange('B14:E14').setBorder(null, null, true, null, null, null, '#DDDDDD', SpreadsheetApp.BorderStyle.SOLID);

  const ritmo = [
    ['Ainda na fila',                           '=MAX(0,C8-C9-C10)'],
    ['Dias uteis ate o fim da campanha',        '=MAX(0,NETWORKDAYS(TODAY(),DATE(2026,11,30)))'],
    ['Alcance possivel (' + COTA_DIA + '/dia)', '=C16*' + COTA_DIA],
    ['Vai sobrar sem receber',                  '=MAX(0,C15-C17)']
  ];
  for (let i = 0; i < ritmo.length; i++) {
    const r = 15 + i;
    p.setRowHeight(r, 28);
    p.getRange(r, 2).setValue(ritmo[i][0]).setFontSize(11).setFontColor(GRAFITE);
    p.getRange(r, 3).setFormula(fx(ritmo[i][1])).setFontSize(14).setFontWeight('bold')
      .setFontColor(ESCURO).setNumberFormat('0').setHorizontalAlignment('right');
  }
  p.getRange('D18').setFormula(fx(
    '=IF(C18>0,"Nesse ritmo "&TEXT(C18,"0")&" contatos nao serao alcancados.","Da pra alcancar a base inteira.")'))
    .setFontSize(10).setFontColor(CINZA);

  // ---------------- itens (linhas 22 a 39) ----------------------------------
  p.getRange('B20').setValue('DESEMPENHO POR ITEM').setFontSize(10).setFontWeight('bold').setFontColor(CINZA);
  p.getRange('B20:E20').setBorder(null, null, true, null, null, null, '#DDDDDD', SpreadsheetApp.BorderStyle.SOLID);

  p.getRange('B21:E21').setValues([['Item', 'Enviados', 'Responderam', '% resposta']])
    .setFontSize(9).setFontWeight('bold').setFontColor(CINZA);
  p.getRange('C21:E21').setHorizontalAlignment('right');
  p.setRowHeight(21, 24);

  for (let i = 0; i < 18; i++) {
    const r = 22 + i;
    const lin = 2 + i;
    const id = 'Promocoes!$A$' + lin;
    p.setRowHeight(r, 24);
    p.getRange(r, 2).setFormula(fx('=IFERROR(Promocoes!G' + lin + ',"")'))
      .setFontSize(10).setFontColor(GRAFITE);
    p.getRange(r, 3).setFormula(fx('=COUNTIFS(Contatos!$N$2:$N,' + id + ',Contatos!$Q$2:$Q,"<>")'))
      .setFontSize(11).setNumberFormat('0').setHorizontalAlignment('right').setFontColor(ESCURO);
    p.getRange(r, 4).setFormula(fx('=COUNTIFS(Contatos!$N$2:$N,' + id + ',Contatos!$R$2:$R,"<>")'))
      .setFontSize(11).setNumberFormat('0').setHorizontalAlignment('right').setFontColor(ESCURO);
    p.getRange(r, 5).setFormula(fx('=IFERROR(D' + r + '/C' + r + ',"")'))
      .setFontSize(11).setNumberFormat('0.0%').setHorizontalAlignment('right').setFontColor(CINZA);
  }

  const faixa = p.getRange('E22:E39');
  p.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(0.12)
      .setBackground('#FFF2CC').setFontColor(ESCURO).setRanges([faixa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0.03)
      .setFontColor('#C00000').setRanges([faixa]).build()
  ]);

  // ---------------- quem chegou ao fim --------------------------------------
  p.getRange('B41').setValue('QUEM PEDIU VENDEDOR').setFontSize(10).setFontWeight('bold').setFontColor(CINZA);
  p.getRange('B41:E41').setBorder(null, null, true, null, null, null, '#DDDDDD', SpreadsheetApp.BorderStyle.SOLID);
  p.getRange('B42').setFormula(fx(
    '=IFERROR(FILTER({Contatos!A2:A@Contatos!D2:D@Contatos!B2:B},TO_TEXT(Contatos!P2:P)="3"),"ninguem ainda")'))
    .setFontSize(10).setFontColor(GRAFITE);

  p.setFrozenRows(3);
  ss.setActiveSheet(p);
  SpreadsheetApp.getUi().alert('Painel criado.');
}
