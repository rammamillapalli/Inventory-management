import { Router } from "express";
import { getAuditLog } from "../services/inventoryService.js";

const router = Router();

router.get("/", async (request, response, next) => {
  try {
    const limit = Number(request.query.limit ?? 50);
    const rows = await getAuditLog(limit);
    response.json(rows);
  } catch (error) {
    next(error);
  }
});

export default router;
