import { prisma } from "../db/db.js";
import { type Request, type Response } from "express";
import { type Produto, type ProdutoInput } from "../types/produto.js"
import { formatarParaBanco, formatarParaExibicao, validarFormatoHora, horaMinutoParaMinutos, minutosMultiploDeQuinze } from "../utils/index.js";

// GET - Listar todos os produtos, visíveis ou não
export const listarProdutos = async (req: Request, res: Response): Promise<void> => {
  try {
    const produtos = await prisma.$queryRaw<Produto[]>`SELECT * FROM "Produto" ORDER BY id ASC;`;
    
    // Formatar os horários para exibição
    const produtosFormatados = produtos.map(produto => ({
      ...produto,
      horario_inicio: formatarParaExibicao(produto.horario_inicio),
      horario_fim: formatarParaExibicao(produto.horario_fim)
    }));

    res.status(200).json(produtosFormatados);
    
  } catch (error) {
    console.error('Erro ao listar todos os produtos:', error);
    res.status(500).json({ 
      error: "Erro ao encontrar produtos",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}

// POST - Criar novo produto
export const criarProduto = async (req: Request, res: Response): Promise<void> => {
  try {
    console.log('Dados recebidos:', req.body);
    const { nome, preco, categoria, visibilidade, horario_inicio, horario_fim } = req.body as ProdutoInput;

    // Validar o formato dos horários
    if (!validarFormatoHora(horario_inicio) || !validarFormatoHora(horario_fim)) {
      res.status(400).json({ error: "Formato de horário inválido. Use o formato HH:MM" });
      return;
    }

    // Validar passos de 15 minutos
    if (!minutosMultiploDeQuinze(horario_inicio) || !minutosMultiploDeQuinze(horario_fim)) {
      res.status(400).json({ error: "Os minutos devem ser múltiplos de 15 (00, 15, 30, 45)" });
      return;
    }

    // Validar duração mínima de 15 minutos
    const inicioMin = horaMinutoParaMinutos(horario_inicio);
    const fimMin = horaMinutoParaMinutos(horario_fim);
    if ((fimMin - inicioMin) < 15) {
      res.status(400).json({ error: "O intervalo de disponibilidade deve ser de no mínimo 15 minutos" });
      return;
    }

    // Se colunas de horário são timestamp, salve como '1970-01-01 HH:MM:SS'::timestamp
    const tsInicio = `1970-01-01 ${formatarParaBanco(horario_inicio)}`;
    const tsFim = `1970-01-01 ${formatarParaBanco(horario_fim)}`;

    const [novo] = await prisma.$queryRaw<Produto[]>`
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
    console.error('Erro ao criar produto:', error);
    res.status(500).json({ 
      error: "Erro ao inserir novo produto no menu",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}

// PUT - Atualizar produto existente
export const atualizarProduto = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params as { id: string };
    const { nome, preco, categoria, visibilidade, horario_inicio, horario_fim } = req.body as Partial<ProdutoInput>;
    
    // Formatar para o banco
    const horarioInicioFormatado = horario_inicio ? `1970-01-01 ${formatarParaBanco(horario_inicio)}` : undefined;
    const horarioFimFormatado = horario_fim ? `1970-01-01 ${formatarParaBanco(horario_fim)}` : undefined;

    // Validações de horários no update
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

    // Garantir duração mínima de 15 min: se ambos vierem no body, usa direto; se só um vier, busca o outro no banco
    if (horario_inicio || horario_fim) {
      let inicio = horario_inicio;
      let fim = horario_fim;
      if (!inicio || !fim) {
        const [atual] = await prisma.$queryRaw<Produto[]>`SELECT horario_inicio, horario_fim FROM "Produto" WHERE id = ${parseInt(id)} LIMIT 1;`;
        if (!atual) {
          res.status(404).json({ error: "Produto não encontrado para validar horários" });
          return;
        }
        // Converter valores atuais do banco para HH:MM
        const inicioAtual = formatarParaExibicao(atual.horario_inicio);
        const fimAtual = formatarParaExibicao(atual.horario_fim);
        inicio = inicio ?? inicioAtual;
        fim = fim ?? fimAtual;
      }
      const inicioMin = horaMinutoParaMinutos(inicio!);
      const fimMin = horaMinutoParaMinutos(fim!);
      if ((fimMin - inicioMin) < 15) {
        res.status(400).json({ error: "O intervalo de disponibilidade deve ser de no mínimo 15 minutos" });
        return;
      }
    }

    const [produtoAtualizado] = await prisma.$queryRaw<Produto[]>`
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
      res.status(404).json({ error: "Não foi possível encontrar o produto." });
      return;
    }

    res.status(200).json({
      ...produtoAtualizado,
      horario_inicio: formatarParaExibicao(produtoAtualizado.horario_inicio),
      horario_fim: formatarParaExibicao(produtoAtualizado.horario_fim)
    });
  } catch (error) {
    console.error('Erro ao atualizar produto:', error);
    res.status(500).json({ 
      error: "Erro ao atualizar produto",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}

// DELETE - Excluir produto da lista
export const excluirProduto = async (req: Request<{ id: string }>, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: "Número do produto é obrigatório" });
    }
    
    const produtoId = parseInt(id);
    
    if (isNaN(produtoId)) {
      return res.status(400).json({ error: "Número do produto inválido" });
    }
    
    await prisma.$executeRaw`DELETE FROM "Produto" WHERE id = ${produtoId}`;
    res.status(200).json({ message: "Produto deletado do Menu!" });
  } catch (error) {
    console.error('Erro ao deletar produto:', error);
    res.status(500).json({ 
      error: "Erro ao deletar produto",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}

// GET - Listar apenas produtos disponíveis - para o Menu público
export const listarDisponiveis = async (req: Request, res: Response): Promise<void> => {
  try {
    const agora = new Date();
    const horaAtual = agora.toTimeString().split(" ")[0];

    const disponiveis = await prisma.$queryRaw<Produto[]>`
      SELECT id, nome, preco, categoria, visibilidade, horario_inicio, horario_fim
      FROM "Produto"
      WHERE visibilidade = true
      AND horario_inicio::time <= ${horaAtual}::time
      AND horario_fim::time >= ${horaAtual}::time
      ORDER BY categoria ASC;
    `;

    // Formatar os horários para exibição
    const produtosFormatados = disponiveis.map(produto => ({
      ...produto,
      horario_inicio: formatarParaExibicao(produto.horario_inicio),
      horario_fim: formatarParaExibicao(produto.horario_fim)
    }));

    res.json(produtosFormatados);
  } catch (error) {
    console.error('Erro ao listar produtos disponíveis:', error);
    res.status(500).json({
      error: "Erro ao listar os produtos disponíveis",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
}