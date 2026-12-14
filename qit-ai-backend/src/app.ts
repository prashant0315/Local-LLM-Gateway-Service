import cors from "cors";
import express, { Express, Request, Response } from "express";
import { AppConfig } from "./config/index.js";
import { ChatController } from "./controllers/ChatController.js";
import { createAuthMiddleware } from "./middleware/authMiddleware.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { requestIdMiddleware } from "./middleware/requestId.js";
import { AIProvider } from "./providers/AIProvider.js";
import { createAIProvider } from "./providers/index.js";
import { createChatRoutes } from "./routes/chatRoutes.js";
import { ChatService } from "./services/ChatService.js";

export function createApp(config: AppConfig, providerOverride?: AIProvider): Express {
  const app = express();
  const provider = providerOverride ?? createAIProvider(config);
  const chatService = new ChatService(provider, config);
  const chatController = new ChatController(chatService);
  const authMiddleware = createAuthMiddleware(config.aiApiKey);

  app.use(requestIdMiddleware);
  app.use(
    cors({
      origin: config.allowedOrigins
    })
  );
  app.use(express.json({ limit: "10mb" }));

  app.get("/api/v1/health", (_req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        service: "QIT AI Backend",
        status: "running",
        provider: config.aiProvider
      },
      requestId: res.locals.requestId
    });
  });

  app.use("/api/v1/ai", authMiddleware, createChatRoutes(chatController));

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: "Resource not found"
      },
      requestId: res.locals.requestId
    });
  });

  app.use(errorHandler);

  return app;
}
