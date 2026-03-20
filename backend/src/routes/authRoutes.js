import { Router } from "express";
import { login } from "../services/authService.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/login", async (request, response, next) => {
  try {
    const result = await login(request.body);

    if (result.error) {
      response.status(401).json({ message: result.error });
      return;
    }

    response.json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/me", requireAuth, async (request, response) => {
  response.json({ user: request.user });
});

export default router;
