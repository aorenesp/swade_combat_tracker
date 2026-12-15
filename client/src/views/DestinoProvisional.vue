<script setup>
import { VBtn } from "vuetify/components/VBtn";

defineProps({ titulo: { type: String, required: true } });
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
  <h1 class="text-h5">{{ titulo }}</h1>
</template>
