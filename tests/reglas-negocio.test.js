import { readFileSync } from "node:fs";
import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { sembrarDatosEjemplo } from "../server/db/seed.js";
import { crearRepositorioCombates } from "../server/repositorios/combates.js";
import { crearRepositorioGrupos } from "../server/repositorios/grupos.js";
import { crearRepositorioParticipantes } from "../server/repositorios/participantes.js";
import { crearRepositorioPersonajes } from "../server/repositorios/personajes.js";
import { crearServicioCombates } from "../server/services/combates.js";
import {
  ComodinDuplicadoError,
  GrupoDeOtroCombateError,
  ParticipanteYaEnGrupoError,
  PersonajeEnUsoError,
} from "../server/services/errores.js";
import { crearServicioGrupos } from "../server/services/grupos.js";
import { crearServicioParticipantes } from "../server/services/participantes.js";
import { crearServicioPersonajes } from "../server/services/personajes.js";

function crearContexto() {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  db.exec(
    readFileSync(new URL("../server/db/schema.sql", import.meta.url), "utf8"),
  );

  const repositorios = {
    combates: crearRepositorioCombates(db),
    grupos: crearRepositorioGrupos(db),
    participantes: crearRepositorioParticipantes(db),
    personajes: crearRepositorioPersonajes(db),
  };

  const servicios = {
    combates: crearServicioCombates({ combates: repositorios.combates }),
    grupos: crearServicioGrupos({
      grupos: repositorios.grupos,
      combates: repositorios.combates,
      participantes: repositorios.participantes,
    }),
    participantes: crearServicioParticipantes({
      participantes: repositorios.participantes,
      personajes: repositorios.personajes,
      combates: repositorios.combates,
      grupos: repositorios.grupos,
    }),
    personajes: crearServicioPersonajes({
      personajes: repositorios.personajes,
    }),
  };

  return { db, repositorios, servicios };
}

function crearPersonaje(servicio, tipo = "extra") {
  return servicio.crear({ nombre: `Personaje ${tipo}`, tipo });
}

