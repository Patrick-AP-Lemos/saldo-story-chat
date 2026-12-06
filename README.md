# Saldo Story Chat

Crie uma aplicação web em português brasileiro chamada DIO.Bank: um chat para consultar contas, saldos e transações e entender gastos em linguagem simples. É uma demonstração educacional sobre IA, MCP e APIs financeiras. Todos os dados são fictícios.

Identidade: banco digital simples e acolhedor, com verde profundo, branco e cinza claro, monograma "D B K", boa legibilidade e layout responsivo (desktop e celular). O foco é a conversa, e não uma landing page. Mostre sempre a indicação "Demonstração · Dados fictícios" e a data de referência.

Chat: saudação inicial do assistente com sugestões clicáveis (mostrar contas, consultar saldos, ver últimas transações, quanto gastei com alimentação, resumir movimentações). Campo de mensagem fixo, botão de envio, Enter envia e Shift+Enter quebra linha, indicador de carregamento, mensagens de erro compreensíveis, bloqueio de mensagem vazia, nova conversa e histórico. As sugestões devem enviar pedidos reais. As respostas podem ter cartões, tabelas e gráficos simples.

Funcionalidades: listar contas, tipos e moedas; mostrar saldo atual e disponível; separar dinheiro disponível, dívidas e limites; listar transações por período e conta; mostrar as cinco transações mais recentes; resumir por categoria; responder só com os dados disponíveis.

Regras: manter USD, formatado como "US$ 110,00", sem converter para reais. Saldo devedor não é dinheiro disponível. Campos ausentes aparecem como "Não informado". Valor positivo de transação é saída e negativo é entrada. Separe pendentes de confirmados. Não trate toda transferência como consumo. Informe o período e a quantidade de registros analisados. Não invente transações, categorias, recorrências ou conclusões. Perguntas sem suporte recebem uma explicação e sugestões válidas.

Dados locais de exemplo (quatro contas):
- Plaid Checking: saldo US$ 110,00, disponível US$ 100,00
- Plaid Saving: saldo US$ 210,00, disponível US$ 200,00
- Plaid Credit Card: dívida de US$ 410,00, disponível "Não informado"
- Plaid Business Credit Card: dívida de US$ 5.020,00, US$ 4.980,00 de crédito

Fora do escopo: pagamentos, transferências, crédito e qualquer operação de escrita. Não peça nem exiba credenciais. Não indique "Conectado": esta versão usa apenas dados locais. Ao entregar a prévia, explique o que funciona e o que falta para a integração real.

Decisões tomadas:
- Transações: criar um conjunto fictício fixo nos dados locais, no estilo do sandbox da Plaid, com pendentes, entradas, transferências e categorias.
- Motor do chat: IA com ferramentas — um modelo de linguagem consulta os dados locais por ferramentas, parecido com o MCP (Lovable Cloud + Lovable AI).
- Histórico: com login, salvo por usuário no Lovable Cloud.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2deec57b-71b4-43ff-ab91-da51506da5e1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
