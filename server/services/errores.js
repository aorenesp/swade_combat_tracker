export class ErrorDominio extends Error {
  constructor(mensaje, { codigo, estado = 500, detalles } = {}) {
    super(mensaje);
    this.name = this.constructor.name;
    this.codigo = codigo ?? "ERROR_INTERNO";
    this.estado = estado;
    if (detalles !== undefined) this.detalles = detalles;
  }
}

export class ValidacionError extends ErrorDominio {
  constructor(mensaje) {
    super(mensaje, { codigo: "VALIDACION", estado: 400 });
  }
}

export class NoEncontradoError extends ErrorDominio {
  constructor(recurso) {
    super(`${recurso} no encontrado.`, {
      codigo: "NO_ENCONTRADO",
      estado: 404,
    });
  }
}

export class ConflictoError extends ErrorDominio {
  constructor(mensaje, opciones = {}) {
    super(mensaje, { ...opciones, estado: 409 });
  }
}

export class PersonajeEnUsoError extends ConflictoError {
  constructor(combates) {
    super("No se puede borrar el personaje porque aparece en combates.", {
      codigo: "PERSONAJE_EN_USO",
      detalles: { combates },
    });
    this.combates = combates;
  }
}

export class ComodinDuplicadoError extends ConflictoError {
  constructor() {
    super("Este comodín ya está en el combate.", {
      codigo: "COMODIN_DUPLICADO",
    });
  }
}

export class ParticipanteYaEnGrupoError extends ConflictoError {
  constructor() {
    super("El participante ya pertenece a un grupo.", {
      codigo: "PARTICIPANTE_EN_GRUPO",
    });
  }
}

export class GrupoDeOtroCombateError extends ConflictoError {
  constructor() {
    super("El grupo y el participante deben pertenecer al mismo combate.", {
      codigo: "GRUPO_DE_OTRO_COMBATE",
    });
  }
}

export class YaEnfrentadosError extends ConflictoError {
  constructor() {
    super("Los participantes ya son adversarios.", {
      codigo: "YA_ENFRENTADOS",
    });
  }
}
