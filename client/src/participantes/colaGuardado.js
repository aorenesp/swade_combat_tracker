// Una petición cada vez; los toques en curso se resumen en el último estado de cada participante.
export function crearColaGuardado({ guardar, alFallar, alVaciar }) {
  const pendientes = new Map();
  let activa = null;

  async function procesar() {
    let guardado = false;
    while (pendientes.size) {
      const [id, estados] = pendientes.entries().next().value;
      pendientes.delete(id);
      try {
        await guardar(id, estados);
        guardado = true;
      } catch (error) {
        // Lo pulsado durante la petición fallida partía de un estado que no llegó a existir.
        pendientes.delete(id);
        guardado = false;
        await alFallar?.(id, error);
      }
    }
    activa = null;
    if (guardado) await alVaciar?.();
  }

  return {
    encolar(id, estados) {
      pendientes.set(id, estados);
      activa ??= procesar();
      return activa;
    },
    ocupada: () => activa !== null,
  };
}
