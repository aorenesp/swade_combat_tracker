export function crearRepositorioParticipantes(db) {
  const insertarReplica = db.prepare(`
    INSERT INTO participante
      (combate_id, personaje_id, grupo_id, es_replica, numero)
    VALUES (?, ?, ?, 1, ?)
  `);

  const crearReplicasEnTransaccion = db.transaction(
    ({ combateId, personajeId, grupoId, cantidad }) => {
      const numeroInicial = db
        .prepare(
          `
      SELECT COALESCE(MAX(numero), 0) AS ultimo_numero
      FROM participante
      WHERE combate_id = ? AND personaje_id = ? AND es_replica = 1
    `,
        )
        .get(combateId, personajeId).ultimo_numero;

      const ids = [];
      for (let indice = 1; indice <= cantidad; indice += 1) {
        const resultado = insertarReplica.run(
          combateId,
          personajeId,
          grupoId,
          numeroInicial + indice,
        );
        ids.push(Number(resultado.lastInsertRowid));
      }
      return ids;
    },
  );

  return {
    listarPorCombate(combateId) {
      return db
        .prepare(
          `
        SELECT * FROM participante
        WHERE combate_id = ?
        ORDER BY id
      `,
        )
        .all(combateId);
    },

    obtenerPorId(id) {
      return (
        db.prepare("SELECT * FROM participante WHERE id = ?").get(id) ?? null
      );
    },

    existeUnico(combateId, personajeId) {
      return Boolean(
        db
          .prepare(
            `
        SELECT 1 FROM participante
        WHERE combate_id = ? AND personaje_id = ? AND es_replica = 0
      `,
          )
          .get(combateId, personajeId),
      );
    },

    crearUnico({ combateId, personajeId, grupoId = null }) {
      const resultado = db
        .prepare(
          `
        INSERT INTO participante (combate_id, personaje_id, grupo_id, es_replica)
        VALUES (?, ?, ?, 0)
      `,
        )
        .run(combateId, personajeId, grupoId);
      return Number(resultado.lastInsertRowid);
    },

    crearReplicas(datos) {
      return crearReplicasEnTransaccion(datos);
    },

    asignarGrupo(id, grupoId) {
      return db
        .prepare("UPDATE participante SET grupo_id = ? WHERE id = ?")
        .run(grupoId, id).changes;
    },

    actualizarNombreReplica(id, nombre) {
      return db
        .prepare(
          `
        UPDATE participante SET nombre = ?
        WHERE id = ? AND es_replica = 1
      `,
        )
        .run(nombre, id).changes;
    },

    eliminar(id) {
      return db.prepare("DELETE FROM participante WHERE id = ?").run(id)
        .changes;
    },

    listarEstados(id) {
      return db
        .prepare(
          `
        SELECT estado, valor FROM participante_estado
        WHERE participante_id = ?
        ORDER BY estado
      `,
        )
        .all(id);
    },

    reemplazarEstados(id, estados) {
      const insertarEstado = db.prepare(`
        INSERT INTO participante_estado (participante_id, estado, valor)
        VALUES (?, ?, ?)
      `);
      const reemplazarEnTransaccion = db.transaction(() => {
        db.prepare(
          "DELETE FROM participante_estado WHERE participante_id = ?",
        ).run(id);
        for (const estado of estados) {
          insertarEstado.run(id, estado.estado, estado.valor ?? null);
        }
      });
      reemplazarEnTransaccion();
    },
  };
}
