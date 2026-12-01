# Agente de promoções no WhatsApp

Agente de n8n que dispara promoções segmentadas para a base B2B de uma
distribuidora de peças para motores, conversa com quem responde e encaminha o
lead para a equipe de vendas.

Rodou em produção sobre uma base de **4.574 clientes PJ**, com cota de 50
disparos por dia útil.

---

## O problema

A empresa tinha uma base grande de clientes inativos e uma campanha de preços
válida por poucos dias. Disparar a mesma mensagem para todo mundo tem três
problemas: o número é bloqueado pelo WhatsApp, a mensagem não conversa com o
que o cliente vende, e ninguém consegue dizer depois o que funcionou.

O agente resolve os três:

- **Cota diária + intervalo aleatório + pausa a cada lote** para não parecer
  disparo em massa.
- **Segmentação**: cada contato recebe o item que faz sentido para a linha
  (leve/pesada) e o segmento (retífica, autopeças, oficina, frota) em que ele
  atua. Peça de linha leve não vai para quem só mexe com caminhão.
- **Estado persistido em planilha**, o que torna o funil mensurável e
  auditável sem nenhuma ferramenta extra.

---

## Arquitetura

Dois fluxos independentes dentro do mesmo workflow.

### Fluxo 1 — disparo (agendado)

```
Agendamento 9h30 (seg-sex)
  → Config disparo          cota, intervalos, credenciais
  → Ler promocoes           Google Sheets
  → Ler contatos            Google Sheets
  → Preparar disparo        monta a fila do dia e o texto de cada mensagem
  → Loop de envio
       → Enviar mensagem 1  POST /send/text
       → Marcar estagio 1   grava estagio + data na planilha
       → Intervalo          espera aleatória; pausa maior a cada lote
```

`Preparar disparo` descarta quem já tem `optout` preenchido, quem já entrou no
funil nesta rodada, telefones duplicados e itens desativados — e corta a fila
na cota do dia.

### Fluxo 2 — conversa (webhook)

```
Webhook Uazapi
  → Filtrar evento          descarta eco, grupo e mensagem sem texto
  → Ler promocoes resposta
  → Ler contatos resposta
  → Processar resposta      decide a ação pelo estágio do contato
  → Decidir acao (switch)
       ├─ optout   → grava SIM + data + texto; silêncio permanente
       ├─ oferta   → POST /send/media com foto, preço e condições
       └─ cartoes  → aviso + 3 cartões de contato dos vendedores
```

O `Filtrar evento` existe por um motivo prático: sem ele, **todo** evento do
WhatsApp (inclusive as mensagens que o próprio agente envia) disparava duas
leituras da planilha inteira, e a conta estourava a cota de 60 leituras/minuto
da API do Google.

### Máquina de estados

| estágio | significado | próxima resposta do cliente gera |
|---|---|---|
| vazio | ainda não recebeu nada | — |
| `1` | recebeu a abertura | a oferta, com foto e preço |
| `2` | viu o preço | os cartões de contato dos vendedores |
| `3` | foi encaminhado | nada; a conversa é do vendedor |

O estado mora na planilha, não no n8n. Recriar o container não perde nada.

---

## Decisões que valem comentário

**Estado em planilha, não em `staticData`.** A primeira versão usava
`$getWorkflowStaticData`. Um `docker compose up` recriou o container e o funil
inteiro voltou ao zero. Migrar o estado para colunas resolveu, e de quebra deu
visibilidade: a equipe comercial abre a planilha e entende o que está
acontecendo.

**Designação determinística de item.** `md5(rodada + "|" + telefone)` módulo o
número de itens elegíveis. Reimportar a base não reembaralha ninguém. Trocar a
`rodada` redistribui todo mundo de propósito.

**Casar telefone pelos 8 últimos dígitos.** O WhatsApp entrega o remetente ora
com o nono dígito, ora sem, e às vezes como ID interno (`@lid`) em vez do
número. O código tenta `sender_pn`, depois `chatid`, depois `chat.wa_chatid`, e
compara só o sufixo.

**Nenhum nome de vendedor no texto.** O cliente fala com "a RP Motores" até o
fim; os vendedores aparecem só como cartões de contato, todos os três juntos,
sem ordem de preferência.

**Opt-out de verdade.** Reconhece ~35 formas de pedir para sair, grava a data e
o texto exato, e a partir daí o contato é ignorado em todos os caminhos —
inclusive na preparação do disparo.

**Duas variações por template.** Cada perfil tem duas aberturas diferentes,
escolhidas por hash do telefone. Reduz a chance de dois clientes do mesmo bairro
receberem mensagens idênticas.

---

## Painel

Um Apps Script (`apps-script/painel.gs`) gera uma aba de acompanhamento com
funil, ritmo de alcance, desempenho por item e a lista de quem chegou ao fim.
São só fórmulas sobre a aba `Contatos`, então atualiza sozinho a cada disparo.

---

## Estrutura

```
.
├── workflows/
│   └── agente-promocoes-whatsapp.json   workflow do n8n, sanitizado
├── code/
│   ├── preparar-disparo.js              monta a fila e os textos
│   ├── processar-resposta.js            máquina de estados da conversa
│   ├── filtrar-evento.js                descarta eventos irrelevantes
│   └── montar-cartoes.js                monta os cartões de contato
├── apps-script/
│   ├── painel.gs                        gera a aba de acompanhamento
│   └── imagens.gs                       preenche imagem_url a partir do Drive
└── docs/
    └── planilha.md                      estrutura das abas e colunas
```

Os arquivos em `code/` são os mesmos que estão dentro dos nós Code do
workflow; ficam soltos aqui só para serem legíveis e versionáveis.

---

## Como rodar

1. Importe `workflows/agente-promocoes-whatsapp.json` no n8n.
2. Crie uma planilha com as abas `Promocoes` e `Contatos`
   (colunas em [`docs/planilha.md`](docs/planilha.md)).
3. Configure uma credencial de Service Account do Google e compartilhe a
   planilha com o e-mail dela.
4. Nos nós do Google Sheets, substitua `GOOGLE_SHEET_ID` pelo ID da sua
   planilha e selecione as abas.
5. Nos nós `Config disparo` e `Config resposta`, preencha `uazapi_base_url`,
   `uazapi_token` e os três vendedores.
6. Aponte o webhook da Uazapi para a Production URL do nó `Webhook Uazapi`.
7. Ative o workflow.

Opcional: rode `apps-script/imagens.gs` para preencher `imagem_url` a partir de
uma pasta do Drive (nomeie cada foto começando pelo SKU), e `painel.gs` para
criar a aba de acompanhamento.

---

## Stack

n8n · Google Sheets API · Google Apps Script · API Uazapi (WhatsApp) · Docker

---

## Nota

Token, ID de planilha, telefones dos vendedores e identificadores da instância
foram substituídos por placeholders. Nenhum dado de cliente está neste
repositório.
