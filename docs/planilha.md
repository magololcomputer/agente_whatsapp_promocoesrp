# A planilha

O Google Sheets é o banco de dados do agente. O n8n não guarda estado nenhum:
tudo o que define o que já foi enviado, para quem, e em que ponto da conversa
cada cliente está, vive em células. Isso é proposital — se o container do n8n
for recriado, nada se perde, e qualquer pessoa da equipe consegue auditar ou
corrigir um contato sem abrir o workflow.

## Aba `Promocoes`

Um item por linha. Só itens com `ativo = SIM` entram na rodada.

| coluna | para que serve |
|---|---|
| `id_item` | chave; é o que a coluna `item_designado` do contato aponta |
| `ativo` | `SIM` / `NAO` — desligar um item sem apagar a linha |
| `publico` | `CNPJ` / `CPF` — a quem a condição se aplica |
| `sku` | código interno; é por ele que o Apps Script casa a foto do Drive |
| `codigo_original` | código do fabricante, vai na mensagem |
| `und` | `PC` ou `JG` — decide "a unidade"/"o jogo" e "Quantas"/"Quantos" |
| `descricao` | nome da peça, vai em negrito na mensagem |
| `fornecedor` | marca, vai na mensagem |
| `tipo_peca` | termo genérico ("tucho", "bronzina") usado na Mensagem 1 |
| `linha` | `LEVE`, `PESADA` ou `AMBAS` — filtro mais importante |
| `segmento_alvo` | `TODOS` ou lista: `RETIFICA,AUTOPECAS,OFICINA` |
| `preco_de` / `preco_por` | preço cheio e promocional |
| `desconto_pct` | calculado; não vai na mensagem |
| `validade` | texto que aparece na mensagem |
| `contatos_na_rodada` | quantos contatos foram designados a este item |
| `imagem_url` | preenchido pelo `apps-script/imagens.gs` |

## Aba `Contatos`

Um contato por linha, 22 colunas. As 15 primeiras são dados; as últimas são
estado que o agente escreve sozinho.

### Dados

| coluna | observação |
|---|---|
| `nome` | se for uma palavra só e não parecer razão social, vira saudação ("Oi, Bryan") |
| `telefone` | 13 dígitos com DDI (`55` + DDD + número) |
| `empresa` | razão social |
| `dias_inativo`, `perfil`, `faixa` | histórico de compra; `faixa` 4 ou 5 aciona o template de reativação |
| `codigo_cliente` | código no ERP |
| `perfil_juridico` / `perfil_fisico` | CNPJ / CPF |
| `grupo_cliente` | classificação do ERP; é dela que saem `segmento` e `linha` |
| `segmento` | `RETIFICA`, `AUTOPECAS`, `OFICINA`, `FROTA` ou vazio |
| `linha` | `LEVE`, `PESADA`, `AMBAS` ou vazio |
| `item_designado` | item sorteado para este contato nesta rodada |
| `rodada` | identificador da campanha |
| `modo_abordagem` | `OFERTA` ou `DESCOBERTA` (contato sem segmento conhecido) |

### Estado

| coluna | quem escreve |
|---|---|
| `estagio` | `1` enviou msg 1 · `2` enviou a oferta · `3` enviou os cartões |
| `data_msg1` / `data_msg2` | carimbo de cada envio |
| `optout` | `SIM` — a partir daí o agente nunca mais fala com esse número |
| `optout_data` / `optout_texto` | quando e com que palavras o cliente pediu para sair |
| `segmento_descoberto` | reservado para classificar quem respondeu ao modo DESCOBERTA |

## Aba `Painel`

Gerada pelo `apps-script/painel.gs`. Só fórmulas: funil, ritmo de alcance,
desempenho por item e a lista de quem chegou ao fim do funil.

## Aba `Descartados`

Contatos removidos na preparação da base, com o motivo. Serve de auditoria —
para conseguir responder "por que o cliente X não recebeu?".

## Designação de item

Cada contato recebe **um** item, escolhido assim:

1. filtra os itens ativos compatíveis com a `linha` e o `segmento` do contato;
2. `md5(rodada + "|" + telefone)` módulo o número de itens elegíveis.

É determinístico: reimportar a base não reembaralha ninguém, e trocar a
`rodada` redistribui todo mundo de uma vez.
