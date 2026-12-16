import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { config } from "../config.js";
import { aplicarMigraciones } from "./migraciones.js";
import { sembrarDatosEjemplo } from "./seed.js";

if (config.databasePath !== ":memory:") {
  mkdirSync(path.dirname(config.databasePath), { recursive: true });
}

export const db = new Database(config.databasePath);
db.pragma("foreign_keys = ON");

aplicarMigraciones(db);
sembrarDatosEjemplo(db);
