<script setup>
import { onMounted, ref } from "vue";
import { VAlert } from "vuetify/components/VAlert";
import { VBtn } from "vuetify/components/VBtn";
import { VList, VListItem } from "vuetify/components/VList";
import { listarCombates } from "../api/combates.js";

const combates = ref(null);
const errorCarga = ref("");

async function cargar() {
  errorCarga.value = "";
  try {
    combates.value = await listarCombates();
  } catch (error) {
    errorCarga.value = error.message;
  }
}

onMounted(cargar);
</script>

<template>
  <VBtn
    to="/"
    prepend-icon="mdi-arrow-left"
    variant="text"
    min-height="44"
    class="mb-4"
  >
    Volver al inicio
  </VBtn>
  <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
    <h1 class="text-h5">Combates</h1>
    <VBtn
      to="/combates/nuevo"
      prepend-icon="mdi-plus"
      color="primary"
      min-height="44"
    >
      Crear combate
    </VBtn>
  </div>
  <VAlert v-if="errorCarga" type="error">
    {{ errorCarga }}
    <VBtn min-height="44" @click="cargar">Reintentar</VBtn>
  </VAlert>
  <p v-else-if="!combates" role="status">Cargando combates...</p>
  <p v-else-if="!combates.length">No hay combates guardados.</p>
  <VList v-else aria-label="Combates guardados">
    <VListItem
      v-for="combate in combates"
      :key="combate.id"
      :to="`/combates/${combate.id}`"
      :title="combate.nombre"
      append-icon="mdi-chevron-right"
      min-height="56"
    />
  </VList>
</template>
