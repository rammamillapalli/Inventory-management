import { Router } from "express";
import { getDashboard } from "../services/inventoryService.js";

const router = Router();

router.get("/", async (request, response, next) => {
  try {
    const threshold = Number(request.query.threshold ?? 500);
    const dashboard = await getDashboard(threshold);
    response.json(dashboard);
  } catch (error) {
    next(error);
  }
});

export default router;
