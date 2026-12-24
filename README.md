# Repo Pulse

Painel público de telemetria para um repositório GitHub. O projeto sorteia uma meta de 12 a 20 leituras reais por dia e publica o histórico no GitHub Pages.

## Transparência por padrão

- Cada commit automático de coleta adiciona uma leitura datada em `public/data/snapshots.json`.
- Os novos commits de coleta têm o dono do repositório como autor. O GitHub Actions executa a coleta e registra o commit como `github-actions[bot]` (committer).
- Toda mensagem automática termina com `[bot]`.
- Não há commits vazios, alterações cosméticas aleatórias ou simulação de trabalho humano.
- Os dados vêm diretamente da API do GitHub.

## O que é registrado

Cada leitura preserva estrelas, forks, itens abertos, observadores, linguagem principal, tamanho do repositório, branch padrão e o SHA observado na coleta. O arquivo mantém até 3.600 leituras, o equivalente a 180 dias na cadência máxima programada.

## Publicação

1. Crie um repositório público chamado `repo-pulse` e envie este projeto para a branch `main`.
2. Em **Settings → Pages**, selecione **GitHub Actions** como origem.
3. Em **Settings → Actions → General**, mantenha os workflows habilitados.
4. Execute manualmente **Coletar métricas do repositório** uma vez ou aguarde a próxima janela diária.

O token padrão do próprio workflow é suficiente; não é necessário cadastrar uma chave pessoal.

## Desenvolvimento local

```bash
npm install
npm run dev
```

Validação completa:

```bash
npm test
```

## Automação

O GitHub Actions agenda sessões às **08h11, 13h37, 18h19 e 20h43**, no horário de São Paulo. A meta varia entre **12 e 20 leituras**, conforme o repositório e a data local. Antes das 13h, a sessão busca um terço da meta. A partir das 13h, busca dois terços. Das 18h em diante, busca a meta completa.

Cada sessão confere quantas leituras o dia já tem. Enquanto faltarem leituras para o período, consulta a API, publica um commit e aguarda um intervalo sorteado de **1 a 3 minutos** antes da próxima consulta. A chamada das 20h43 serve para recuperar leituras se outra sessão atrasar ou falhar. O painel exibe os horários reais. Se o Actions deixar de executar as sessões, o total do dia pode ficar abaixo da meta.

Uma execução manual registra uma leitura. Marque **Completar as leituras previstas até este período** para recuperar a cota atual. A sessão para na virada do dia de São Paulo.

### Arquivo mensal

Todos os dias às **22h17 de São Paulo**, o workflow [Atualizar branch mensal](.github/workflows/archive-month.yml) incorpora o estado da `main` à branch `mensal/AAAA-MM`. A primeira execução do mês cria a branch. A cada dia, um commit registra a data local e o SHA arquivado em `.repo-pulse/arquivo-diario`. Repetir a execução no mesmo dia preserva o primeiro registro.

O dono do repositório aparece como autor e `github-actions[bot]` como committer. Na virada do mês, o workflow abre outra branch a partir da `main`. As branches dos meses anteriores ficam disponíveis para consulta.

## Licença

MIT
