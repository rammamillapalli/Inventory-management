import { Router } from "express";
import { getCatalog } from "../services/inventoryService.js";

const router = Router();

router.get("/", (_request, response) => {
  response.json(getCatalog());
});

export default router;
