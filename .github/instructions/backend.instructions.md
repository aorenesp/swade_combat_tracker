---
applyTo: "server/**/*.js"
---

# Reglas para el backend

- Express con rutas finas: validan la entrada, llaman a un servicio y devuelven JSON. Nada de SQL ni reglas de negocio en `routes/`.
- Los servicios de `services/` aplican las reglas del negocio y lanzan errores de dominio con nombre propio (por ejemplo, `PersonajeEnUsoError`). Las rutas los traducen a códigos HTTP.
- Los repositorios de `repositorios/` son los únicos que ejecutan SQL. Usan sentencias preparadas de `better-sqlite3`, nunca concatenación de cadenas.
- Activa las claves foráneas al abrir la base de datos (`PRAGMA foreign_keys = ON`).
- Errores: `400` validación, `404` no encontrado, `409` conflicto con reglas de negocio, `500` lo inesperado (sin detalles internos en la respuesta).
- Cada ruta nueva tiene al menos un test de la regla que protege.
- No introduzcas autenticación en esta fase.
