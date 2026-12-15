<script setup>
import { onMounted, ref } from "vue";
import { VAlert } from "vuetify/components/VAlert";
import { VApp } from 'vuetify/components/VApp';
import { VMain } from "vuetify/components/VMain";
import { obtenerPersonaje } from "./api/personajes.js";

const id = /^\/personajes\/(\d+)\/?$/.exec(window.location.pathname)?.[1];
const personaje = ref(null);
const mensajeError = ref("");

onMounted(async () => {
  if (!id) return;

  try {
    personaje.value = await obtenerPersonaje(id);
  } catch (error) {
    mensajeError.value = error.message;
  }
});
</script>

<template>
  <VApp>
    <VMain v-if="id" class="pa-4">
      <VAlert v-if="mensajeError" type="error">{{ mensajeError }}</VAlert>
      <h1 v-else-if="personaje">{{ personaje.nombre }}</h1>
      <p v-else role="status">Cargando personaje…</p>
    </VMain>
  </VApp>
</template>
