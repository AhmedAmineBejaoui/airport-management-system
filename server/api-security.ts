import type { Request, Response, NextFunction } from "express";
import type { User } from "@shared/schema";

export type PublicUser = Pick<User, "id" | "username">;

// Credentials and future database-only fields must not enter API responses.
export function publicUser(user: PublicUser): PublicUser {
  return { id: user.id, username: user.username };
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
  next();
}
