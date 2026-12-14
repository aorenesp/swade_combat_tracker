import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

dotenv.config({ path: path.join(projectRoot, '.env') });

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT debe ser un entero entre 1 y 65535.');
}

const databasePathValue = process.env.DB_PATH ?? 'server/db/combate.sqlite';
const databasePath = path.isAbsolute(databasePathValue)
  ? databasePathValue
  : path.resolve(projectRoot, databasePathValue);

export const config = Object.freeze({
  port,
  databasePath,
});