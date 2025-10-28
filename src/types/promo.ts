// Interface para a promoção (output)
export interface Promo {
    id: number
    descricao: string
    preco: number
    visibilidade: boolean
    dia_semana: string[]
    horario_inicio: string
    horario_fim: string
    produto_id: number
    createdAt: Date
    updatedAt: Date
}

// Interface para a promoção (input)
export interface PromoInput {
    descricao: string;
    preco: number;
    visibilidade: boolean;
    dia_semana: string[];
    horario_inicio: string;
    horario_fim: string;
    produto_id: number;
}
