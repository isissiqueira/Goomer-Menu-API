import { prisma } from "../db/db.js";
import { type Request, type Response } from "express";
import { type Promo, type PromoInput } from "../types/promo.js"
import {
    formatarParaBanco,
    formatarParaExibicao,
    validarFormatoHora,
    horaMinutoParaMinutos,
    converterDiasPtParaEnglish,
    formatarDiasSemana,
    minutosMultiploDeQuinze
} from "../utils/index.js";

// GET - Listar todas as promoções, visíveis ou não
export const listarPromos = async (req: Request, res: Response): Promise<void> => {
  try {
    const promos = await prisma.$queryRaw<Promo[]>`SELECT * FROM "Promo" ORDER BY id ASC;`;
    
    // Formatar os dias da semana e horários para exibição
    const promosFormatadas = promos.map((promo: PromoInput) => ({
      ...promo,
      dia_semana_exibicao: formatarDiasSemana(promo.dia_semana, "pt"),
      horario_inicio: formatarParaExibicao(promo.horario_inicio),
      horario_fim: formatarParaExibicao(promo.horario_fim)
    }));

    res.status(200).json(promosFormatadas);
    
  } catch (error) {
    console.error('Erro ao listar as promoções:', error);
    res.status(500).json({ 
      error: "Erro ao encontrar promoções",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}

// POST - Criar nova promoção
export const criarPromo = async (req: Request, res: Response): Promise<void> => {
  try {
    console.log('Dados recebidos:', req.body);
    const { descricao, preco, visibilidade, dia_semana, horario_inicio, horario_fim, produto_id } = req.body as PromoInput;

    // Validar o formato dos horários
    if (!validarFormatoHora(horario_inicio) || !validarFormatoHora(horario_fim)) {
      res.status(400).json({ error: "Formato de horário inválido. Use o formato HH:MM" });
      return;
    }

    // Passos de 15 minutos
    if (!minutosMultiploDeQuinze(horario_inicio) || !minutosMultiploDeQuinze(horario_fim)) {
      res.status(400).json({ error: "Os minutos devem ser múltiplos de 15 (00, 15, 30, 45)" });
      return;
    }

    const diasEnglish = converterDiasPtParaEnglish(dia_semana);

    const inicioMin = horaMinutoParaMinutos(horario_inicio);
    const fimMin = horaMinutoParaMinutos(horario_fim);
    const difMinutos = fimMin - inicioMin;

    if (difMinutos < 15) {
      res.status(400).json({ error: "A promoção deve durar no mínimo 15 minutos" });
      return;
    }

    const tsInicio = `1970-01-01 ${formatarParaBanco(horario_inicio)}`;
    const tsFim = `1970-01-01 ${formatarParaBanco(horario_fim)}`;

    const [nova] = await prisma.$queryRaw<Promo[]>`
      INSERT INTO "Promo"
        (descricao, preco, visibilidade, dia_semana, horario_inicio, horario_fim, produto_id, "createdAt", "updatedAt")
      VALUES (${descricao}, ${preco}, ${visibilidade}, ${diasEnglish}::text[], ${tsInicio}::timestamp, ${tsFim}::timestamp, ${produto_id}, NOW(), NOW())
      RETURNING *;
    `;

    if (!nova) {
        res.status(500).json({ error: "Erro ao inserir nova promoção no menu" });
        return;
    }

    res.status(201).json({
        ...nova,
        dia_semana_exibicao: formatarDiasSemana(nova.dia_semana, "pt"),
        horario_inicio: formatarParaExibicao(nova.horario_inicio),
        horario_fim: formatarParaExibicao(nova.horario_fim)
    });

  } catch (error) {
    console.error('Erro ao criar promoção:', error);
    res.status(500).json({ 
      error: "Erro ao inserir nova promoção no menu",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}

// PUT - Atualizar promoção existente
export const atualizarPromo = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params as { id: string };
    const { descricao, preco, visibilidade, dia_semana, horario_inicio, horario_fim, produto_id } = req.body as Partial<PromoInput>;
    
    // Formatar para o banco
    const horarioInicioFormatado = horario_inicio ? `1970-01-01 ${formatarParaBanco(horario_inicio)}` : undefined;
    const horarioFimFormatado = horario_fim ? `1970-01-01 ${formatarParaBanco(horario_fim)}` : undefined;

    const diasEnglish = Array.isArray(dia_semana) ? converterDiasPtParaEnglish(dia_semana) : undefined;

    // Validações de formato e passo de 15 min
    if (horario_inicio && !validarFormatoHora(horario_inicio)) {
      res.status(400).json({ error: "Horário de início inválido (HH:MM)" });
      return;
    }
    if (horario_fim && !validarFormatoHora(horario_fim)) {
      res.status(400).json({ error: "Horário de fim inválido (HH:MM)" });
      return;
    }
    if ((horario_inicio && !minutosMultiploDeQuinze(horario_inicio)) || (horario_fim && !minutosMultiploDeQuinze(horario_fim))) {
      res.status(400).json({ error: "Os minutos devem ser múltiplos de 15 (00, 15, 30, 45)" });
      return;
    }

    // Garantir duração mínima de 15 min quando atualizar algum horário
    if (horario_inicio || horario_fim) {
      let inicio = horario_inicio;
      let fim = horario_fim;
      if (!inicio || !fim) {
        const [atual] = await prisma.$queryRaw<Promo[]>`SELECT horario_inicio, horario_fim FROM "Promo" WHERE id = ${parseInt(id)} LIMIT 1;`;
        if (!atual) {
          res.status(404).json({ error: "Promoção não encontrada para validar horários" });
          return;
        }
        const inicioAtual = formatarParaExibicao(atual.horario_inicio);
        const fimAtual = formatarParaExibicao(atual.horario_fim);
        inicio = inicio ?? inicioAtual;
        fim = fim ?? fimAtual;
      }
      const inicioMin = horaMinutoParaMinutos(inicio!);
      const fimMin = horaMinutoParaMinutos(fim!);
      if ((fimMin - inicioMin) < 15) {
        res.status(400).json({ error: "A promoção deve durar no mínimo 15 minutos" });
        return;
      }
    }

    const [atualizada] = await prisma.$queryRaw<Promo[]>`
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
      res.status(404).json({ error: "Não foi possível encontrar esta promoção." });
      return;
    }

    res.status(200).json({
        ...atualizada,
        dia_semana_exibicao: formatarDiasSemana(atualizada.dia_semana, "pt"),
        horario_inicio: formatarParaExibicao(atualizada.horario_inicio),
        horario_fim: formatarParaExibicao(atualizada.horario_fim)
    });
  } catch (error) {
    console.error('Erro ao atualizar promoção:', error);
    res.status(500).json({ 
      error: "Erro ao atualizar promoção",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}

// DELETE - Excluir promoção da lista
export const excluirPromo = async (req: Request, res: Response) => {
  try {
    const { id } = req.params as { id: string };
    
    if (!id) {
      return res.status(400).json({ error: "Número da promoção é obrigatório" });
    }
    
    const promoId = parseInt(id);
    
    if (isNaN(promoId)) {
      return res.status(400).json({ error: "Número da promoção inválido" });
    }
    
    await prisma.$executeRaw`DELETE FROM "Promo" WHERE id = ${promoId}`;
    res.status(200).json({ message: "Promoção excluída do Menu!" });
  } catch (error) {
    console.error('Erro ao excluir promoção:', error);
    res.status(500).json({ 
      error: "Erro ao excluir promoção",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}

// GET - Listar apenas promoções disponíveis - para o Menu público
export const listarPromoDisponiveis = async (req: Request, res: Response): Promise<void> => {
  try {
    const agora = new Date();
    const horaAtual = agora.toTimeString().split(" ")[0];
    const diaSemanaNomes = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"] as const;
    const diaAtual = diaSemanaNomes[agora.getDay()];

    const disponiveis = await prisma.$queryRaw<Promo[]>`
      SELECT id, descricao, preco, visibilidade, dia_semana, horario_inicio, horario_fim, produto_id
      FROM "Promo"
      WHERE visibilidade = true
      AND ${diaAtual} = ANY(dia_semana)
      AND horario_inicio::time <= ${horaAtual}::time
      AND horario_fim::time >= ${horaAtual}::time
      ORDER BY descricao ASC;
    `;

    // Formatar os dias da semana e horários para exibição
    const promosFormatadas = disponiveis.map((promo: PromoInput) => ({
      ...promo,
      dia_semana_exibicao: formatarDiasSemana(promo.dia_semana, "pt"),
      horario_inicio: formatarParaExibicao(promo.horario_inicio),
      horario_fim: formatarParaExibicao(promo.horario_fim)
    }));

    res.json(promosFormatadas);
  } catch (error) {
    console.error('Erro ao listar promoções disponíveis:', error);
    res.status(500).json({
      error: "Erro ao listar as promoções disponíveis",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}