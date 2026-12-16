export function crearRepositorioEnfrentamientos(db) {
  return {
    crear(combateId, participanteA, participanteB) {
      db.prepare(
        `
        INSERT INTO enfrentamiento (combate_id, participante_a, participante_b)
        VALUES (?, ?, ?)
      `,
      ).run(combateId, participanteA, participanteB);
    },

    existe(participanteA, participanteB) {
      return Boolean(
        db
          .prepare(
            `
        SELECT 1 FROM enfrentamiento
        WHERE participante_a = ? AND participante_b = ?
      `,
          )
          .get(participanteA, participanteB),
      );
    },

    eliminar(participanteA, participanteB) {
      return db
        .prepare(
          `
        DELETE FROM enfrentamiento
        WHERE participante_a = ? AND participante_b = ?
      `,
        )
        .run(participanteA, participanteB).changes;
    },

    listarPorCombate(combateId) {
      return db
        .prepare(
          `
        SELECT participante_a, participante_b FROM enfrentamiento
        WHERE combate_id = ?
        ORDER BY participante_a, participante_b
      `,
        )
        .all(combateId);
    },

    listarAdversarios(participanteId) {
      return db
        .prepare(
          `
        SELECT p.* FROM enfrentamiento e
        JOIN participante p
          ON p.combate_id = e.combate_id
         AND p.id = CASE WHEN e.participante_a = ? THEN e.participante_b ELSE e.participante_a END
        WHERE e.participante_a = ? OR e.participante_b = ?
        ORDER BY p.id
      `,
        )
        .all(participanteId, participanteId, participanteId);
    },
  };
}
