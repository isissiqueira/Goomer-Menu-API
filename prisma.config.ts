import { defineConfig } from "prisma/config";
import dotenv from "dotenv";

// Carregar variáveis de ambiente
dotenv.config();

export default defineConfig({
  schema: "prisma/schema.prisma",
});
