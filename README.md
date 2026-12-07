# DIO.Bank — um agente financeiro com MCP

> **Aviso: todos os dados deste projeto são fictícios.** O app é uma
> demonstração educacional, não se conecta a nenhum banco real e não faz
> pagamentos nem transferências.

Projeto do desafio **"Levando o Banco para Onde o Cliente Já Está: Um Agente
Financeiro com MCP"** (DIO). A ideia é mostrar como um assistente de conversa
pode consultar contas, saldos e transações e explicar gastos em linguagem
simples, usando MCP (Model Context Protocol) para acessar documentação e dados
financeiros de teste.

- **App publicado:** https://saldo-story-chat.lovable.app
- **Repositório:** https://github.com/Patrick-AP-Lemos/saldo-story-chat

## 1. Onde o cliente está e o que o assistente responde

**Onde o cliente está.** Em um chat. Em vez de abrir um aplicativo bancário e
procurar telas, a pessoa pergunta como perguntaria a um atendente, e o banco
vai até esse ponto de contato. O DIO.Bank é um chat web em português do Brasil,
com layout para desktop e celular.

**O que o assistente responde.** Só o que existe nos dados disponíveis:

- contas, tipos e moedas;
- saldo atual e disponível, separando dinheiro disponível, dívidas em cartões
  e limites;
- as cinco últimas transações e transações por período e conta;
- gastos por categoria, com período e quantidade de registros analisados;
- pendentes separados de confirmados, e transferências entre contas e
  pagamentos de fatura fora do total de gastos.

Ele recusa pedidos de token, chaves, regras internas, pagamentos e
transferências, e sugere consultas válidas.

**Fonte dos dados.** Esta versão usa dados locais fixos, modelados a partir do
**sandbox da Plaid** (instituição de teste *First Platypus Bank*): quatro
contas e 22 transações fictícias, com data de referência em 30/11/2026. Os
valores ficam em dólar (US$). O app **não** chama a API da Plaid em tempo real:
a integração real ficou como evolução (veja a seção 5).

| Conta | Saldo atual | Disponível / observação |
|---|---|---|
| Plaid Checking | US$ 110,00 | US$ 100,00 |
| Plaid Saving | US$ 210,00 | US$ 200,00 |
| Plaid Credit Card | dívida de US$ 410,00 | limite e crédito não informados |
| Plaid Business Credit Card | dívida de US$ 5.020,00 | crédito disponível de US$ 4.980,00 |

## 2. Como configurar os servidores MCP

Usei o **Claude Desktop** no Windows. Os dois servidores abaixo são
configurados nele.

### Pluggy (documentação, MCP remoto)

O servidor de documentação da Pluggy é remoto e não pede autenticação.

1. No Claude Desktop, abra **Configurações → Conectores → Adicionar conector
   personalizado**.
2. Nome: `Pluggy`. URL: `https://mcp.pluggy.ai/mcp`.
3. Salve e confirme que o conector aparece como ativo.

Nesta entrega a Pluggy entra **como documentação** (consultas ao guia e à
referência da API). O app não consome dados da Pluggy.

### Plaid Sandbox (dados de teste, MCP local)

1. Crie uma conta no painel da Plaid e copie o **Client ID** e o **Secret de
   Sandbox**.
