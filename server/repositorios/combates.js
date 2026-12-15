export function crearRepositorioCombates(db) {
  return {
    listar() {
      return db
        .prepare("SELECT * FROM combate ORDER BY actualizado DESC, id DESC")
        .all();
    },

    obtenerPorId(id) {
      return db.prepare("SELECT * FROM combate WHERE id = ?").get(id) ?? null;
    },

    crear(nombre) {
      const resultado = db
        .prepare("INSERT INTO combate (nombre) VALUES (?)")
        .run(nombre);
      return Number(resultado.lastInsertRowid);
    },

    renombrar(id, nombre) {
      return db
        .prepare(
          `
        UPDATE combate
        SET nombre = ?, actualizado = datetime('now')
        WHERE id = ?
      `,
        )
        .run(nombre, id).changes;
    },

    eliminar(id) {
      return db.prepare("DELETE FROM combate WHERE id = ?").run(id).changes;
    },
  };
}
