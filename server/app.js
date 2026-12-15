import express from 'express';
import { crearRepositorioPersonajes } from './repositorios/personajes.js';
import { crearServicioPersonajes } from './services/personajes.js';
import { rutasPersonajes } from './routes/personajes.js';
import { responderError } from './routes/comunes.js';

export function crearApp(db) {
  const app = express();
  app.use(express.json());

  const personajes = crearServicioPersonajes({ personajes: crearRepositorioPersonajes(db) });
  app.use('/api/personajes', rutasPersonajes(personajes));

  app.use('/api', (req, res) => {
    res.status(404).json({ codigo: 'NO_ENCONTRADO', mensaje: 'Ruta no encontrada.' });
  });
  app.use(responderError);
  return app;
}