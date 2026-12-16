import { once } from "node:events";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { crearApp } from "../server/app.js";
import { aplicarMigraciones } from "../server/db/migraciones.js";

let db;
let servidor;
let base;

beforeEach(async () => {
  db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  aplicarMigraciones(db);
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

// Dos combates: A con Pirata 1, Pirata 2 y Capitana; B con un Pirata.
async function escenario() {
  const pirata = await pedir("POST", "/personajes", 201, {
    nombre: "Pirata",
    tipo: "extra",
  });
  const capitana = await pedir("POST", "/personajes", 201, {
    nombre: "Capitana",
    tipo: "comodin",
  });
  const combateA = await pedir("POST", "/combates", 201, { nombre: "A" });
  const combateB = await pedir("POST", "/combates", 201, { nombre: "B" });
  const [pirata1, pirata2] = await pedir(
    "POST",
    `/combates/${combateA.id}/participantes`,
    201,
    { personajeId: pirata.id, cantidad: 2 },
  );
  const [cap] = await pedir(
    "POST",
    `/combates/${combateA.id}/participantes`,
    201,
    { personajeId: capitana.id, cantidad: 1 },
  );
  const [ajeno] = await pedir(
    "POST",
    `/combates/${combateB.id}/participantes`,
    201,
    { personajeId: pirata.id, cantidad: 1 },
  );
  return { pirata, combateA, combateB, pirata1, pirata2, cap, ajeno };
}

const adversariosDe = async (combateId, participanteId) =>
  (await pedir("GET", `/combates/${combateId}`, 200)).participantes.find(
    ({ id }) => id === participanteId,
  ).adversarios;

describe("Enfrentamientos", () => {
  it("es simétrico y se guarda una sola vez con el ID menor en participante_a", async () => {
    const { combateA, pirata1, pirata2 } = await escenario();
    expect(await adversariosDe(combateA.id, pirata1.id)).toEqual([]);
    expect(
      await pedir("POST", `/participantes/${pirata2.id}/enfrentamientos`, 201, {
        rivalId: pirata1.id,
      }),
    ).toEqual([{ id: pirata1.id, nombre: "Pirata 1" }]);
    expect(await adversariosDe(combateA.id, pirata1.id)).toEqual([
      { id: pirata2.id, nombre: "Pirata 2" },
    ]);
    expect(await adversariosDe(combateA.id, pirata2.id)).toEqual([
      { id: pirata1.id, nombre: "Pirata 1" },
    ]);
    expect(db.prepare("SELECT * FROM enfrentamiento").all()).toEqual([
      {
        combate_id: combateA.id,
        participante_a: pirata1.id,
        participante_b: pirata2.id,
      },
    ]);
  });

  it("responde 409 si ya son adversarios, en cualquier orden", async () => {
    const { pirata1, pirata2 } = await escenario();
    await pedir("POST", `/participantes/${pirata1.id}/enfrentamientos`, 201, {
      rivalId: pirata2.id,
    });
    for (const [id, rivalId] of [
      [pirata1.id, pirata2.id],
      [pirata2.id, pirata1.id],
    ]) {
      expect(
        await pedir("POST", `/participantes/${id}/enfrentamientos`, 409, {
          rivalId,
        }),
      ).toMatchObject({ codigo: "YA_ENFRENTADOS" });
    }
    expect(
      db.prepare("SELECT COUNT(*) FROM enfrentamiento").pluck().get(),
    ).toBe(1);
  });

  it("rechaza con 400 al propio participante, rivales inexistentes, de otro combate o sin rival", async () => {
    const { pirata1, ajeno } = await escenario();
    const ruta = `/participantes/${pirata1.id}/enfrentamientos`;
    await pedir("POST", ruta, 400, { rivalId: pirata1.id });
    await pedir("POST", ruta, 400, { rivalId: 9999 });
    await pedir("POST", ruta, 400, { rivalId: ajeno.id });
    await pedir("POST", ruta, 400, {});
    await pedir("POST", ruta, 400, { rivalId: "2" });
    await pedir("POST", "/participantes/9999/enfrentamientos", 404, {
      rivalId: pirata1.id,
    });
    expect(
      db.prepare("SELECT COUNT(*) FROM enfrentamiento").pluck().get(),
    ).toBe(0);
  });

  it("la base de datos también rechaza una pareja de combates distintos", async () => {
    const { combateA, pirata1, ajeno } = await escenario();
    const [a, b] = [pirata1.id, ajeno.id].sort((x, y) => x - y);
    expect(() =>
      db
        .prepare(
          "INSERT INTO enfrentamiento (combate_id, participante_a, participante_b) VALUES (?, ?, ?)",
        )
        .run(combateA.id, a, b),
    ).toThrow(/FOREIGN KEY/);
  });

  it("quitar una relación no borra participantes y se puede hacer desde ambos lados", async () => {
    const { combateA, pirata1, pirata2, cap } = await escenario();
    for (const rivalId of [pirata2.id, cap.id]) {
      await pedir("POST", `/participantes/${pirata1.id}/enfrentamientos`, 201, {
        rivalId,
      });
    }
    await pedir(
      "DELETE",
      `/participantes/${pirata2.id}/enfrentamientos/${pirata1.id}`,
      200,
    );
    await pedir(
      "DELETE",
      `/participantes/${pirata2.id}/enfrentamientos/${pirata1.id}`,
      404,
    );
    expect(await adversariosDe(combateA.id, pirata1.id)).toEqual([
      { id: cap.id, nombre: "Capitana" },
    ]);
    expect(await adversariosDe(combateA.id, pirata2.id)).toEqual([]);
    expect(
      (await pedir("GET", `/combates/${combateA.id}`, 200)).participantes,
    ).toHaveLength(3);
  });

  it("quitar un participante elimina sus enfrentamientos", async () => {
    const { combateA, pirata1, pirata2, cap } = await escenario();
    for (const rivalId of [pirata2.id, cap.id]) {
      await pedir("POST", `/participantes/${pirata1.id}/enfrentamientos`, 201, {
        rivalId,
      });
    }
    await pedir("DELETE", `/participantes/${pirata1.id}`, 200);
    expect(
      db.prepare("SELECT COUNT(*) FROM enfrentamiento").pluck().get(),
    ).toBe(0);
    expect(await adversariosDe(combateA.id, cap.id)).toEqual([]);
  });

  it("permite enfrentar a miembros de grupo y a sueltos; borrar el grupo elimina miembros y relaciones", async () => {
    const { pirata, combateA, pirata1, cap } = await escenario();
    const grupo = await pedir("POST", `/combates/${combateA.id}/grupos`, 201, {
      nombre: "Guardias",
    });
    const miembros = await pedir(
      "POST",
      `/grupos/${grupo.id}/participantes`,
      201,
      { personajeId: pirata.id, cantidad: 2 },
    );
    for (const miembro of miembros) {
      await pedir("POST", `/participantes/${cap.id}/enfrentamientos`, 201, {
        rivalId: miembro.id,
      });
    }
    await pedir("POST", `/participantes/${pirata1.id}/enfrentamientos`, 201, {
      rivalId: miembros[0].id,
    });
    expect(await adversariosDe(combateA.id, cap.id)).toHaveLength(2);

    await pedir("DELETE", `/grupos/${grupo.id}`, 200);
    const combate = await pedir("GET", `/combates/${combateA.id}`, 200);
    expect(combate.participantes.map(({ id }) => id)).not.toContain(
      miembros[0].id,
    );
    expect(
      combate.participantes.every(
        ({ adversarios }) => adversarios.length === 0,
      ),
    ).toBe(true);
    expect(
      db.prepare("SELECT COUNT(*) FROM enfrentamiento").pluck().get(),
    ).toBe(0);
  });
});
