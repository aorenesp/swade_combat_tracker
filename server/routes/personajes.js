import { Router } from "express";
import { idDe } from "./comunes.js";

export function rutasPersonajes(personajes) {
  const router = Router();

  router.get("/", (req, res) => res.json(personajes.listar()));
  router.post("/", (req, res) => {
    const id = personajes.crear(req.body);
    res
      .location(`/api/personajes/${id}`)
      .status(201)
      .json(personajes.obtener(id));
  });
  router.get("/:id", (req, res) =>
    res.json(personajes.obtener(idDe(req.params.id))),
  );
  router.put("/:id", (req, res) =>
    res.json(personajes.actualizar(idDe(req.params.id), req.body)),
  );
  router.delete("/:id", (req, res) => {
    personajes.eliminar(idDe(req.params.id));
    res.json({ eliminado: true });
  });

  return router;
}
