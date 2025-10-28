import { body } from 'express-validator';

// Validators para criação e atualização de produto
export const criarProdutoValidator = [
  body('nome').notEmpty().withMessage('Nome é obrigatório'),
  body('preco').isFloat({ min: 0 }).withMessage('Preço deve ser um número positivo, como "15.99"'),
  body('categoria')
    .notEmpty().withMessage('Categoria é obrigatória')
    .isIn(['Entradas', 'Pratos principais', 'Sobremesas', 'Bebidas'])
    .withMessage('Categoria deve ser uma das: Entradas, Pratos principais, Sobremesas, Bebidas'),
  body('visibilidade').isBoolean().withMessage('Visibilidade deve ser true ou false'),
  body('horario_inicio')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Horário de início deve ter formato "HH:MM"'),
  body('horario_fim')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Horário de fim deve ter formato "HH:MM"')
];

export const atualizarProdutoValidator = [
  body('nome').optional().isString().notEmpty().withMessage('Nome deve ser uma string não vazia'),
  body('preco').optional().isFloat({ min: 0 }).withMessage('Preço deve ser um número positivo'),
  body('categoria')
    .optional()
    .isIn(['Entradas', 'Pratos principais', 'Sobremesas', 'Bebidas'])
    .withMessage('Categoria deve ser uma das: Entradas, Pratos principais, Sobremesas, Bebidas'),
  body('visibilidade').optional().isBoolean().withMessage('Visibilidade deve ser true ou false'),
  body('horario_inicio')
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Horário de início deve ter formato "HH:MM"'),
  body('horario_fim')
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Horário de fim deve ter formato "HH:MM"')
];