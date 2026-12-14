CREATE TABLE IF NOT EXISTS personaje (
  id          INTEGER PRIMARY KEY,
  nombre      TEXT NOT NULL,
  tipo        TEXT NOT NULL CHECK (tipo IN ('extra','comodin','secuaz','mano_derecha')),
  imagen_url  TEXT
);

CREATE TABLE IF NOT EXISTS combate (
  id            INTEGER PRIMARY KEY,
  nombre        TEXT NOT NULL,
  creado        TEXT NOT NULL DEFAULT (datetime('now')),
  actualizado   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS grupo (
  id          INTEGER PRIMARY KEY,
  combate_id  INTEGER NOT NULL REFERENCES combate(id) ON DELETE CASCADE,
  nombre      TEXT NOT NULL,
  UNIQUE (combate_id, id)
);

CREATE TABLE IF NOT EXISTS participante (
  id           INTEGER PRIMARY KEY,
  combate_id   INTEGER NOT NULL REFERENCES combate(id) ON DELETE CASCADE,
  personaje_id INTEGER NOT NULL REFERENCES personaje(id) ON DELETE RESTRICT,
  grupo_id     INTEGER,
  es_replica   INTEGER NOT NULL DEFAULT 0 CHECK (es_replica IN (0,1)),
  numero       INTEGER,
  nombre       TEXT,
  FOREIGN KEY (combate_id, grupo_id)
    REFERENCES grupo (combate_id, id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_participante_unico
  ON participante (combate_id, personaje_id)
  WHERE es_replica = 0;

CREATE TABLE IF NOT EXISTS participante_estado (
  participante_id INTEGER NOT NULL REFERENCES participante(id) ON DELETE CASCADE,
  estado          TEXT NOT NULL CHECK (estado IN (
                    'herido','espera','incapacitado','aturdido','vulnerable',
                    'distraido','conmocionado','atrapado','inmovilizado','en_el_suelo')),
  valor           INTEGER CHECK (valor IS NULL OR valor BETWEEN -3 AND 0),
  PRIMARY KEY (participante_id, estado)
);