describe("reglas de negocio", () => {
  let contexto;

  beforeEach(() => {
    contexto = crearContexto();
  });

  afterEach(() => {
    contexto.db.close();
  });

  it("carga los cuatro tipos y un combate de ejemplo una sola vez", () => {
    expect(sembrarDatosEjemplo(contexto.db)).toBe(true);
    const personajes = contexto.servicios.personajes.listar();
    const combates = contexto.servicios.combates.listar();
    expect(personajes.map(({ tipo }) => tipo).sort()).toEqual([
      "comodin",
      "extra",
      "mano_derecha",
      "secuaz",
    ]);
    expect(combates).toHaveLength(1);
    expect(sembrarDatosEjemplo(contexto.db)).toBe(false);
    expect(contexto.servicios.personajes.listar()).toEqual(personajes);
    expect(contexto.servicios.combates.listar()).toEqual(combates);
  });

  it.each(["personajes", "combates"])(
    "no carga ejemplos si ya hay %s",
    (entidad) => {
      if (entidad === "personajes")
        crearPersonaje(contexto.servicios.personajes);
      else contexto.servicios.combates.crear("Encuentro propio");

      expect(sembrarDatosEjemplo(contexto.db)).toBe(false);
      expect(contexto.servicios.personajes.listar()).toHaveLength(
        entidad === "personajes" ? 1 : 0,
      );
      expect(contexto.servicios.combates.listar()).toHaveLength(
        entidad === "combates" ? 1 : 0,
      );
    },
  );

  it("revierte los personajes si falla la creación del combate de ejemplo", () => {
    contexto.db.exec(`
      CREATE TEMP TRIGGER rechazar_combate BEFORE INSERT ON combate
      BEGIN SELECT RAISE(ABORT, 'Fallo simulado'); END;
    `);

    expect(() => sembrarDatosEjemplo(contexto.db)).toThrow("Fallo simulado");
    expect(contexto.servicios.personajes.listar()).toEqual([]);
    expect(contexto.servicios.combates.listar()).toEqual([]);
  });

  it("solo permite una aparición de un comodín por combate", () => {
    const combateId = contexto.servicios.combates.crear("Encuentro");
    const personajeId = crearPersonaje(
      contexto.servicios.personajes,
      "comodin",
    );

    contexto.servicios.participantes.agregarAlCombate(combateId, personajeId);

    expect(() =>
      contexto.servicios.participantes.agregarAlCombate(combateId, personajeId),
    ).toThrow(ComodinDuplicadoError);
    expect(
      contexto.db.prepare("SELECT COUNT(*) AS cantidad FROM participante").get()
        .cantidad,
    ).toBe(1);
  });

  it("numera las réplicas de forma incremental", () => {
    const combateId = contexto.servicios.combates.crear("Encuentro");
    const personajeId = crearPersonaje(contexto.servicios.personajes);

    const primeras = contexto.servicios.participantes.agregarAlCombate(
      combateId,
      personajeId,
      2,
    );
    const siguientes = contexto.servicios.participantes.agregarAlCombate(
      combateId,
      personajeId,
      2,
    );

    expect(
      [...primeras, ...siguientes].map(
        (id) => contexto.servicios.participantes.obtener(id).numero,
      ),
    ).toEqual([1, 2, 3, 4]);
  });

  it("limita cada participante a un grupo, pero permite agrupar otra réplica aparte", () => {
    const combateId = contexto.servicios.combates.crear("Encuentro");
    const personajeId = crearPersonaje(contexto.servicios.personajes);
    const [primeraReplica, segundaReplica] =
      contexto.servicios.participantes.agregarAlCombate(
        combateId,
        personajeId,
        2,
      );
    const primerGrupo = contexto.servicios.grupos.crear(combateId, "Grupo A");
    const segundoGrupo = contexto.servicios.grupos.crear(combateId, "Grupo B");

    contexto.servicios.grupos.asignarParticipante(primerGrupo, primeraReplica);

    expect(() =>
      contexto.servicios.grupos.asignarParticipante(
        segundoGrupo,
        primeraReplica,
      ),
    ).toThrow(ParticipanteYaEnGrupoError);
    expect(() =>
      contexto.servicios.grupos.asignarParticipante(
        segundoGrupo,
        segundaReplica,
      ),
    ).not.toThrow();
  });

  it("impide borrar personajes que aparecen en combates, desde servicio y base de datos", () => {
    const combateId = contexto.servicios.combates.crear("Encuentro");
    const personajeId = crearPersonaje(contexto.servicios.personajes);
    contexto.servicios.participantes.agregarAlCombate(combateId, personajeId);

    try {
      contexto.servicios.personajes.eliminar(personajeId);
      throw new Error(
        "Se esperaba que el personaje en uso no pudiera borrarse.",
      );
    } catch (error) {
      expect(error).toBeInstanceOf(PersonajeEnUsoError);
      expect(error.combates).toEqual([{ id: combateId, nombre: "Encuentro" }]);
    }

    expect(() =>
      contexto.repositorios.personajes.eliminar(personajeId),
    ).toThrow(/FOREIGN KEY constraint failed/);
  });

  it("al borrar un grupo elimina sus participantes y sus estados", () => {
    const combateId = contexto.servicios.combates.crear("Encuentro");
    const personajeId = crearPersonaje(contexto.servicios.personajes);
    const replicas = contexto.servicios.participantes.agregarAlCombate(
      combateId,
      personajeId,
      2,
    );
    const grupoId = contexto.servicios.grupos.crear(combateId, "Guardias");

    for (const participanteId of replicas) {
      contexto.servicios.grupos.asignarParticipante(grupoId, participanteId);
      contexto.servicios.participantes.reemplazarEstados(participanteId, [
        { estado: "aturdido" },
      ]);
    }

    contexto.servicios.grupos.eliminar(grupoId);

    expect(
      contexto.db.prepare("SELECT COUNT(*) AS cantidad FROM participante").get()
        .cantidad,
    ).toBe(0);
    expect(
      contexto.db
        .prepare("SELECT COUNT(*) AS cantidad FROM participante_estado")
        .get().cantidad,
    ).toBe(0);
  });

  it("rechaza asignar al servicio y a SQLite un participante a un grupo de otro combate", () => {
    const combateA = contexto.servicios.combates.crear("Combate A");
    const combateB = contexto.servicios.combates.crear("Combate B");
    const personajeId = crearPersonaje(contexto.servicios.personajes);
    const grupoA = contexto.servicios.grupos.crear(combateA, "Grupo A");
    const [participanteB] = contexto.servicios.participantes.agregarAlCombate(
      combateB,
      personajeId,
    );

    expect(() =>
      contexto.servicios.grupos.asignarParticipante(grupoA, participanteB),
    ).toThrow(GrupoDeOtroCombateError);
    expect(() =>
      contexto.db
        .prepare(
          `
      INSERT INTO participante (combate_id, personaje_id, grupo_id, es_replica, numero)
      VALUES (?, ?, ?, 1, ?)
    `,
        )
        .run(combateB, personajeId, grupoA, 99),
    ).toThrow(/FOREIGN KEY constraint failed/);
  });

  it("conserva el grupo original si se intenta asignar otro de distinto combate", () => {
    const combateOriginal =
      contexto.servicios.combates.crear("Combate original");
    const otroCombate = contexto.servicios.combates.crear("Otro combate");
    const grupoOriginal = contexto.servicios.grupos.crear(
      combateOriginal,
      "Grupo original",
    );
    const grupoAjeno = contexto.servicios.grupos.crear(
      otroCombate,
      "Grupo ajeno",
    );
    const personajeId = crearPersonaje(contexto.servicios.personajes);
    const [participanteId] = contexto.servicios.participantes.agregarAlGrupo(
      grupoOriginal,
      personajeId,
    );
    const original = contexto.servicios.participantes.obtener(participanteId);
    expect(original.grupo_id).toBe(grupoOriginal);

    expect(() =>
      contexto.servicios.grupos.asignarParticipante(grupoAjeno, participanteId),
    ).toThrow(ParticipanteYaEnGrupoError);
    expect(contexto.servicios.participantes.obtener(participanteId)).toEqual(
      original,
    );

    expect(() =>
      contexto.repositorios.participantes.asignarGrupo(
        participanteId,
        grupoAjeno,
      ),
    ).toThrow(
      expect.objectContaining({ code: "SQLITE_CONSTRAINT_FOREIGNKEY" }),
    );
    expect(contexto.servicios.participantes.obtener(participanteId)).toEqual(
      original,
    );
  });
});
