export function crearRepositorioGrupos(db) {
  return {
    listarPorCombate(combateId) {
      return db
        .prepare(
          `
        SELECT * FROM grupo
        WHERE combate_id = ?
        ORDER BY id
      `,
        )
        .all(combateId);
    },

    obtenerPorId(id) {
      return db.prepare("SELECT * FROM grupo WHERE id = ?").get(id) ?? null;
    },

    crear(combateId, nombre) {
      const resultado = db
        .prepare("INSERT INTO grupo (combate_id, nombre) VALUES (?, ?)")
        .run(combateId, nombre);
      return Number(resultado.lastInsertRowid);
    },

    eliminar(id) {
      return db.prepare("DELETE FROM grupo WHERE id = ?").run(id).changes;
    },
  };
}
