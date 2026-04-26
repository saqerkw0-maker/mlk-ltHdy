import { Router } from "express";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { join } from "path";

const router = Router();

const DATA_DIR = join(process.cwd(), "data");
const SETTINGS_FILE = join(DATA_DIR, "user-settings.json");

function ensureDataDir() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
}

function loadAll(): Record<string, unknown> {
  try {
    if (!existsSync(SETTINGS_FILE)) return {};
    return JSON.parse(readFileSync(SETTINGS_FILE, "utf-8"));
  } catch {
    return {};
  }
}

function saveAll(data: Record<string, unknown>) {
  ensureDataDir();
  writeFileSync(SETTINGS_FILE, JSON.stringify(data), "utf-8");
}

router.get("/settings/:username", (req, res) => {
  const { username } = req.params;
  if (!username) return res.status(400).json({ error: "missing username" });
  const all = loadAll();
  const settings = all[username.toLowerCase()];
  if (!settings) return res.status(404).json({ error: "not found" });
  return res.json({ settings });
});

router.put("/settings/:username", (req, res) => {
  const { username } = req.params;
  if (!username) return res.status(400).json({ error: "missing username" });
  const { settings } = req.body as { settings: unknown };
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    return res.status(400).json({ error: "invalid settings" });
  }
  const all = loadAll();
  all[username.toLowerCase()] = settings;
  saveAll(all);
  return res.json({ ok: true });
});

export default router;
