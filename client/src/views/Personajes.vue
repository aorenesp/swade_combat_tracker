<script setup>
import { onMounted, ref } from "vue";
import { VAlert } from "vuetify/components/VAlert";
import { VBtn } from "vuetify/components/VBtn";
import { VList, VListItem } from "vuetify/components/VList";
import { listarPersonajes } from "../api/personajes.js";
import ExportarPersonajes from "../components/ExportarPersonajes.vue";
import ImportarPersonajes from "../components/ImportarPersonajes.vue";
import IconoTipoPersonaje from "../components/IconoTipoPersonaje.vue";

const personajes = ref([]);
const cargando = ref(true);
const errorCarga = ref("");

async function cargar() {
  cargando.value = true;
  errorCarga.value = "";
  try {
    personajes.value = await listarPersonajes();
  } catch (error) {
    errorCarga.value = error.message;
  } finally {
    cargando.value = false;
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
    <h1 class="text-h5">Personajes</h1>
    <div class="d-flex flex-wrap ga-2">
      <ImportarPersonajes
        :personajes="personajes"
        :deshabilitado="cargando || Boolean(errorCarga)"
        @actualizar="cargar"
      />
      <ExportarPersonajes
        :personajes="personajes"
        :deshabilitado="cargando || Boolean(errorCarga)"
      />
      <VBtn
        to="/personajes/nuevo"
        prepend-icon="mdi-plus"
        color="primary"
        min-height="44"
      >
        Nuevo personaje
      </VBtn>
    </div>
  </div>
  <p v-if="cargando" role="status">Cargando personajes...</p>
  <VAlert v-else-if="errorCarga" type="error">
    {{ errorCarga }}
    <VBtn class="mt-2" variant="outlined" min-height="44" @click="cargar"
      >Reintentar</VBtn
    >
  </VAlert>
  <p v-else-if="!personajes.length">No hay personajes en el catálogo.</p>
  <VList v-else aria-label="Catálogo de personajes">
    <VListItem
      v-for="personaje in personajes"
      :key="personaje.id"
      :to="`/personajes/${personaje.id}`"
      :title="personaje.nombre"
      append-icon="mdi-chevron-right"
      min-height="56"
    >
      <template #prepend>
        <IconoTipoPersonaje :tipo="personaje.tipo" class="me-4" />
      </template>
    </VListItem>
  </VList>
</template>
