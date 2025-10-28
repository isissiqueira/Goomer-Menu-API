import { type Request, type Response } from "express";
import { prisma } from "../db/db.js";
import { formatarParaExibicao } from "../utils/index.js";

export const getCardapio = async (req: Request, res: Response): Promise<void> => {
  try {
    const agora = new Date();
    const horaAtual = agora.toTimeString().split(" ")[0];
    const diaSemanaNomes = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"] as const;
    const diaAtual = diaSemanaNomes[agora.getDay()];

    // Busca produtos visíveis e disponíveis agora, e promo ativa mais barata (se houver) via LATERAL JOIN
    // Retorna também horário formatado para exibição
    const rows = await prisma.$queryRaw<Array<{
      id: number;
      nome: string;
      categoria: string;
      visibilidade: boolean;
      preco: number;
      horario_inicio: any;
      horario_fim: any;
      promo_id: number | null;
      promo_descricao: string | null;
      promo_preco: number | null;
    }>>`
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

    // Monta resposta agrupada por categoria com preço final
    const mapa: Record<string, Array<any>> = {};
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

    const resposta = Object.keys(mapa).map(categoria => ({
      categoria,
      produtos: mapa[categoria]
    }));

    res.status(200).json(resposta);
  } catch (error) {
    console.error('Erro ao montar cardápio:', error);
    res.status(500).json({ 
      error: "Erro ao montar o cardápio",
      details: error instanceof Error ? error.message : "Erro desconhecido"
    });
  }
};
