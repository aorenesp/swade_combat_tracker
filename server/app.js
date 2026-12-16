import express from "express";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { crearRepositorioCombates } from "./repositorios/combates.js";
import { crearRepositorioEnfrentamientos } from "./repositorios/enfrentamientos.js";
import { crearRepositorioGrupos } from "./repositorios/grupos.js";
import { crearRepositorioParticipantes } from "./repositorios/participantes.js";
import { crearRepositorioPersonajes } from "./repositorios/personajes.js";
import { crearServicioCombates } from "./services/combates.js";
import { crearServicioEnfrentamientos } from "./services/enfrentamientos.js";
import { crearServicioGrupos } from "./services/grupos.js";
import { crearServicioImportacion } from "./services/importacion.js";
import { crearServicioParticipantes } from "./services/participantes.js";
import { crearServicioPersonajes } from "./services/personajes.js";
import { rutasCombates } from "./routes/combates.js";
import { rutasGrupos } from "./routes/grupos.js";
import { rutasIntercambioPersonajes } from "./routes/intercambioPersonajes.js";
import { rutasParticipantes } from "./routes/participantes.js";
import { rutasPersonajes } from "./routes/personajes.js";
import { responderError } from "./routes/comunes.js";

const carpetaCliente = fileURLToPath(
  new URL("../client/dist/", import.meta.url),
);

export function crearApp(db) {
  const app = express();

  const repositorios = {
    personajes: crearRepositorioPersonajes(db),
    combates: crearRepositorioCombates(db),
    grupos: crearRepositorioGrupos(db),
    participantes: crearRepositorioParticipantes(db),
    enfrentamientos: crearRepositorioEnfrentamientos(db),
  };
  app.use(
    "/api/personajes",
    rutasIntercambioPersonajes(crearServicioImportacion(repositorios)),
  );
  app.use(express.json());
  app.use(
    "/api/personajes",
    rutasPersonajes(crearServicioPersonajes(repositorios)),
  );
  app.use("/api/combates", rutasCombates(crearServicioCombates(repositorios)));
  const participantes = crearServicioParticipantes(repositorios);
  const enfrentamientos = crearServicioEnfrentamientos(repositorios);
  app.use("/api", rutasParticipantes(participantes, enfrentamientos));
  app.use(
    "/api",
    rutasGrupos(crearServicioGrupos(repositorios), participantes),
  );

  app.use("/api", (req, res) => {
    res
      .status(404)
      .json({ codigo: "NO_ENCONTRADO", mensaje: "Ruta no encontrada." });
  });
  app.use(express.static(carpetaCliente));
  app.get("/{*ruta}", (req, res, next) => {
    if (extname(req.path) || !req.accepts("html")) return next();
    res.sendFile(join(carpetaCliente, "index.html"), (error) => {
      if (error?.code === "ENOENT") return next();
      if (error) next(error);
    });
  });
  app.use(responderError);
  return app;
}
