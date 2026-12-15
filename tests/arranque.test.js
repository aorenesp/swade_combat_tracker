import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { expect, it } from "vitest";

async function obtenerPuertoLibre() {
  const reserva = createServer().listen(0, "0.0.0.0");
  await once(reserva, "listening");
  const { port } = reserva.address();
  reserva.close();
  await once(reserva, "close");
  return port;
}

function arrancar(rutaBase, puerto) {
  return execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `
    import { once } from 'node:events';
    import { servidor } from './server/index.js';
    if (!servidor.listening) await once(servidor, 'listening');
    servidor.close();
    await once(servidor, 'close');
  `,
    ],
    {
      cwd: fileURLToPath(new URL("../", import.meta.url)),
      env: { ...process.env, DB_PATH: rutaBase, PORT: String(puerto) },
      encoding: "utf8",
      timeout: 5000,
    },
  );
}

it("crea SQLite al arrancar y conserva los datos en el siguiente arranque", async () => {
  const directorio = mkdtempSync(join(tmpdir(), "swade-arranque-"));
  const rutaBase = join(directorio, "combate.sqlite");

  try {
    expect(existsSync(rutaBase)).toBe(false);
    const primerPuerto = await obtenerPuertoLibre();
    expect(arrancar(rutaBase, primerPuerto)).toContain(
      `http://localhost:${primerPuerto}`,
    );
    expect(existsSync(rutaBase)).toBe(true);

    const inicial = new Database(rutaBase, { fileMustExist: true });
    try {
      expect(
        inicial
          .prepare("SELECT tipo FROM personaje ORDER BY tipo")
          .pluck()
          .all(),
      ).toEqual(["comodin", "extra", "mano_derecha", "secuaz"]);
      expect(inicial.prepare("SELECT id FROM combate").all()).toHaveLength(1);
      inicial.prepare("UPDATE combate SET nombre = ?").run("Encuentro propio");
    } finally {
      inicial.close();
    }

    arrancar(rutaBase, await obtenerPuertoLibre());
    const reabierta = new Database(rutaBase, {
      readonly: true,
      fileMustExist: true,
    });
    try {
      expect(
        reabierta.prepare("SELECT nombre FROM combate").pluck().all(),
      ).toEqual(["Encuentro propio"]);
      expect(
        reabierta.prepare("SELECT COUNT(*) FROM personaje").pluck().get(),
      ).toBe(4);
    } finally {
      reabierta.close();
    }
  } finally {
    rmSync(directorio, { recursive: true, force: true });
  }
});
