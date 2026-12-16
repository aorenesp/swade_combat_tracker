export function crearRepositorioPersonajes(db) {
  function crear({ nombre, tipo, imagenUrl }) {
    const resultado = db
      .prepare(
        "INSERT INTO personaje (nombre, tipo, imagen_url) VALUES (?, ?, ?)",
      )
      .run(nombre, tipo, imagenUrl);
    return Number(resultado.lastInsertRowid);
  }

  return {
    listar() {
      return db.prepare("SELECT * FROM personaje ORDER BY nombre, id").all();
    },

    obtenerPorId(id) {
      return db.prepare("SELECT * FROM personaje WHERE id = ?").get(id) ?? null;
    },

    crear,

    buscarPorNombreYTipo(nombre, tipo) {
      return (
        db
          .prepare(
            "SELECT id FROM personaje WHERE nombre = ? AND tipo = ? LIMIT 1",
          )
          .get(nombre, tipo) ?? null
      );
    },

    insertarMultiple(procesar) {
      return db.transaction(procesar).immediate(crear);
    },

    actualizar(id, { nombre, tipo, imagenUrl }) {
      return db
        .prepare(
          "UPDATE personaje SET nombre = ?, tipo = ?, imagen_url = ? WHERE id = ?",
        )
        .run(nombre, tipo, imagenUrl, id).changes;
    },

    listarCombatesEnUso(id) {
      return db
        .prepare(
          `
        SELECT DISTINCT c.id, c.nombre
        FROM combate c
        JOIN participante p ON p.combate_id = c.id
        WHERE p.personaje_id = ?
        ORDER BY c.nombre, c.id
      `,
        )
        .all(id);
    },

    eliminar(id) {
      return db.prepare("DELETE FROM personaje WHERE id = ?").run(id).changes;
    },
  };
}
