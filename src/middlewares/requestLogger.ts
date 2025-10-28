import { type Request, type Response, type NextFunction } from 'express';

// Middleware de logging de requisições
export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
};