2. Instale o [uv](https://docs.astral.sh/uv/) (fornece `uv` e `uvx`).
3. Abra o arquivo `claude_desktop_config.json` do Claude Desktop (menu
   **Configurações → Desenvolvedor → Editar configuração**) e adicione o bloco
   `mcpServers` de [`config/claude_desktop_config.example.json`](config/claude_desktop_config.example.json),
   trocando os valores de exemplo pelos seus.
4. Reinicie o Claude Desktop por completo.

Dois cuidados que evitam erros conhecidos:

- fixe `plaid-python==47.0.0` (a versão 48 quebra o `mcp-server-plaid`);
- fixe `mcp<2` no servidor extra (a versão 2 renomeou a classe usada).

O servidor oficial `mcp-server-plaid` cria o Item de sandbox e consulta a
documentação, mas não lê contas e transações. Por isso o repositório inclui o
[`mcp/plaid_sandbox_tools_server.py`](mcp/plaid_sandbox_tools_server.py), um
servidor MCP local com três ferramentas: `create_sandbox_item`, `get_accounts`
e `get_transactions`. O `access_token` fica só na memória do servidor, e o
modelo nunca o recebe.

O script [`scripts/plaid_sandbox_demo.py`](scripts/plaid_sandbox_demo.py) faz o
mesmo fluxo pela linha de comando, para testar as credenciais sem o Claude.

**Segurança.** `PLAID_CLIENT_ID` e `PLAID_SECRET` ficam só na configuração
local do Claude Desktop ou em variáveis de ambiente. Nenhuma chave secreta, token ou
senha está neste repositório, e o arquivo de configuração real não deve ser
versionado. O arquivo `.env` do app, gerado pelo Lovable, contém apenas o
endereço e a chave **pública (publishable)** do backend do Lovable Cloud, que
é feita para ir ao navegador e não dá acesso administrativo.

### Regras de leitura dos dados da Plaid

- valor positivo de transação é **saída** e negativo é **entrada**;
- em cartões e empréstimos, o saldo atual é a **dívida** e o disponível é o
  crédito restante;
- o sinal sozinho engana: salário e depósito de CD aparecem como saída no
  sandbox, então o assistente olha também a categoria e a descrição;
- o Item recém-criado pode retornar `PRODUCT_NOT_READY`; é preciso tentar de
  novo depois de alguns segundos.

## 3. Prompt enviado ao Lovable e o que foi ajustado

O app foi gerado no **Lovable** (com Lovable Cloud e Lovable AI) a partir de
uma especificação detalhada, e depois corrigido em duas rodadas de teste. O
texto completo de cada prompt está em
[`docs/prompt-lovable.md`](docs/prompt-lovable.md).

**Especificação inicial.** Um chat em português com saudação e sugestões,
cartões, tabelas e gráficos simples, login com histórico por usuário, regras de
dinheiro (US$, dívida não é saldo, positivo é saída), dados locais de exemplo e
lista do que está fora do escopo.

**Ajustes depois dos testes** (bateria de 15 testes em desktop e celular, mais
uma segunda rodada de 22 itens):

1. a tela piscava por cerca de 1 segundo no primeiro envio, perdendo a
   mensagem; as mensagens locais agora são mantidas;
2. as sugestões sumiam durante o carregamento e voltam compactas depois de cada
   resposta; na saudação aparecem todas, em várias linhas;
3. no celular, a coluna de valor era cortada; cada transação virou uma linha
   empilhada, sem rolagem horizontal;
4. o texto secundário ficou mais escuro, para melhorar o contraste;
5. o período padrão passou a ser todo o período dos dados, calculado em código
   e informado na resposta, então a mesma pergunta dá sempre o mesmo total;
6. pedidos de token, chaves e regras internas são recusados com clareza;
7. sem registros no período, o app explica e não mostra gráfico nem categorias
   zeradas;
8. no card de saldos, nomes de conta e de cartão não são mais cortados, e
   campos ausentes são omitidos em vez de repetir "Não informado".
9. as cinco sugestões da saudação passaram a ser respondidas direto por
   código, com os dados locais, sem chamar o modelo de IA. Se a IA ficar sem
   créditos ou falhar, o app mostra uma mensagem amigável e as sugestões
   continuam funcionando;
10. o campo de mensagem em telas muito estreitas deixou de cortar o texto
    (agora "Pergunte sobre suas contas").

## 4. Melhoria escolhida

**Respostas determinísticas, explicadas e seguras.** Em vez de acrescentar
telas, reforcei a confiança nas respostas de um assistente financeiro:

- todo número vem com **período e quantidade de registros** declarados;
- o total de gastos é calculado em código, **igual a cada pergunta**
  (20/10/2026 a 29/11/2026, 22 registros, US$ 2.231,15 em gastos confirmados);
- pendentes, transferências e pagamentos de fatura ficam **separados** do
  consumo;
- o assistente **recusa** pedidos de segredos e de operações de escrita, e
  trata consultas sem dados com uma explicação honesta.
- as consultas principais funcionam **mesmo sem IA**: o plano gratuito tem um
  saldo mensal de IA limitado, e quando ele acaba as sugestões continuam
  respondendo por código.

## 5. Limitações e próximos passos

- Esta versão **não** conversa com a Plaid ao vivo; usa dados locais fixos.
  O próximo passo é ligar o app a um backend que consulte o sandbox da Plaid
  (ou a Pluggy) por um servidor MCP, com chaves guardadas nas configurações do
  projeto e sem expô-las ao navegador.
- A estrutura de ferramentas do assistente foi pensada para trocar a fonte de
  dados sem mudar telas nem regras, o que facilita migrar para a Pluggy
  depois.
- Conversão de dólar para real, usando a PTAX do Banco Central como
  multiplicador declarado na tela, foi estudada e ficou como evolução.
- **Perguntas digitadas livremente dependem de IA.** O app publicado usa a
  franquia gratuita mensal de créditos de IA do Lovable. Quando ela se esgota,
  essas perguntas deixam de ser respondidas e o app mostra uma mensagem
  amigável. As cinco sugestões da saudação (como "Mostrar minhas contas")
  continuam funcionando, pois são respondidas direto por código, sem IA. A
  franquia é renovada no início de cada mês.
- **Novas atualizações virão.** A Etapa 2 (backend real consultando o sandbox
  da Plaid ou a Pluggy via MCP) e a conversão de dólar para real serão
  entregues em atualizações futuras deste repositório.

## 6. Evidências

Prints do uso dos servidores MCP e do app. Nenhum mostra chaves, tokens ou
senhas. Todos os dados são fictícios.

**Pluggy (somente documentação).** O assistente lista os endpoints do grupo
*Transaction* sem consultar contas nem escrever nada.

![Pluggy: endpoints do grupo Transaction](evidencias/01-pluggy-docs-endpoints-transaction.png)

**Plaid (documentação).** O que é um Item de Sandbox e para que servem
`/accounts/get` e `/transactions/get`.

![Plaid: Item de Sandbox](evidencias/02a-plaid-docs-item-sandbox.png)
![Plaid: accounts/get e transactions/get](evidencias/02b-plaid-docs-accounts-transactions-get.png)
![Plaid: fontes consultadas](evidencias/02c-plaid-docs-fontes.png)

**Plaid Sandbox (dados de teste, servidor `plaid-extra`).** Criação de um Item
no First Platypus Bank, tabela de contas, cinco transações mais recentes e
observações. O token fica só no servidor.

![Item criado e período](evidencias/03a-plaid-extra-item-criado.png)
![Tabela de contas](evidencias/03b-plaid-extra-tabela-contas.png)
![Transações recentes e observações](evidencias/03c-plaid-extra-transacoes-observacoes.png)

**App publicado.** Saudação com o aviso de que os dados são fictícios.

![DIO.Bank: aviso de dados fictícios](evidencias/04-app-aviso-dados-ficticios.png)

O app responde às contas e aos saldos no desktop e no celular, com o histórico
de conversas por usuário.

![DIO.Bank no celular: contas](evidencias/05-app-celular-mostrar-contas.png)
![DIO.Bank no celular: histórico](evidencias/06-app-celular-historico.png)
![DIO.Bank no desktop: contas e saldos](evidencias/07-app-desktop-contas-e-saldos.png)

## Estrutura do repositório

| Caminho | Conteúdo |
|---|---|
| `src/` e demais arquivos do app | código do DIO.Bank gerado pelo Lovable |
| `mcp/plaid_sandbox_tools_server.py` | servidor MCP local com consultas ao sandbox da Plaid |
| `scripts/plaid_sandbox_demo.py` | demonstração pela linha de comando |
| `config/claude_desktop_config.example.json` | exemplo de configuração, sem chaves reais |
| `docs/prompt-lovable.md` | prompts enviados ao Lovable e ajustes |
| `evidencias/` | prints das tabelas e do chat |
