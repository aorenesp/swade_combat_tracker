<script setup>
import { ref, watch } from "vue";
import { VAlert } from "vuetify/components/VAlert";
import { VBtn } from "vuetify/components/VBtn";
import { obtenerPersonaje } from "../api/personajes.js";

const props = defineProps({ id: { type: String, required: true } });
const personaje = ref(null);
const mensajeError = ref("");

watch(
  () => props.id,
  async (id, _, alInvalidar) => {
    let vigente = true;
    alInvalidar(() => {
      vigente = false;
    });
    personaje.value = null;
    mensajeError.value = "";

    try {
      const resultado = await obtenerPersonaje(id);
      if (vigente) personaje.value = resultado;
    } catch (error) {
      if (vigente) mensajeError.value = error.message;
    }
  },
  { immediate: true },
);
</script>

<template>
  <VBtn
    to="/personajes"
    prepend-icon="mdi-arrow-left"
    variant="text"
    min-height="44"
    class="mb-4"
  >
    Volver a personajes
  </VBtn>
  <VAlert v-if="mensajeError" type="error">{{ mensajeError }}</VAlert>
  <h1 v-else-if="personaje" class="text-h5">{{ personaje.nombre }}</h1>
  <p v-else role="status">Cargando personaje…</p>
</template>
