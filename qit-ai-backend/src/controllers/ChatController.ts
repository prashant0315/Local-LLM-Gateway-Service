import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { ChatService } from "../services/ChatService.js";
import { ValidationError } from "../utils/errors.js";

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["system", "user", "assistant"]),
        content: z.string().min(1)
      })
    )
    .min(1),
  model: z.string().min(1).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().positive().max(4096).optional()
});

const generateSchema = z.object({
  prompt: z.string().min(1),
  model: z.string().min(1).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().positive().max(4096).optional()
});

export class ChatController {
  private readonly chatService: ChatService;

  constructor(chatService: ChatService) {
    this.chatService = chatService;
  }

  models = (_req: Request, res: Response): void => {
    const models = this.chatService.getApprovedModels().map((id) => ({
      id,
      capabilities: ["chat", "generate"]
    }));

    res.json({
      success: true,
      data: { models },
      requestId: res.locals.requestId
    });
  };

  chat = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validation = chatSchema.safeParse(req.body);
      if (!validation.success) {
        throw new ValidationError("Invalid chat request", validation.error.flatten());
      }

      const result = await this.chatService.sendMessage(validation.data.messages, {
        model: validation.data.model,
        temperature: validation.data.temperature,
        maxTokens: validation.data.maxTokens
      });

      res.json({
        success: true,
        data: result,
        requestId: res.locals.requestId
      });
    } catch (error) {
      next(error);
    }
  };

  generate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validation = generateSchema.safeParse(req.body);
      if (!validation.success) {
        throw new ValidationError("Invalid generate request", validation.error.flatten());
      }

      const result = await this.chatService.generateText(validation.data.prompt, {
        model: validation.data.model,
        temperature: validation.data.temperature,
        maxTokens: validation.data.maxTokens
      });

      res.json({
        success: true,
        data: result,
        requestId: res.locals.requestId
      });
    } catch (error) {
      next(error);
    }
  };
}
