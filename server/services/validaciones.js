import { ValidacionError } from "./errores.js";

export const TIPOS_PERSONAJE = Object.freeze([
  "extra",
  "comodin",
  "secuaz",
  "mano_derecha",
]);

export const ESTADOS_PARTICIPANTE = Object.freeze([
  "herido",
  "espera",
  "incapacitado",
  "aturdido",
  "vulnerable",
  "distraido",
  "conmocionado",
  "atrapado",
  "inmovilizado",
  "en_el_suelo",
]);

export function validarNombre(nombre, entidad) {
  if (typeof nombre !== "string" || nombre.trim() === "") {
    throw new ValidacionError(`El nombre de ${entidad} es obligatorio.`);
  }
  return nombre.trim();
}

export function validarId(id, entidad) {
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidacionError(`El identificador de ${entidad} no es válido.`);
  }
}

export function validarCantidad(cantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    throw new ValidacionError("La cantidad debe ser un entero mayor que cero.");
  }
}
