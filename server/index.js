import { crearApp } from "./app.js";
import { config } from "./config.js";
import { db } from "./db/database.js";

const app = crearApp(db);

export const servidor = app.listen(config.port, "0.0.0.0", () => {
  console.log(`Servidor en http://localhost:${config.port}`);
});
