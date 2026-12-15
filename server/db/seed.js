import { crearRepositorioCombates } from "../repositorios/combates.js";
import { crearRepositorioPersonajes } from "../repositorios/personajes.js";
import { crearServicioCombates } from "../services/combates.js";
import { crearServicioPersonajes } from "../services/personajes.js";

export function sembrarDatosEjemplo(db) {
  const personajes = crearServicioPersonajes({
    personajes: crearRepositorioPersonajes(db),
  });
  const combates = crearServicioCombates({
    combates: crearRepositorioCombates(db),
  });

  return db
    .transaction(() => {
      if (personajes.listar().length || combates.listar().length) return false;

      personajes.crear({ nombre: "Capitana Bruma", tipo: "comodin" });
      personajes.crear({ nombre: "Guardia del puerto", tipo: "extra" });
      personajes.crear({ nombre: "Vigia del muelle", tipo: "secuaz" });
      personajes.crear({ nombre: "Contramaestre", tipo: "mano_derecha" });
      combates.crear("Encuentro en el puerto");
      return true;
    })
    .immediate();
}
