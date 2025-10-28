import { Router, type Request, type Response } from "express";
import { listarPromos, criarPromo, atualizarPromo, excluirPromo, listarPromoDisponiveis } from "../controllers/promoController.js";
import { criarPromoValidator, atualizarPromoValidator } from "../middlewares/validation/promoValidators.js";
import { validate } from "../middlewares/validation/validate.js";

const router = Router()

// Rotas de produtos
router.get('/', listarPromos)
router.post('/', validate(criarPromoValidator), criarPromo)
router.put('/:id', validate(atualizarPromoValidator), atualizarPromo)
router.delete('/:id', excluirPromo)
router.get('/disponiveis', listarPromoDisponiveis)

export default router