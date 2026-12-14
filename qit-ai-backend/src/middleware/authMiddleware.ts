import { timingSafeEqual } from "node:crypto";
import { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../utils/errors.js";

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

export function createAuthMiddleware(expectedApiKey: string) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const headerKey = req.header("x-api-key");
    const authHeader = req.header("authorization");
    const bearerKey = authHeader?.startsWith("Bearer ")
      ? authHeader.slice("Bearer ".length).trim()
      : undefined;

    const providedKey = headerKey ?? bearerKey;
    if (!providedKey || !safeCompare(providedKey, expectedApiKey)) {
      next(new UnauthorizedError());
      return;
    }

    next();
  };
}
