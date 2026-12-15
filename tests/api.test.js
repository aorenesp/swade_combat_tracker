import { once } from "node:events";
import { readFileSync } from "node:fs";
import Database from "better-sqlite3";
import { afterEach, beforeEach, expect, it } from "vitest";
import { crearApp } from "../server/app.js";

let db;
let servidor;
let base;

beforeEach(async () => {
  db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  db.exec(
    readFileSync(new URL("../server/db/schema.sql", import.meta.url), "utf8"),
  );
  servidor = crearApp(db).listen(0, "127.0.0.1");
  await once(servidor, "listening");
  base = `http://127.0.0.1:${servidor.address().port}/api`;
});

afterEach(async () => {
  try {
    if (servidor?.listening) {
      const cerrado = once(servidor, "close");
      servidor.close();
      await cerrado;
    }
  } finally {
    db?.close();
  }
});

async function pedir(metodo, ruta, estado, cuerpo) {
  const respuesta = await fetch(`${base}${ruta}`, {
    method: metodo,
    ...(cuerpo === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cuerpo),
        }),
  });
  const datos = await respuesta.json();
  expect(respuesta.status, JSON.stringify(datos)).toBe(estado);
  return datos;
}

it("crea, lista, consulta, actualiza y borra personajes", async () => {
  const personaje = await pedir("POST", "/personajes", 201, {
    nombre: "Guardia",
    tipo: "extra",
  });
  const ruta = `/personajes/${personaje.id}`;
  expect(await pedir("GET", "/personajes", 200)).toEqual([personaje]);
  expect(await pedir("GET", ruta, 200)).toEqual(personaje);
  expect(
    await pedir("PUT", ruta, 200, { nombre: "Vigia", tipo: "secuaz" }),
  ).toMatchObject({ nombre: "Vigia", tipo: "secuaz" });
  await pedir("DELETE", ruta, 200);
  await pedir("GET", ruta, 404);
});

it("agrega replicas, permite renombrarlas e impide duplicar un comodin", async () => {
  const combate = await pedir("POST", "/combates", 201, {
    nombre: "Encuentro",
  });
  const extra = await pedir("POST", "/personajes", 201, {
    nombre: "Guardia",
    tipo: "extra",
  });
  const comodin = await pedir("POST", "/personajes", 201, {
    nombre: "Bruma",
    tipo: "comodin",
  });
  const ruta = `/combates/${combate.id}/participantes`;
  const replicas = await pedir("POST", ruta, 201, {
    personajeId: extra.id,
    cantidad: 2,
  });
  expect(replicas.map(({ numero }) => numero)).toEqual([1, 2]);
  expect(
    await pedir("PATCH", `/participantes/${replicas[0].id}`, 200, {
      nombre: "Vigia",
    }),
  ).toMatchObject({ nombre: "Vigia" });
  await pedir("DELETE", `/participantes/${replicas[0].id}`, 200);
  await pedir("DELETE", `/participantes/${replicas[0].id}`, 404);
  await pedir("POST", ruta, 400, { personajeId: extra.id, cantidad: 0 });
  await pedir("POST", ruta, 201, { personajeId: comodin.id, cantidad: 1 });
  expect(
    await pedir("POST", ruta, 409, { personajeId: comodin.id, cantidad: 1 }),
  ).toMatchObject({ codigo: "COMODIN_DUPLICADO" });
});

it("crea grupos, agrega replicas y borra solo los miembros del grupo", async () => {
  const combate = await pedir("POST", "/combates", 201, {
    nombre: "Encuentro",
  });
  const personaje = await pedir("POST", "/personajes", 201, {
    nombre: "Guardia",
    tipo: "extra",
  });
  const ruta = `/combates/${combate.id}`;
  const [suelto] = await pedir("POST", `${ruta}/participantes`, 201, {
    personajeId: personaje.id,
  });
  const grupo = await pedir("POST", `${ruta}/grupos`, 201, {
    nombre: "Guardias",
  });
  const miembros = await pedir(
    "POST",
    `/grupos/${grupo.id}/participantes`,
    201,
    {
      personajeId: personaje.id,
      cantidad: 2,
    },
  );
  expect(miembros.map(({ grupo_id, numero }) => [grupo_id, numero])).toEqual([
    [grupo.id, 2],
    [grupo.id, 3],
  ]);
  await pedir("DELETE", `/grupos/${grupo.id}`, 200);
  expect(await pedir("GET", ruta, 200)).toMatchObject({
    grupos: [],
    participantes: [suelto],
  });
  await pedir("POST", `/grupos/${grupo.id}/participantes`, 404, {
    personajeId: personaje.id,
  });
});

