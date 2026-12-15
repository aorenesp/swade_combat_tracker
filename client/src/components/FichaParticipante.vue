<script setup>
import { VAvatar } from "vuetify/components/VAvatar";
import { VBtn } from "vuetify/components/VBtn";
import { VCard, VCardText } from "vuetify/components/VCard";
import { VChip } from "vuetify/components/VChip";
import { VIcon } from "vuetify/components/VIcon";
import { etiquetasEstado } from "../participantes/estados.js";
import { tiposPersonaje } from "../personajes/tipos.js";

defineProps({
  participante: { type: Object, required: true },
  nombre: { type: String, required: true },
  personaje: Object,
  deshabilitado: Boolean,
});
defineEmits(["abrir", "quitar"]);
</script>

<template>
  <VCard variant="outlined">
    <VCardText class="d-flex align-start ga-3">
      <VAvatar rounded size="48" color="surface-variant">
        <img
          v-if="personaje?.imagen_url"
          :src="personaje.imagen_url"
          alt=""
          width="48"
          height="48"
          class="retrato"
          referrerpolicy="no-referrer"
        />
        <VIcon v-else icon="mdi-account" />
      </VAvatar>
      <div class="flex-grow-1 ficha-cuerpo">
        <button
          type="button"
          class="ficha-nombre text-start text-subtitle-1 font-weight-medium"
          :disabled="deshabilitado"
          @click="$emit('abrir')"
        >
          {{ nombre }}
        </button>
        <div v-if="personaje" class="text-body-2 mb-2">
          {{ tiposPersonaje[personaje.tipo] }}
        </div>
        <div class="d-flex flex-wrap ga-1">
          <VChip v-if="!participante.estados.length" size="small">Sano</VChip>
          <VChip
            v-for="estado in participante.estados"
            :key="estado.estado"
            size="small"
          >
            {{ etiquetasEstado[estado.estado]
            }}{{ estado.estado === "herido" ? ` ${estado.valor}` : "" }}
          </VChip>
        </div>
      </div>
      <VBtn
        icon="mdi-minus"
        size="44"
        variant="text"
        :aria-label="`Quitar a ${nombre}`"
        :disabled="deshabilitado"
        @click="$emit('quitar')"
      />
    </VCardText>
  </VCard>
</template>

<style scoped>
.retrato {
  object-fit: cover;
}
.ficha-cuerpo {
  min-width: 0;
}
.ficha-nombre {
  min-height: 44px;
  width: 100%;
  overflow-wrap: anywhere;
}
</style>
