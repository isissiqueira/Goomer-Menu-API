// src/server.ts
import express from "express";
import dotenv from "dotenv";

// src/db/db.ts
import { PrismaClient } from "@prisma/client";
var prisma = new PrismaClient();

// src/server.ts
import cors from "cors";

// src/middlewares/errorHandler.ts
import "express";
var errorHandler = (err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: "Erro interno do servidor",
    message: process.env.NODE_ENV === "development" ? err.message : void 0
  });
};
var notFoundHandler = (req, res) => {
  res.status(404).json({
    error: "Rota n\xE3o encontrada",
    path: req.path,
    method: req.method
  });
};

// src/middlewares/requestLogger.ts
import "express";
var requestLogger = (req, res, next) => {
  console.log(`${(/* @__PURE__ */ new Date()).toISOString()} - ${req.method} ${req.path}`);
  next();
};

// src/middlewares/security.ts
import helmet from "helmet";
import rateLimit from "express-rate-limit";
var securityMiddleware = [
  helmet(),
  rateLimit({
    windowMs: 15 * 60 * 1e3,
    // 15 minutos
    max: 100
    // limite de 100 requisições por janela
  })
];

// src/routes/produtoRoutes.ts
import { Router } from "express";

// src/controllers/produtoController.ts
import "express";

// src/utils/dateUtils.ts
function formatarParaBanco(horario) {
  if (!horario) return "00:00:00";
  if (typeof horario === "string" && /^\d{2}:\d{2}$/.test(horario)) {
    return `${horario}:00`;
  }
  if (typeof horario === "string" && /^\d{2}:\d{2}:\d{2}$/.test(horario)) {
    return horario;
  }
  if (horario instanceof Date) {
    return horario.toTimeString().slice(0, 8);
  }
  try {
    const date = new Date(horario);
    if (!isNaN(date.getTime())) {
      return date.toTimeString().slice(0, 8);
    }
  } catch (e) {
    console.error("Erro ao formatar hor\xE1rio:", e);
  }
  return "00:00:00";
}
function formatarParaExibicao(horario) {
  if (!horario) return "00:00";
  if (typeof horario === "string" && /^\d{2}:\d{2}$/.test(horario)) {
    return horario;
  }
  if (typeof horario === "string" && /^\d{2}:\d{2}:\d{2}/.test(horario)) {
    return horario.substring(0, 5);
  }
  if (horario instanceof Date) {
    return horario.toTimeString().slice(0, 5);
  }
  if (typeof horario === "object" && horario !== null) {
    const timeStr = String(horario);
    const match = timeStr.match(/(\d{2}:\d{2})(:\d{2})?/);
    return match && match[1] || "00:00";
  }
  return "00:00";
}
function validarFormatoHora(timeString) {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(timeString);
}
function horaMinutoParaMinutos(horaMinuto) {
  const [hora, minuto] = horaMinuto.split(":").map(Number);
  if (hora === void 0 || minuto === void 0) return 0;
  return hora * 60 + minuto;
}
function minutosMultiploDeQuinze(horaMinuto) {
  if (!validarFormatoHora(horaMinuto)) return false;
  const minuto = Number(horaMinuto.split(":")[1]);
  return minuto % 15 === 0;
}
function formatarDiasSemana(days, lang = "pt") {
  if (!days || days.length === 0) return "";
  const daysMap = {
    monday: { pt: "Seg", en: "Mon" },
    tuesday: { pt: "Ter", en: "Tue" },
    wednesday: { pt: "Qua", en: "Wed" },
    thursday: { pt: "Qui", en: "Thu" },
    friday: { pt: "Sex", en: "Fri" },
    saturday: { pt: "S\xE1b", en: "Sat" },
    sunday: { pt: "Dom", en: "Sun" }
  };
  return days.map((d) => daysMap[d.toLowerCase()]?.[lang] || d).join(", ");
}
var ptAbrevToEn = {
  dom: "sunday",
  seg: "monday",
  ter: "tuesday",
  qua: "wednesday",
  qui: "thursday",
  sex: "friday",
  s\u00E1b: "saturday"
};
function converterDiasPtParaEnglish(dias) {
  if (!Array.isArray(dias)) return [];
  return dias.map((d) => d?.toLowerCase?.().trim()).map((d) => ptAbrevToEn[d] ?? d).filter(Boolean);
}

