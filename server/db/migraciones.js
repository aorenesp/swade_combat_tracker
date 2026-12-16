import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const directorio = path.dirname(fileURLToPath(import.meta.url));
const leerSql = (archivo) =>
  readFileSync(path.join(directorio, archivo), "utf8");

// Ver docs/arquitectura.md, sección 3.1.
const migraciones = [
  { version: 1, sql: () => leerSql("schema.sql") },
  { version: 2, sql: () => leerSql("migraciones/002-enfrentamientos.sql") },
];

function tieneTabla(db, nombre) {
  return Boolean(
    db
      .prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(nombre),
  );
}

function comprobarEsquemaPrevio(db) {
  const columnas = db
    .pragma("foreign_key_list(participante)")
    .filter((clave) => clave.table === "grupo")
    .map((clave) => clave.from)
    .sort()
    .join(",");
  if (columnas !== "combate_id,grupo_id") {
    throw new Error(
      "La base de datos existente no tiene la clave compuesta (combate_id, grupo_id) en participante. No se ha modificado nada.",
    );
  }
}

function copiaDeSeguridad(db) {
  const ahora = new Date();
  const dos = (numero) => String(numero).padStart(2, "0");
  const marca = `${ahora.getFullYear()}${dos(ahora.getMonth() + 1)}${dos(ahora.getDate())}-${dos(ahora.getHours())}${dos(ahora.getMinutes())}`;
  const destino = `${db.name}.bak-${marca}`;
  if (!existsSync(destino)) db.prepare("VACUUM INTO ?").run(destino);
}

export function aplicarMigraciones(db) {
  const actual = db.pragma("user_version", { simple: true });
  const pendientes = migraciones.filter(({ version }) => version > actual);
  if (!pendientes.length) return;

  const existente = tieneTabla(db, "participante");
  if (existente && actual < 2) comprobarEsquemaPrevio(db);
  if (existente && db.name !== ":memory:") copiaDeSeguridad(db);

  for (const { version, sql } of pendientes) {
    db.transaction(() => {
      db.exec(sql());
      db.pragma(`user_version = ${version}`);
    })();
  }
}
