import { prisma } from "../src/db/db.js";

// Executa o seed com exemplos de produtos e promoções
async function main() {

  await prisma.$executeRaw`TRUNCATE TABLE "Produto" RESTART IDENTITY CASCADE;`

  await prisma.$executeRaw`
    INSERT INTO "Produto" (nome, preco, categoria, visibilidade, horario_inicio, horario_fim, "createdAt", "updatedAt")
    VALUES
      ('Macarronada Gostosa', 29.50, 'Pratos principais', true, '1970-01-01T18:00:00.000Z', '1970-01-01T22:00:00.000Z', NOW(), NOW()),
      ('Prato Feito Delícia', 25.90, 'Pratos principais', true, '1970-01-01T11:00:00.000Z', '1970-01-01T15:00:00.000Z', NOW(), NOW()),
      ('Prato Executivo', 29.50, 'Pratos principais', false, '1970-01-01T11:00:00.000Z', '1970-01-01T15:00:00.000Z', NOW(), NOW()),
      ('Menu Infantil', 19.90, 'Pratos principais', true, '1970-01-01T11:00:00.000Z', '1970-01-01T18:00:00.000Z', NOW(), NOW()),
      ('Suco Saboroso', 9.50, 'Bebidas', true, '1970-01-01T08:00:00.000Z', '1970-01-01T23:00:00.000Z', NOW(), NOW()),
      ('Vinho na Taça', 11.00, 'Bebidas', true, '1970-01-01T08:00:00.000Z', '1970-01-01T23:00:00.000Z', NOW(), NOW()),
      ('Sanduiche Fantástico', 14.90, 'Entradas', true, '1970-01-01T08:00:00.000Z', '1970-01-01T22:00:00.000Z', NOW(), NOW()),
      ('Cerveja', 14.00, 'Bebidas', true, '1970-01-01T08:00:00.000Z', '1970-01-01T23:00:00.000Z', NOW(), NOW()),
      ('Docinho Incrível', 9.00, 'Sobremesas', true, '1970-01-01T08:00:00.000Z', '1970-01-01T22:00:00.000Z', NOW(), NOW()),
      ('Buffet Café Colonial', 45.00, 'Pratos principais', true, '1970-01-01T08:00:00.000Z', '1970-01-01T11:00:00.000Z', NOW(), NOW());
  `;

  await prisma.$executeRaw`TRUNCATE TABLE "Promo" RESTART IDENTITY CASCADE;`

  await prisma.$executeRaw`
    INSERT INTO "Promo" (descricao, preco, visibilidade, dia_semana, horario_inicio, horario_fim, produto_id, "createdAt", "updatedAt")
    VALUES
      ('Vale Night do Casal: ao pedir 2 Macarronadas Gostosas, ganhe 2 Vinhos na Taça!', 59.00, true, '{wednesday}', '1970-01-01 18:00:00'::timestamp, '1970-01-01 22:00:00'::timestamp, 1, NOW(), NOW()),
      ('Happy Hour: Cerveja em Dobro nas quintas e sextas!', 14.00, true, '{thursday,friday}', '1970-01-01 18:00:00'::timestamp, '1970-01-01 20:00:00'::timestamp, 8, NOW(), NOW()),
      ('Lanchinho Supimpa: Sanduíche Fantástico + Suco Saboroso', 19.90, true, '{monday, tuesday, wednesday, thursday, friday}', '1970-01-01 15:00:00'::timestamp, '1970-01-01 18:00:00'::timestamp, 7, NOW(), NOW()),
      ('Buffet Especial de Domingo: pra quem gosta de café à tarde', 59.90, true, '{sunday}', '1970-01-01 14:00:00'::timestamp, '1970-01-01 19:00:00'::timestamp, 10, NOW(), NOW()),
      ('Combinho Infantil: Menu Infantil + Suco Saboroso', 15.00, false, '{monday, tuesday, wednesday, thursday, friday}', '1970-01-01 11:00:00'::timestamp, '1970-01-01 15:00:00'::timestamp, 4, NOW(), NOW());
  `;

}

main()
  .then(() => {
    console.log("Banco de dados populado com dados de exemplo!")
    prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
