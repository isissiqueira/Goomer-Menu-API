// Interface para o produto (output)
export interface Produto {
    id: number
    nome: string
    preco: number
    categoria: string
    visibilidade: boolean
    horario_inicio: string
    horario_fim: string
    createdAt: Date
    updatedAt: Date
}

// Interface para o produto (input)
export interface ProdutoInput {
    nome: string;
    preco: number;
    categoria: string;
    visibilidade: boolean;
    horario_inicio: string;
    horario_fim: string;
}
