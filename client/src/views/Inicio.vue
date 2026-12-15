<script setup>
import { VBtn } from "vuetify/components/VBtn";

defineProps({ accesos: { type: Array, required: true } });
</script>

<template>
  <h1 class="text-h5 mb-5">Control de combate SWADE</h1>
  <nav aria-label="Menú principal" class="d-flex flex-column ga-3">
    <VBtn
      v-for="acceso in accesos"
      :key="acceso.path"
      :to="acceso.path"
      :prepend-icon="acceso.icono"
      :append-icon="'mdi-chevron-right'"
      variant="tonal"
      size="large"
      class="justify-start"
    >
      {{ acceso.titulo }}
    </VBtn>
  </nav>
</template>
