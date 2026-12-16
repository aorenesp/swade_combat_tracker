import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aplicarMigraciones } from "../server/db/migraciones.js";

const tablas = [
  "personaje",
  "combate",
  "grupo",
  "participante",
  "participante_estado",
];

let directorio;
let db;

function crearBaseAnterior(ruta) {
  const base = new Database(ruta);
  base.pragma("foreign_keys = ON");
  base.exec(
    readFileSync(new URL("../server/db/schema.sql", import.meta.url), "utf8"),
  );
  base.exec(`
    INSERT INTO personaje (id, nombre, tipo) VALUES (1, 'Capitana', 'comodin'), (2, 'Pirata', 'extra');
    INSERT INTO combate (id, nombre) VALUES (1, 'Uno'), (2, 'Dos');
    INSERT INTO grupo (id, combate_id, nombre) VALUES (1, 1, 'Guardias');
    INSERT INTO participante (id, combate_id, personaje_id, grupo_id, es_replica, numero)
      VALUES (1, 1, 1, NULL, 0, NULL), (2, 1, 2, 1, 1, 1), (3, 2, 2, NULL, 1, 1);
    INSERT INTO participante_estado (participante_id, estado, valor) VALUES (2, 'herido', -1), (3, 'espera', NULL);
  `);
  return base;
}

function instantanea(base) {
  return Object.fromEntries(
    tablas.map((tabla) => [
      tabla,
      base.prepare(`SELECT * FROM ${tabla} ORDER BY 1, 2`).all(),
    ]),
  );
}

beforeEach(() => {
  directorio = mkdtempSync(join(tmpdir(), "swade-migracion-"));
});

afterEach(() => {
  db?.close();
  rmSync(directorio, { recursive: true, force: true });
});

describe("Migraciones", () => {
  it("conserva los datos de una base anterior, crea copia y es idempotente", () => {
    const ruta = join(directorio, "combate.sqlite");
    db = crearBaseAnterior(ruta);
    const antes = instantanea(db);

    aplicarMigraciones(db);

    expect(instantanea(db)).toEqual(antes);
    expect(db.pragma("user_version", { simple: true })).toBe(2);
    expect(db.pragma("foreign_key_check")).toEqual([]);
    expect(
      db
        .prepare("SELECT name FROM sqlite_master WHERE name = 'enfrentamiento'")
        .all(),
    ).toHaveLength(1);
    const copias = readdirSync(directorio).filter((nombre) =>
      nombre.startsWith("combate.sqlite.bak-"),
    );
    expect(copias).toHaveLength(1);
    const copia = new Database(join(directorio, copias[0]), {
      readonly: true,
    });
    try {
      expect(instantanea(copia)).toEqual(antes);
    } finally {
      copia.close();
    }

    aplicarMigraciones(db);
    expect(db.pragma("user_version", { simple: true })).toBe(2);
    expect(
      readdirSync(directorio).filter((nombre) => nombre.includes(".bak-")),
    ).toHaveLength(1);
  });

  it("una base nueva llega a la versión 2 sin copia de seguridad", () => {
    const ruta = join(directorio, "nueva.sqlite");
    db = new Database(ruta);
    aplicarMigraciones(db);
    expect(db.pragma("user_version", { simple: true })).toBe(2);
    expect(readdirSync(directorio)).toEqual(["nueva.sqlite"]);
  });

  it("rechaza una pareja de combates distintos en la base de datos", () => {
    db = crearBaseAnterior(join(directorio, "combate.sqlite"));
    db.pragma("foreign_keys = ON");
    aplicarMigraciones(db);
    const insertar = db.prepare(
      "INSERT INTO enfrentamiento (combate_id, participante_a, participante_b) VALUES (?, ?, ?)",
    );
    expect(() => insertar.run(1, 2, 3)).toThrow(/FOREIGN KEY/);
    expect(() => insertar.run(1, 2, 1)).toThrow(/CHECK/);
    expect(insertar.run(1, 1, 2).changes).toBe(1);
  });

  it("se detiene sin modificar nada si falta la clave compuesta con grupo", () => {
    const ruta = join(directorio, "rara.sqlite");
    db = new Database(ruta);
    db.exec(
      "CREATE TABLE participante (id INTEGER PRIMARY KEY, combate_id INTEGER, grupo_id INTEGER)",
    );
    expect(() => aplicarMigraciones(db)).toThrow(/clave compuesta/);
    expect(db.pragma("user_version", { simple: true })).toBe(0);
    expect(readdirSync(directorio)).toEqual(["rara.sqlite"]);
  });
});
