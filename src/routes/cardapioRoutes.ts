import { Router } from "express";
import { getCardapio } from "../controllers/cardapioController.js";

const router = Router();

router.get('/', getCardapio);

export default router;
