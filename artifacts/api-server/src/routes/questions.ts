import { Router } from "express";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";

const router = Router();

const DATA_DIR = join(process.cwd(), "data");
const QUESTIONS_FILE = join(DATA_DIR, "user-questions.json");

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

function loadAll(): Record<string, unknown> {
  try {
    if (!existsSync(QUESTIONS_FILE)) return {};
    return JSON.parse(readFileSync(QUESTIONS_FILE, "utf-8"));
  } catch {
    return {};
  }
}

function saveAll(data: Record<string, unknown>) {
  ensureDataDir();
  writeFileSync(QUESTIONS_FILE, JSON.stringify(data), "utf-8");
}

router.get("/questions/:username", (req, res) => {
  const { username } = req.params;
  if (!username) return res.status(400).json({ error: "missing username" });
  const all = loadAll();
  const payload = all[username.toLowerCase()];
  if (!payload) return res.status(404).json({ error: "not found" });
  return res.json({ data: payload });
});

router.put("/questions/:username", (req, res) => {
  const { username } = req.params;
  if (!username) return res.status(400).json({ error: "missing username" });
  const { data } = req.body as { data: unknown };
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return res.status(400).json({ error: "invalid data" });
  }
  const all = loadAll();
  all[username.toLowerCase()] = data;
  saveAll(all);
  return res.json({ ok: true });
});

export default router;
