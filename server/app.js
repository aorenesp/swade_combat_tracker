import express from 'express';
import { crearRepositorioCombates } from './repositorios/combates.js';
import { crearRepositorioGrupos } from './repositorios/grupos.js';
import { crearRepositorioParticipantes } from './repositorios/participantes.js';
import { crearRepositorioPersonajes } from './repositorios/personajes.js';
import { crearServicioCombates } from './services/combates.js';
import { crearServicioGrupos } from './services/grupos.js';
import { crearServicioParticipantes } from './services/participantes.js';
import { crearServicioPersonajes } from './services/personajes.js';
import { rutasCombates } from './routes/combates.js';
import { rutasGrupos } from './routes/grupos.js';
import { rutasParticipantes } from './routes/participantes.js';
import { rutasPersonajes } from './routes/personajes.js';
import { responderError } from './routes/comunes.js';

export function crearApp(db) {
  const app = express();
  app.use(express.json());

  const repositorios = {
    personajes: crearRepositorioPersonajes(db),
    combates: crearRepositorioCombates(db),
    grupos: crearRepositorioGrupos(db),
    participantes: crearRepositorioParticipantes(db),
  };
  app.use('/api/personajes', rutasPersonajes(crearServicioPersonajes(repositorios)));
  app.use('/api/combates', rutasCombates(crearServicioCombates(repositorios)));
  const participantes = crearServicioParticipantes(repositorios);
  app.use('/api', rutasParticipantes(participantes));
  app.use('/api', rutasGrupos(crearServicioGrupos(repositorios), participantes));

  app.use('/api', (req, res) => {
    res.status(404).json({ codigo: 'NO_ENCONTRADO', mensaje: 'Ruta no encontrada.' });
  });
  app.use(responderError);
  return app;
}