it("devuelve errores JSON de validacion", async () => {
  await pedir("GET", "/personajes/invalido", 400);
  await pedir("POST", "/personajes", 400, { tipo: "extra" });
  const respuesta = await fetch(`${base}/personajes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  expect(respuesta.status).toBe(400);
  expect(await respuesta.json()).toMatchObject({ codigo: "VALIDACION" });
});

it("devuelve un 500 sin detalles internos si falla SQLite", async () => {
  db.exec(`
    CREATE TEMP TRIGGER rechazar_personaje BEFORE INSERT ON personaje
    BEGIN SELECT RAISE(ABORT, 'Fallo interno simulado'); END;
  `);
  expect(
    await pedir("POST", "/personajes", 500, {
      nombre: "Guardia",
      tipo: "extra",
    }),
  ).toEqual({
    codigo: "ERROR_INTERNO",
    mensaje: "Error interno del servidor.",
  });
});

it("reemplaza los estados y distingue Herido 0 de Sano", async () => {
  const combate = await pedir("POST", "/combates", 201, {
    nombre: "Encuentro",
  });
  const personaje = await pedir("POST", "/personajes", 201, {
    nombre: "Guardia",
    tipo: "extra",
  });
  const [participante] = await pedir(
    "POST",
    `/combates/${combate.id}/participantes`,
    201,
    {
      personajeId: personaje.id,
    },
  );
  const ruta = `/participantes/${participante.id}/estados`;
  await pedir("PUT", ruta, 200, [{ estado: "espera" }]);
  const estados = [
    { estado: "herido", valor: 0 },
    { estado: "vulnerable", valor: null },
  ];
  expect(
    await pedir("PUT", ruta, 200, [
      { estado: "herido", valor: 0 },
      { estado: "vulnerable" },
    ]),
  ).toEqual(estados);
  await pedir("PUT", ruta, 400, [{ estado: "herido", valor: -4 }]);
  expect(await pedir("GET", `/combates/${combate.id}`, 200)).toMatchObject({
    participantes: [{ estados }],
  });
  expect(await pedir("PUT", ruta, 200, [])).toEqual([]);
});

it("rechaza borrar un personaje en uso e informa de sus combates", async () => {
  const personaje = await pedir("POST", "/personajes", 201, {
    nombre: "Guardia",
    tipo: "extra",
  });
  const combate = db
    .prepare("INSERT INTO combate (nombre) VALUES (?)")
    .run("Encuentro");
  db.prepare(
    "INSERT INTO participante (combate_id, personaje_id) VALUES (?, ?)",
  ).run(combate.lastInsertRowid, personaje.id);
  const error = await pedir("DELETE", `/personajes/${personaje.id}`, 409);
  expect(error.combates).toEqual([
    { id: Number(combate.lastInsertRowid), nombre: "Encuentro" },
  ]);
});

it("gestiona combates y devuelve el detalle con grupos, participantes y estados", async () => {
  const combate = await pedir("POST", "/combates", 201, {
    nombre: "Encuentro",
  });
  const ruta = `/combates/${combate.id}`;
  const personaje = await pedir("POST", "/personajes", 201, {
    nombre: "Guardia",
    tipo: "extra",
  });
  const grupo = db
    .prepare("INSERT INTO grupo (combate_id, nombre) VALUES (?, ?)")
    .run(combate.id, "Guardias");
  const participante = db
    .prepare(
      "INSERT INTO participante (combate_id, personaje_id, grupo_id) VALUES (?, ?, ?)",
    )
    .run(combate.id, personaje.id, grupo.lastInsertRowid);
  db.prepare(
    "INSERT INTO participante_estado (participante_id, estado, valor) VALUES (?, ?, ?)",
  ).run(participante.lastInsertRowid, "herido", 0);

  expect(await pedir("GET", "/combates", 200)).toEqual([combate]);
  expect(await pedir("GET", ruta, 200)).toMatchObject({
    grupos: [{ nombre: "Guardias" }],
    participantes: [
      {
        grupo_id: Number(grupo.lastInsertRowid),
        estados: [{ estado: "herido", valor: 0 }],
      },
    ],
  });
  await pedir("PUT", ruta, 400, { nombre: "" });
  expect(await pedir("PUT", ruta, 200, { nombre: "Puerto" })).toMatchObject({
    nombre: "Puerto",
  });
  await pedir("DELETE", ruta, 200);
  await pedir("GET", ruta, 404);
});
