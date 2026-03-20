import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const storePath = path.join(__dirname, "../data/store.json");

async function readStore() {
  const raw = await fs.readFile(storePath, "utf-8");
  return JSON.parse(raw);
}

async function writeStore(store) {
  await fs.writeFile(storePath, `${JSON.stringify(store, null, 2)}\n`, "utf-8");
}

export async function getTransactions() {
  const store = await readStore();
  return store.transactions ?? [];
}

export async function createTransaction(transaction) {
  const store = await readStore();
  store.transactions = [...(store.transactions ?? []), transaction];
  await writeStore(store);
  return transaction;
}

export async function updateTransaction(id, updates) {
  const store = await readStore();
  const index = (store.transactions ?? []).findIndex((item) => item.id === id);

  if (index === -1) {
    return null;
  }

  store.transactions[index] = {
    ...store.transactions[index],
    ...updates
  };

  await writeStore(store);
  return store.transactions[index];
}

export async function deleteTransaction(id) {
  const store = await readStore();
  const existing = (store.transactions ?? []).find((item) => item.id === id);

  if (!existing) {
    return false;
  }

  store.transactions = (store.transactions ?? []).filter((item) => item.id !== id);
  await writeStore(store);
  return true;
}
