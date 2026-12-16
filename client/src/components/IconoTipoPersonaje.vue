<script setup>
import { VAvatar } from "vuetify/components/VAvatar";
import { VIcon } from "vuetify/components/VIcon";
import { VTooltip } from "vuetify/components/VTooltip";
import { iconosTipoPersonaje, tiposPersonaje } from "../personajes/tipos.js";

defineProps({
  tipo: String,
  size: { type: [String, Number], default: 40 },
});
</script>

<template>
  <VAvatar
    v-if="iconosTipoPersonaje[tipo]"
    :size="size"
    color="surface-variant"
    role="img"
    :aria-label="tiposPersonaje[tipo]"
  >
    <VIcon :icon="iconosTipoPersonaje[tipo]" />
    <VTooltip activator="parent" location="bottom">{{
      tiposPersonaje[tipo]
    }}</VTooltip>
  </VAvatar>
</template>
