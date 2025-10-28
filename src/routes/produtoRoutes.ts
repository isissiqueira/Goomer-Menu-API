import { Router, type Request, type Response } from "express";
import { listarProdutos, criarProduto, atualizarProduto, excluirProduto, listarDisponiveis } from "../controllers/produtoController.js";
import { criarProdutoValidator, atualizarProdutoValidator } from "../middlewares/validation/produtoValidators.js";
import { validate } from "../middlewares/validation/validate.js";

const router = Router()

// Rotas de produtos
router.get('/', listarProdutos)
router.post('/', validate(criarProdutoValidator), criarProduto)
router.put('/:id', validate(atualizarProdutoValidator), atualizarProduto)
router.delete('/:id', excluirProduto)
router.get('/disponiveis', listarDisponiveis)

export default router
