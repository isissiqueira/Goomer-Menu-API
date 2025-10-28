import { body } from 'express-validator';

// Validators para criação e atualização de promoção
export const criarPromoValidator = [
  body('descricao').notEmpty().withMessage('Descrição é obrigatória'),
  body('preco').isFloat({ min: 0 }).withMessage('Preço deve ser um número positivo, como "15.99"'),
  body('visibilidade').isBoolean().withMessage('Visibilidade deve ser true ou false'),
  body('dia_semana').isArray({ min: 1 }).withMessage('Dia da semana deve conter pelo menos um dia'),
  body('dia_semana.*').isString().withMessage('Cada dia da semana deve ser escrito entre aspas. Ex: "Seg", "Ter", etc.'),
  body('horario_inicio')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Horário de início deve ter formato "HH:MM"'),
  body('horario_fim')
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Horário de fim deve ter formato "HH:MM"'),
  body('produto_id')
    .isInt({ min: 1 })
    .withMessage('produto_id é obrigatório e deve ser um inteiro positivo')
];

export const atualizarPromoValidator = [
  body('descricao').optional().isString().notEmpty().withMessage('Descrição deve ser uma string não vazia'),
  body('preco').optional().isFloat({ min: 0 }).withMessage('Preço deve ser um número positivo'),
  body('visibilidade').optional().isBoolean().withMessage('Visibilidade deve ser true ou false'),
  body('dia_semana').optional().isArray({ min: 1 }).withMessage('Dia da semana deve conter pelo menos um dia'),
  body('dia_semana.*').optional().isString().withMessage('Cada dia da semana deve ser escrito entre aspas. Ex: "Seg", "Ter", etc.'),
  body('horario_inicio')
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Horário de início deve ter formato "HH:MM"'),
  body('horario_fim')
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage('Horário de fim deve ter formato "HH:MM"'),
  body('produto_id')
    .optional()
    .isInt({ min: 1 })
    .withMessage('produto_id deve ser um inteiro positivo')
];