# Goomer Menu API

![Node](https://img.shields.io/badge/Node-18+-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-336791?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-SQL%20puro-2D3748?logo=prisma&logoColor=white)

API em Node.js + TypeScript para gerenciar produtos, promoções e cardápio de um restaurante.

---

## Stack
- Node.js + TypeScript
- Express
- PostgreSQL
- Prisma (apenas para migrations/seed e execução de SQL puro via `$queryRaw`)
- Helmet, CORS, Rate limit

---

## Requisitos atendidos
- CRUD de Produtos (visível/invisível) e Promoções
- Promoções por produto com dia da semana e faixa de horário
- Cardápio consolidado com aplicação de promoção ativa por produto
- Validação de horários no formato `HH:mm`, passo de 15 minutos e duração mínima de 15 minutos
- SQL puro nas operações (sem query builder do ORM)

---

## Pré-requisitos
- Node 18+
- PostgreSQL 14+

---

## Instalação e Execução
1. Clone o repositório:
```bash
git clone <url-do-repositorio>
```
2. Copie o arquivo `.env.example` para `.env` e ajuste as variáveis:
```
PORT=3000
DATABASE_URL=postgresql://<USUARIO>:<SENHA>@<HOST>:<PORT>/<DBNAME>?schema=public
```
3. Instale as dependências:
```
npm install
```
4. Rode as migrations e gere o client do Prisma:
```
npm run migrate
npm run generate
```
5. Popule o banco com dados de exemplo:
```
npm run seed
```
6. Inicie o servidor de desenvolvimento:
```
npm run dev
```

### Nota sobre a PORT
- Para alterar a porta da API, edite o arquivo `.env` e ajuste a variável `PORT`.
-Há um arquivo `api.http` com exemplos de requisições para testar localmente. Está configurado para usar `http://localhost:3000`. Se você mudar a `PORT`, atualize o `api.http` para refletir a nova URL.

---

## Endpoints principais
- Healthcheck: `GET /healthcheck`
- Produtos:
  - `GET /api/produtos`
  - `POST /api/produtos` (campos: nome, preco, categoria, visibilidade, horario_inicio, horario_fim)
  - `PUT /api/produtos/:id`
  - `DELETE /api/produtos/:id`
  - `GET /api/produtos/disponiveis` (filtro por visibilidade + faixa horária)
- Promoções:
  - `GET /api/promos`
  - `POST /api/promos` (campos: descricao, preco, visibilidade, dia_semana["Seg", "Ter"...], horario_inicio, horario_fim, produto_id)
  - `PUT /api/promos/:id`
  - `DELETE /api/promos/:id`
  - `GET /api/promos/disponiveis` (filtro por dia da semana + faixa horária)
- Cardápio consolidado:
  - `GET /api/cardapio` (aplica a promoção ativa do produto, quando houver)

---

## Decisões e trade-offs
- SQL puro: as consultas são construídas com `prisma.$queryRaw`/`$executeRaw` parametrizados, evitando injeção e sem uso de query builder.
- Horários como `timestamp` base 1970-01-01: simplifica comparações por `::time`. A aplicação trata entrada/saída como `HH:mm`.
- Promoções vinculadas a produto (`produto_id`): garante que a aplicação de preço promocional seja determinística no cardápio.
- Cardápio consolidado usa `LATERAL JOIN` para selecionar a promoção ativa mais barata por produto.

---

## Testes (sugestão)
- Unitários para utilitários de data (formatação, validações de HH:mm, passo de 15 e duração mínima)
- Eu utilizei o REST Client do VSCode para testar as rotas.

---

## Desafios e problemas encontrados
- **Tipagem com TypeScript**: foi meu primeiro projeto utilizando TypeScript, e embora tenha me tomado bastante tempo para aprender e colocar em prática, no fim foi incrível adicionar tantos tratamentos de erros e validações!
- **Vínculo Promo → Produto**: meu schema inicial não possuía `produto_id`. Foi preciso criar uma nova migration (FK + CASCADE) e fazer ajustes em tipos/validators e CRUD para ligar os pontos.
- **Consistência schema ↔ migrations**: enfrentei dificuldades em alinhar os dados do schema com as migrations e seeds.
- **Validações de horário**: padronização `HH:mm`, passo de 15 minutos e duração mínima (create/update) para produtos e promoções foram grandes desafios de implementação.
- **Segurança**: com este projeto aprendi bastante sobre middlewares de segurança, rate limit e validações, pensando em criar APIs com possibilidade de escalabilidade.

---

## Erros comuns (troubleshooting)
- **Falha ao conectar no banco**: verifique `DATABASE_URL` no `.env` (host, porta, usuário, senha, database). Confirme que o Postgres está rodando e acessível.
- **Migrations não aplicadas**: rode `npm run migrate` (e `npm run generate`). Se o schema mudou, re-aplique migrations e rode `npm run seed`.
- **Seed falhando por FK**: após adicionar `produto_id` em `Promo`, é necessário truncar e semear `Produto` antes de `Promo` (já feito no script). Se alterou manualmente, garanta a ordem e que os `produto_id` existem.
- **PORT em uso**: altere `PORT` no `.env` para uma porta livre e atualize `api.http`.
- **HTTP 429 Too Many Requests**: o rate limit está ativo em `/api/*`. Aguarde a janela de 15 min ou reduza a cadência das requisições.
- **Validação de horários**: use `HH:mm` e minutos em múltiplos de 15 (00, 15, 30, 45). A duração mínima é 15 min.

---

## Arquitetura (diagrama)

Goomer Menu API
├── .env.example
├── README.md
├── api.http
├── dist
├── node_modules
├── package-lock.json
├── package.json
├── prisma
│   ├── migrations
│   ├── schema.prisma
│   └── seed.ts
├── prisma.config.ts
├── src
│   ├── controllers
│   │   ├── cardapioController.ts
│   │   ├── produtoController.ts
│   │   └── promoController.ts
│   ├── db
│   │   └── db.ts
│   ├── middlewares
│   │   ├── errorHandler.ts
│   │   ├── requestLogger.ts
│   │   ├── security.ts
│   │   └── validation
│   │       ├── produtoValidators.ts
│   │       ├── promoValidators.ts
│   │       └── validate.ts
│   ├── routes
│   │   ├── cardapioRoutes.ts
│   │   ├── produtoRoutes.ts
│   │   └── promoRoutes.ts
│   ├── server.ts
│   ├── types
│   │   ├── produto.ts
│   │   └── promo.ts
│   └── utils
│       ├── dateUtils.ts
│       └── index.ts
├── tsconfig.json
└── tsup.config.ts

---

## Próximos possíveis passos (melhorias)
- Adicionar `CHECK`/`ENUM` de categorias no Postgres
- Docker Compose (API + PostgreSQL)
- Testes automatizados

---

## Dedicatória

Este projeto foi criado com **carinho, dedicação e muito aprendizado!** 💜

*Desenvolvido por **Isis Siqueira** - em mais um passo na jornada de crescimento e descobertas desta "jovem aprendiz" (de 40 anos).*