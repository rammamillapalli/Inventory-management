import { Router } from "express";
import {
  addTransaction,
  editTransaction,
  listTransactions,
  removeTransaction
} from "../services/inventoryService.js";

const router = Router();

router.get("/", async (request, response, next) => {
  try {
    const transactions = await listTransactions(request.query);
    response.json(transactions);
  } catch (error) {
    next(error);
  }
});

router.post("/", async (request, response, next) => {
  try {
    const result = await addTransaction(request.body, request.user?.id);

    if (result.error) {
      response.status(400).json({ message: result.error });
      return;
    }

    response.status(201).json(result.transaction);
  } catch (error) {
    next(error);
  }
});

router.put("/:id", async (request, response, next) => {
  try {
    const result = await editTransaction(request.params.id, request.body, request.user?.id);

    if (result.error) {
      const statusCode = result.error === "Transaction not found." ? 404 : 400;
      response.status(statusCode).json({ message: result.error });
      return;
    }

    response.json(result.transaction);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (request, response, next) => {
  try {
    const deleted = await removeTransaction(request.params.id, request.user?.id);

    if (!deleted) {
      response.status(404).json({ message: "Transaction not found." });
      return;
    }

    response.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
