import { Router } from "express";
import { ChatController } from "../controllers/ChatController.js";

export function createChatRoutes(controller: ChatController): Router {
  const router = Router();
  router.get("/models", controller.models);
  router.post("/chat", controller.chat);
  router.post("/generate", controller.generate);
  return router;
}
