export function nombreDeParticipante(participante, personaje) {
  const base = personaje?.nombre ?? "Personaje";
  return (
    participante.nombre ??
    (participante.es_replica ? `${base} ${participante.numero}` : base)
  );
}
