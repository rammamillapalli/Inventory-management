import { Router } from "express";
import { convertRowsToCsv, getReport } from "../services/inventoryService.js";

const router = Router();

router.get("/", async (request, response, next) => {
  try {
    const rows = await getReport(request.query);
    response.json(rows);
  } catch (error) {
    next(error);
  }
});

router.get("/export", async (request, response, next) => {
  try {
    const rows = await getReport(request.query);
    const csv = convertRowsToCsv(rows);

    response.setHeader("Content-Type", "text/csv");
    response.setHeader("Content-Disposition", "attachment; filename=inventory-report.csv");
    response.send(csv);
  } catch (error) {
    next(error);
  }
});

export default router;
