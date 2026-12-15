import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { config } from "../config.js";
import { sembrarDatosEjemplo } from "./seed.js";

if (config.databasePath !== ":memory:") {
  mkdirSync(path.dirname(config.databasePath), { recursive: true });
}

export const db = new Database(config.databasePath);
db.pragma("foreign_keys = ON");

const schemaPath = fileURLToPath(new URL("./schema.sql", import.meta.url));
db.exec(readFileSync(schemaPath, "utf8"));
sembrarDatosEjemplo(db);
