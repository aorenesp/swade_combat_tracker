import express from 'express';
import { config } from './config.js';
import './db/database.js';

const app = express();

export const servidor = app.listen(config.port, '0.0.0.0', () => {
  console.log(`Servidor en http://localhost:${config.port}`);
});