CREATE UNIQUE INDEX IF NOT EXISTS uq_participante_combate_id
  ON participante (combate_id, id);

CREATE TABLE IF NOT EXISTS enfrentamiento (
  combate_id     INTEGER NOT NULL,
  participante_a INTEGER NOT NULL,
  participante_b INTEGER NOT NULL,
  PRIMARY KEY (combate_id, participante_a, participante_b),
  CHECK (participante_a < participante_b),
  FOREIGN KEY (combate_id, participante_a)
    REFERENCES participante (combate_id, id) ON DELETE CASCADE,
  FOREIGN KEY (combate_id, participante_b)
    REFERENCES participante (combate_id, id) ON DELETE CASCADE
);
