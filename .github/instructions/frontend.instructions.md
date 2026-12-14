---
applyTo: "client/**/*.{js,vue,css}"
---

# Reglas para el frontend

- Vue 3 con `<script setup>` y Composition API.
- Toda llamada al servidor pasa por `client/src/api/`. Los componentes no usan `fetch` directamente.
- Los componentes de Vuetify son la base de la interfaz: `v-app-bar`, `v-card`, `v-btn`, `v-dialog`, `v-chip`, `v-text-field`, `v-select`. Usa iconos de Material Design Icons (`mdi-*`).
- Estilos: prioriza las props y el tema de Vuetify. Si necesitas CSS propio, usa `<style scoped>` dentro del componente y mantenlo mínimo.
- Tema claro y oscuro desde la configuración de Vuetify, sin colores escritos a mano en cada componente.
- Táctil y ratón: todo se controla con clics o toques. No dependas de hover ni de gestos.
- Los diálogos de confirmación son obligatorios para borrar personajes, combates, grupos y participantes.
- Mensajes de error y de confirmación en español, claros y sin jerga técnica.
- Componentes pequeños y con nombre de dominio: `FichaParticipante`, `FichaGrupo`, `SelectorEstados`, `DialogoConfirmacion`.
- Tests de componentes para la ficha de participante y el selector de estados.