// src/controllers/produtoController.ts
var listarProdutos = async (req, res) => {
  try {
    const produtos = await prisma.$queryRaw`SELECT * FROM "Produto" ORDER BY id ASC;`;
    const produtosFormatados = produtos.map((produto) => ({
      ...produto,
      horario_inicio: formatarParaExibicao(produto.horario_inicio),
      horario_fim: formatarParaExibicao(produto.horario_fim)
    }));
    res.status(200).json(produtosFormatados);
  } catch (error) {
    console.error("Erro ao listar todos os produtos:", error);
    res.status(500).json({
      error: "Erro ao encontrar produtos",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};
var criarProduto = async (req, res) => {
  try {
    console.log("Dados recebidos:", req.body);
    const { nome, preco, categoria, visibilidade, horario_inicio, horario_fim } = req.body;
    if (!validarFormatoHora(horario_inicio) || !validarFormatoHora(horario_fim)) {
      res.status(400).json({ error: "Formato de hor\xE1rio inv\xE1lido. Use o formato HH:MM" });
      return;
    }
    if (!minutosMultiploDeQuinze(horario_inicio) || !minutosMultiploDeQuinze(horario_fim)) {
      res.status(400).json({ error: "Os minutos devem ser m\xFAltiplos de 15 (00, 15, 30, 45)" });
      return;
    }
    const inicioMin = horaMinutoParaMinutos(horario_inicio);
    const fimMin = horaMinutoParaMinutos(horario_fim);
    if (fimMin - inicioMin < 15) {
      res.status(400).json({ error: "O intervalo de disponibilidade deve ser de no m\xEDnimo 15 minutos" });
      return;
    }
    const tsInicio = `1970-01-01 ${formatarParaBanco(horario_inicio)}`;
    const tsFim = `1970-01-01 ${formatarParaBanco(horario_fim)}`;
    const [novo] = await prisma.$queryRaw`
      INSERT INTO "Produto"
        (nome, preco, categoria, visibilidade, horario_inicio, horario_fim, "createdAt", "updatedAt")
      VALUES (${nome}, ${preco}, ${categoria}, ${visibilidade}, ${tsInicio}::timestamp, ${tsFim}::timestamp, NOW(), NOW())
      RETURNING *;
    `;
    if (!novo) {
      res.status(400).json({ error: "Erro ao inserir novo produto no menu" });
      return;
    }
    res.status(201).json({
      ...novo,
      horario_inicio: formatarParaExibicao(novo.horario_inicio),
      horario_fim: formatarParaExibicao(novo.horario_fim)
    });
  } catch (error) {
    console.error("Erro ao criar produto:", error);
    res.status(500).json({
      error: "Erro ao inserir novo produto no menu",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};
var atualizarProduto = async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, preco, categoria, visibilidade, horario_inicio, horario_fim } = req.body;
    const horarioInicioFormatado = horario_inicio ? `1970-01-01 ${formatarParaBanco(horario_inicio)}` : void 0;
    const horarioFimFormatado = horario_fim ? `1970-01-01 ${formatarParaBanco(horario_fim)}` : void 0;
    if (horario_inicio && !validarFormatoHora(horario_inicio)) {
      res.status(400).json({ error: "Hor\xE1rio de in\xEDcio inv\xE1lido (HH:MM)" });
      return;
    }
    if (horario_fim && !validarFormatoHora(horario_fim)) {
      res.status(400).json({ error: "Hor\xE1rio de fim inv\xE1lido (HH:MM)" });
      return;
    }
    if (horario_inicio && !minutosMultiploDeQuinze(horario_inicio) || horario_fim && !minutosMultiploDeQuinze(horario_fim)) {
      res.status(400).json({ error: "Os minutos devem ser m\xFAltiplos de 15 (00, 15, 30, 45)" });
      return;
    }
    if (horario_inicio || horario_fim) {
      let inicio = horario_inicio;
      let fim = horario_fim;
      if (!inicio || !fim) {
        const [atual] = await prisma.$queryRaw`SELECT horario_inicio, horario_fim FROM "Produto" WHERE id = ${parseInt(id)} LIMIT 1;`;
        if (!atual) {
          res.status(404).json({ error: "Produto n\xE3o encontrado para validar hor\xE1rios" });
          return;
        }
        const inicioAtual = formatarParaExibicao(atual.horario_inicio);
        const fimAtual = formatarParaExibicao(atual.horario_fim);
        inicio = inicio ?? inicioAtual;
        fim = fim ?? fimAtual;
      }
      const inicioMin = horaMinutoParaMinutos(inicio);
      const fimMin = horaMinutoParaMinutos(fim);
      if (fimMin - inicioMin < 15) {
        res.status(400).json({ error: "O intervalo de disponibilidade deve ser de no m\xEDnimo 15 minutos" });
        return;
      }
    }
    const [produtoAtualizado] = await prisma.$queryRaw`
      UPDATE "Produto" 
      SET
        nome = COALESCE(${nome}, nome), 
        preco = COALESCE(${preco}, preco),
        categoria = COALESCE(${categoria}, categoria),
        visibilidade = COALESCE(${visibilidade}, visibilidade),
        horario_inicio = COALESCE(${horarioInicioFormatado}::timestamp, horario_inicio),
        horario_fim = COALESCE(${horarioFimFormatado}::timestamp, horario_fim),
        "updatedAt" = NOW()
      WHERE id = ${parseInt(id)}
      RETURNING *;
    `;
    if (!produtoAtualizado) {
      res.status(404).json({ error: "N\xE3o foi poss\xEDvel encontrar o produto." });
      return;
    }
    res.status(200).json({
      ...produtoAtualizado,
      horario_inicio: formatarParaExibicao(produtoAtualizado.horario_inicio),
      horario_fim: formatarParaExibicao(produtoAtualizado.horario_fim)
    });
  } catch (error) {
    console.error("Erro ao atualizar produto:", error);
    res.status(500).json({
      error: "Erro ao atualizar produto",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};
var excluirProduto = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: "N\xFAmero do produto \xE9 obrigat\xF3rio" });
    }
    const produtoId = parseInt(id);
    if (isNaN(produtoId)) {
      return res.status(400).json({ error: "N\xFAmero do produto inv\xE1lido" });
    }
    await prisma.$executeRaw`DELETE FROM "Produto" WHERE id = ${produtoId}`;
    res.status(200).json({ message: "Produto deletado do Menu!" });
  } catch (error) {
    console.error("Erro ao deletar produto:", error);
    res.status(500).json({
      error: "Erro ao deletar produto",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};
var listarDisponiveis = async (req, res) => {
  try {
    const agora = /* @__PURE__ */ new Date();
    const horaAtual = agora.toTimeString().split(" ")[0];
    const disponiveis = await prisma.$queryRaw`
      SELECT id, nome, preco, categoria, visibilidade, horario_inicio, horario_fim
      FROM "Produto"
      WHERE visibilidade = true
      AND horario_inicio::time <= ${horaAtual}::time
      AND horario_fim::time >= ${horaAtual}::time
      ORDER BY categoria ASC;
    `;
    const produtosFormatados = disponiveis.map((produto) => ({
      ...produto,
      horario_inicio: formatarParaExibicao(produto.horario_inicio),
      horario_fim: formatarParaExibicao(produto.horario_fim)
    }));
    res.json(produtosFormatados);
  } catch (error) {
    console.error("Erro ao listar produtos dispon\xEDveis:", error);
    res.status(500).json({
      error: "Erro ao listar os produtos dispon\xEDveis",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};

// src/middlewares/validation/produtoValidators.ts
import { body } from "express-validator";
var criarProdutoValidator = [
  body("nome").notEmpty().withMessage("Nome \xE9 obrigat\xF3rio"),
  body("preco").isFloat({ min: 0 }).withMessage('Pre\xE7o deve ser um n\xFAmero positivo, como "15.99"'),
  body("categoria").notEmpty().withMessage("Categoria \xE9 obrigat\xF3ria"),
  body("visibilidade").isBoolean().withMessage("Visibilidade deve ser true ou false"),
  body("horario_inicio").matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('Hor\xE1rio de in\xEDcio deve ter formato "HH:MM"'),
  body("horario_fim").matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('Hor\xE1rio de fim deve ter formato "HH:MM"')
];
var atualizarProdutoValidator = [
  body("nome").optional().isString().notEmpty().withMessage("Nome deve ser uma string n\xE3o vazia"),
  body("preco").optional().isFloat({ min: 0 }).withMessage("Pre\xE7o deve ser um n\xFAmero positivo"),
  body("categoria").optional().isString().notEmpty().withMessage("Categoria deve ser uma string n\xE3o vazia"),
  body("visibilidade").optional().isBoolean().withMessage("Visibilidade deve ser true ou false"),
  body("horario_inicio").optional().matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('Hor\xE1rio de in\xEDcio deve ter formato "HH:MM"'),
  body("horario_fim").optional().matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('Hor\xE1rio de fim deve ter formato "HH:MM"')
];

// src/middlewares/validation/validate.ts
import { validationResult } from "express-validator";
import "express";
var validate = (validations) => {
  return async (req, res, next) => {
    await Promise.all(validations.map((validation) => validation.run(req)));
    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }
    return res.status(400).json({ errors: errors.array() });
  };
};

// src/routes/produtoRoutes.ts
var router = Router();
router.get("/", listarProdutos);
router.post("/", validate(criarProdutoValidator), criarProduto);
router.put("/:id", validate(atualizarProdutoValidator), atualizarProduto);
router.delete("/:id", excluirProduto);
router.get("/disponiveis", listarDisponiveis);
var produtoRoutes_default = router;

// src/routes/promoRoutes.ts
import { Router as Router2 } from "express";

// src/controllers/promoController.ts
import "express";
var listarPromos = async (req, res) => {
  try {
    const promos = await prisma.$queryRaw`SELECT * FROM "Promo" ORDER BY id ASC;`;
    const promosFormatadas = promos.map((promo) => ({
      ...promo,
      dia_semana_exibicao: formatarDiasSemana(promo.dia_semana, "pt"),
      horario_inicio: formatarParaExibicao(promo.horario_inicio),
      horario_fim: formatarParaExibicao(promo.horario_fim)
    }));
    res.status(200).json(promosFormatadas);
  } catch (error) {
    console.error("Erro ao listar as promo\xE7\xF5es:", error);
    res.status(500).json({
      error: "Erro ao encontrar promo\xE7\xF5es",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};
var criarPromo = async (req, res) => {
  try {
    console.log("Dados recebidos:", req.body);
    const { descricao, preco, visibilidade, dia_semana, horario_inicio, horario_fim, produto_id } = req.body;
    if (!validarFormatoHora(horario_inicio) || !validarFormatoHora(horario_fim)) {
      res.status(400).json({ error: "Formato de hor\xE1rio inv\xE1lido. Use o formato HH:MM" });
      return;
    }
    if (!minutosMultiploDeQuinze(horario_inicio) || !minutosMultiploDeQuinze(horario_fim)) {
      res.status(400).json({ error: "Os minutos devem ser m\xFAltiplos de 15 (00, 15, 30, 45)" });
      return;
    }
    const diasEnglish = converterDiasPtParaEnglish(dia_semana);
    const inicioMin = horaMinutoParaMinutos(horario_inicio);
    const fimMin = horaMinutoParaMinutos(horario_fim);
    const difMinutos = fimMin - inicioMin;
    if (difMinutos < 15) {
      res.status(400).json({ error: "A promo\xE7\xE3o deve durar no m\xEDnimo 15 minutos" });
      return;
    }
    const tsInicio = `1970-01-01 ${formatarParaBanco(horario_inicio)}`;
    const tsFim = `1970-01-01 ${formatarParaBanco(horario_fim)}`;
    const [nova] = await prisma.$queryRaw`
      INSERT INTO "Promo"
        (descricao, preco, visibilidade, dia_semana, horario_inicio, horario_fim, produto_id, "createdAt", "updatedAt")
      VALUES (${descricao}, ${preco}, ${visibilidade}, ${diasEnglish}::text[], ${tsInicio}::timestamp, ${tsFim}::timestamp, ${produto_id}, NOW(), NOW())
      RETURNING *;
    `;
    if (!nova) {
      res.status(500).json({ error: "Erro ao inserir nova promo\xE7\xE3o no menu" });
      return;
    }
    res.status(201).json({
      ...nova,
      dia_semana_exibicao: formatarDiasSemana(nova.dia_semana, "pt"),
      horario_inicio: formatarParaExibicao(nova.horario_inicio),
      horario_fim: formatarParaExibicao(nova.horario_fim)
    });
  } catch (error) {
    console.error("Erro ao criar promo\xE7\xE3o:", error);
    res.status(500).json({
      error: "Erro ao inserir nova promo\xE7\xE3o no menu",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};
var atualizarPromo = async (req, res) => {
  try {
    const { id } = req.params;
    const { descricao, preco, visibilidade, dia_semana, horario_inicio, horario_fim, produto_id } = req.body;
    const horarioInicioFormatado = horario_inicio ? `1970-01-01 ${formatarParaBanco(horario_inicio)}` : void 0;
    const horarioFimFormatado = horario_fim ? `1970-01-01 ${formatarParaBanco(horario_fim)}` : void 0;
    const diasEnglish = Array.isArray(dia_semana) ? converterDiasPtParaEnglish(dia_semana) : void 0;
    if (horario_inicio && !validarFormatoHora(horario_inicio)) {
      res.status(400).json({ error: "Hor\xE1rio de in\xEDcio inv\xE1lido (HH:MM)" });
      return;
    }
    if (horario_fim && !validarFormatoHora(horario_fim)) {
      res.status(400).json({ error: "Hor\xE1rio de fim inv\xE1lido (HH:MM)" });
      return;
    }
    if (horario_inicio && !minutosMultiploDeQuinze(horario_inicio) || horario_fim && !minutosMultiploDeQuinze(horario_fim)) {
      res.status(400).json({ error: "Os minutos devem ser m\xFAltiplos de 15 (00, 15, 30, 45)" });
      return;
    }
    if (horario_inicio || horario_fim) {
      let inicio = horario_inicio;
      let fim = horario_fim;
      if (!inicio || !fim) {
        const [atual] = await prisma.$queryRaw`SELECT horario_inicio, horario_fim FROM "Promo" WHERE id = ${parseInt(id)} LIMIT 1;`;
        if (!atual) {
          res.status(404).json({ error: "Promo\xE7\xE3o n\xE3o encontrada para validar hor\xE1rios" });
          return;
        }
        const inicioAtual = formatarParaExibicao(atual.horario_inicio);
        const fimAtual = formatarParaExibicao(atual.horario_fim);
        inicio = inicio ?? inicioAtual;
        fim = fim ?? fimAtual;
      }
      const inicioMin = horaMinutoParaMinutos(inicio);
      const fimMin = horaMinutoParaMinutos(fim);
      if (fimMin - inicioMin < 15) {
        res.status(400).json({ error: "A promo\xE7\xE3o deve durar no m\xEDnimo 15 minutos" });
        return;
      }
    }
    const [atualizada] = await prisma.$queryRaw`
      UPDATE "Promo" 
      SET
        descricao = COALESCE(${descricao}, descricao), 
        preco = COALESCE(${preco}, preco),
        visibilidade = COALESCE(${visibilidade}, visibilidade),
        dia_semana = COALESCE(${diasEnglish}::text[], dia_semana),
        horario_inicio = COALESCE(${horarioInicioFormatado}::timestamp, horario_inicio),
        horario_fim = COALESCE(${horarioFimFormatado}::timestamp, horario_fim),
        produto_id = COALESCE(${produto_id}, produto_id),
        "updatedAt" = NOW()
      WHERE id = ${parseInt(id)}
      RETURNING *;
    `;
    if (!atualizada) {
      res.status(404).json({ error: "N\xE3o foi poss\xEDvel encontrar esta promo\xE7\xE3o." });
      return;
    }
    res.status(200).json({
      ...atualizada,
      dia_semana_exibicao: formatarDiasSemana(atualizada.dia_semana, "pt"),
      horario_inicio: formatarParaExibicao(atualizada.horario_inicio),
      horario_fim: formatarParaExibicao(atualizada.horario_fim)
    });
  } catch (error) {
    console.error("Erro ao atualizar promo\xE7\xE3o:", error);
    res.status(500).json({
      error: "Erro ao atualizar promo\xE7\xE3o",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};
var excluirPromo = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: "N\xFAmero da promo\xE7\xE3o \xE9 obrigat\xF3rio" });
    }
    const promoId = parseInt(id);
    if (isNaN(promoId)) {
      return res.status(400).json({ error: "N\xFAmero da promo\xE7\xE3o inv\xE1lido" });
    }
    await prisma.$executeRaw`DELETE FROM "Promo" WHERE id = ${promoId}`;
    res.status(200).json({ message: "Promo\xE7\xE3o exclu\xEDda do Menu!" });
  } catch (error) {
    console.error("Erro ao excluir promo\xE7\xE3o:", error);
    res.status(500).json({
      error: "Erro ao excluir promo\xE7\xE3o",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};
var listarPromoDisponiveis = async (req, res) => {
  try {
    const agora = /* @__PURE__ */ new Date();
    const horaAtual = agora.toTimeString().split(" ")[0];
    const diaSemanaNomes = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const diaAtual = diaSemanaNomes[agora.getDay()];
    const disponiveis = await prisma.$queryRaw`
      SELECT id, descricao, preco, visibilidade, dia_semana, horario_inicio, horario_fim, produto_id
      FROM "Promo"
      WHERE visibilidade = true
      AND ${diaAtual} = ANY(dia_semana)
      AND horario_inicio::time <= ${horaAtual}::time
      AND horario_fim::time >= ${horaAtual}::time
      ORDER BY descricao ASC;
    `;
    const promosFormatadas = disponiveis.map((promo) => ({
      ...promo,
      dia_semana_exibicao: formatarDiasSemana(promo.dia_semana, "pt"),
      horario_inicio: formatarParaExibicao(promo.horario_inicio),
      horario_fim: formatarParaExibicao(promo.horario_fim)
    }));
    res.json(promosFormatadas);
  } catch (error) {
    console.error("Erro ao listar promo\xE7\xF5es dispon\xEDveis:", error);
    res.status(500).json({
      error: "Erro ao listar as promo\xE7\xF5es dispon\xEDveis",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};

// src/middlewares/validation/promoValidators.ts
import { body as body2 } from "express-validator";
var criarPromoValidator = [
  body2("descricao").notEmpty().withMessage("Descri\xE7\xE3o \xE9 obrigat\xF3ria"),
  body2("preco").isFloat({ min: 0 }).withMessage('Pre\xE7o deve ser um n\xFAmero positivo, como "15.99"'),
  body2("visibilidade").isBoolean().withMessage("Visibilidade deve ser true ou false"),
  body2("dia_semana").isArray({ min: 1 }).withMessage("Dia da semana deve conter pelo menos um dia"),
  body2("dia_semana.*").isString().withMessage('Cada dia da semana deve ser escrito entre aspas. Ex: "Seg", "Ter", etc.'),
  body2("horario_inicio").matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('Hor\xE1rio de in\xEDcio deve ter formato "HH:MM"'),
  body2("horario_fim").matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('Hor\xE1rio de fim deve ter formato "HH:MM"'),
  body2("produto_id").isInt({ min: 1 }).withMessage("produto_id \xE9 obrigat\xF3rio e deve ser um inteiro positivo")
];
var atualizarPromoValidator = [
  body2("descricao").optional().isString().notEmpty().withMessage("Descri\xE7\xE3o deve ser uma string n\xE3o vazia"),
  body2("preco").optional().isFloat({ min: 0 }).withMessage("Pre\xE7o deve ser um n\xFAmero positivo"),
  body2("visibilidade").optional().isBoolean().withMessage("Visibilidade deve ser true ou false"),
  body2("dia_semana").optional().isArray({ min: 1 }).withMessage("Dia da semana deve conter pelo menos um dia"),
  body2("dia_semana.*").optional().isString().withMessage('Cada dia da semana deve ser escrito entre aspas. Ex: "Seg", "Ter", etc.'),
  body2("horario_inicio").optional().matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('Hor\xE1rio de in\xEDcio deve ter formato "HH:MM"'),
  body2("horario_fim").optional().matches(/^([01]\d|2[0-3]):([0-5]\d)$/).withMessage('Hor\xE1rio de fim deve ter formato "HH:MM"'),
  body2("produto_id").optional().isInt({ min: 1 }).withMessage("produto_id deve ser um inteiro positivo")
];

// src/routes/promoRoutes.ts
var router2 = Router2();
router2.get("/", listarPromos);
router2.post("/", validate(criarPromoValidator), criarPromo);
router2.put("/:id", validate(atualizarPromoValidator), atualizarPromo);
router2.delete("/:id", excluirPromo);
router2.get("/disponiveis", listarPromoDisponiveis);
var promoRoutes_default = router2;

// src/routes/cardapioRoutes.ts
import { Router as Router3 } from "express";

// src/controllers/cardapioController.ts
import "express";
var getCardapio = async (req, res) => {
  try {
    const agora = /* @__PURE__ */ new Date();
    const horaAtual = agora.toTimeString().split(" ")[0];
    const diaSemanaNomes = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const diaAtual = diaSemanaNomes[agora.getDay()];
    const rows = await prisma.$queryRaw`
      SELECT 
        prd.id,
        prd.nome,
        prd.categoria,
        prd.visibilidade,
        prd.preco,
        prd.horario_inicio,
        prd.horario_fim,
        promo_sel.id AS promo_id,
        promo_sel.descricao AS promo_descricao,
        promo_sel.preco AS promo_preco
      FROM "Produto" prd
      LEFT JOIN LATERAL (
        SELECT p.*
        FROM "Promo" p
        WHERE p.produto_id = prd.id
          AND p.visibilidade = true
          AND ${diaAtual} = ANY(p.dia_semana)
          AND p.horario_inicio::time <= ${horaAtual}::time
          AND p.horario_fim::time >= ${horaAtual}::time
        ORDER BY p.preco ASC
        LIMIT 1
      ) AS promo_sel ON true
      WHERE prd.visibilidade = true
        AND prd.horario_inicio::time <= ${horaAtual}::time
        AND prd.horario_fim::time >= ${horaAtual}::time
      ORDER BY prd.categoria ASC, prd.nome ASC;
    `;
    const mapa = {};
    for (const r of rows) {
      const cat = r.categoria;
      if (!mapa[cat]) mapa[cat] = [];
      mapa[cat].push({
        id: r.id,
        nome: r.nome,
        visibilidade: r.visibilidade,
        preco_original: r.preco,
        preco_final: r.promo_preco ?? r.preco,
        promocao_aplicada: r.promo_id ? { id: r.promo_id, descricao: r.promo_descricao, preco: r.promo_preco } : null,
        horario_inicio: formatarParaExibicao(r.horario_inicio),
        horario_fim: formatarParaExibicao(r.horario_fim)
      });
    }
    const resposta = Object.keys(mapa).map((categoria) => ({
      categoria,
      produtos: mapa[categoria]
    }));
    res.status(200).json(resposta);
  } catch (error) {
    console.error("Erro ao montar card\xE1pio:", error);
    res.status(500).json({
      error: "Erro ao montar o card\xE1pio",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};

// src/routes/cardapioRoutes.ts
var router3 = Router3();
router3.get("/", getCardapio);
var cardapioRoutes_default = router3;

// src/server.ts
var app = express();
var PORT = process.env.PORT || 3e3;
dotenv.config();
var corsOptions = {
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true
};
app.use(cors(corsOptions));
console.log("DATABASE_URL:", process.env.DATABASE_URL);
app.use(express.json());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
securityMiddleware.forEach((middleware) => app.use(middleware));
app.use(requestLogger);
app.get("/", (req, res) => {
  res.json({ message: "Goomer Menu API est\xE1 funcionando!" });
});
app.get("/healthcheck", (req, res) => {
  try {
    res.status(200).send("OK");
  } catch (error) {
    res.status(500).send("Erro no servidor");
  }
});
app.use("/api/produtos", produtoRoutes_default);
app.use("/api/promos", promoRoutes_default);
app.use("/api/cardapio", cardapioRoutes_default);
app.use(notFoundHandler);
app.use(errorHandler);
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
//# sourceMappingURL=server.js.map