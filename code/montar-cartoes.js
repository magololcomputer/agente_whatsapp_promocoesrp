const cfg = $('Config resposta').first().json;
const dados = $('Processar resposta').first().json;
const numero = dados.numero;

const vendedores = [
  { nome: cfg.vend_1_nome, fone: cfg.vend_1_numero },
  { nome: cfg.vend_2_nome, fone: cfg.vend_2_numero },
  { nome: cfg.vend_3_nome, fone: cfg.vend_3_numero },
];

return vendedores
  .filter(function (v) { return v.nome && String(v.nome).trim() && v.fone && String(v.fone).trim(); })
  .map(function (v) {
    return { json: {
      numero: numero,
      fullName: String(v.nome).trim() + ' - RP Motores',
      phoneNumber: String(v.fone).trim(),
      organization: 'RP Motores',
    } };
  });

