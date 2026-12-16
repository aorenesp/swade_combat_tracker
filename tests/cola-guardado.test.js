import { describe, expect, it, vi } from "vitest";
import { crearColaGuardado } from "../client/src/participantes/colaGuardado.js";

function diferida() {
  const control = {};
  control.promesa = new Promise((resolver, rechazar) => {
    control.resolver = resolver;
    control.rechazar = rechazar;
  });
  return control;
}

describe("Cola de guardado de estados", () => {
  it("dos toques seguidos dejan guardado el último estado", async () => {
    const guardados = [];
    const cola = crearColaGuardado({
      guardar: async (id, estados) => guardados.push([id, estados]),
    });
    const a = [{ estado: "espera" }];
    const b = [{ estado: "espera" }, { estado: "atrapado" }];
    cola.encolar(1, a);
    await cola.encolar(1, b);
    expect(guardados.at(-1)).toEqual([1, b]);
  });

  it("los toques durante una petición en curso no generan peticiones intermedias", async () => {
    const peticiones = [];
    const esperas = [];
    const cola = crearColaGuardado({
      guardar: (id, estados) => {
        const espera = diferida();
        peticiones.push(estados);
        esperas.push(espera);
        return espera.promesa;
      },
    });
    cola.encolar(1, "uno");
    cola.encolar(1, "dos");
    cola.encolar(1, "tres");
    cola.encolar(1, "cuatro");
    expect(peticiones).toEqual(["uno"]);
    esperas[0].resolver();
    await vi.waitFor(() => expect(peticiones).toHaveLength(2));
    expect(peticiones).toEqual(["uno", "cuatro"]);
    esperas[1].resolver();
    await vi.waitFor(() => expect(cola.ocupada()).toBe(false));
    expect(peticiones).toHaveLength(2);
  });

  it("envía de una en una y avisa al quedar libre", async () => {
    const alVaciar = vi.fn();
    const esperas = [];
    const cola = crearColaGuardado({
      guardar: () => {
        const espera = diferida();
        esperas.push(espera);
        return espera.promesa;
      },
      alVaciar,
    });
    cola.encolar(1, "a");
    cola.encolar(2, "b");
    expect(esperas).toHaveLength(1);
    esperas[0].resolver();
    await vi.waitFor(() => expect(esperas).toHaveLength(2));
    expect(alVaciar).not.toHaveBeenCalled();
    esperas[1].resolver();
    await vi.waitFor(() => expect(alVaciar).toHaveBeenCalledTimes(1));
  });

  it("si falla, avisa, descarta lo pendiente de ese participante y sigue con los demás", async () => {
    const guardar = vi.fn();
    const espera = diferida();
    guardar.mockReturnValueOnce(espera.promesa);
    guardar.mockResolvedValue();
    const alFallar = vi.fn();
    const cola = crearColaGuardado({ guardar, alFallar });
    cola.encolar(1, "a");
    cola.encolar(1, "b");
    cola.encolar(2, "c");
    espera.rechazar(new Error("sin red"));
    await vi.waitFor(() => expect(cola.ocupada()).toBe(false));
    expect(alFallar).toHaveBeenCalledWith(1, expect.any(Error));
    expect(guardar.mock.calls).toEqual([
      [1, "a"],
      [2, "c"],
    ]);
  });
});
