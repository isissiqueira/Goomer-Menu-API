import express, { type Request, type Response } from "express";
import dotenv from "dotenv";
import { prisma } from "./db/db.js";
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { requestLogger } from './middlewares/requestLogger.js';
import { securityMiddleware } from './middlewares/security.js';
import produtoRoutes from "./routes/produtoRoutes.js"
import promoRoutes from "./routes/promoRoutes.js"
import cardapioRoutes from "./routes/cardapioRoutes.js"

// Inicializar Express
const app = express();

// Definir porta do servidor
const PORT = process.env.PORT || 3000;

// Configurar as variáveis de ambiente
dotenv.config();

// Configuração do CORS
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
};

app.use(cors(corsOptions));

// Rate limiting para rotas da API
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200, // máx de requisições por IP por janela
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

// Middleware para parsing JSON
app.use(express.json());

// Middlewares básicos
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middlewares de segurança
securityMiddleware.forEach(middleware => app.use(middleware));

// Log de requisições
app.use(requestLogger);

// Rota de teste
app.get("/", (req: Request, res: Response) => {
  res.json({ message: "Goomer Menu API está funcionando!" });
});

// Rota de teste de saúde para produção
app.get("/healthcheck", (req: Request, res: Response) => {
  try {
    res.status(200).send("OK");
  } catch (error) {
    res.status(500).send("Erro no servidor");
  }
});

// Rota dos produtos
app.use("/api/produtos", produtoRoutes);

// Rota das promoções
app.use("/api/promos", promoRoutes);

// Rota do cardápio consolidado
app.use("/api/cardapio", cardapioRoutes);

// 404 Handler
app.use(notFoundHandler);

// Error Handler
app.use(errorHandler);

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});

// Desconectar o Prisma Client ao encerrar o servidor
process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});