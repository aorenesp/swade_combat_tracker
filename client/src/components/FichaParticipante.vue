<script setup>
import { VAvatar } from "vuetify/components/VAvatar";
import { VBtn } from "vuetify/components/VBtn";
import { VCard, VCardText } from "vuetify/components/VCard";
import { VChip } from "vuetify/components/VChip";
import { VIcon } from "vuetify/components/VIcon";
import { coloresEstado, etiquetasEstado } from "../participantes/estados.js";
import IconoTipoPersonaje from "./IconoTipoPersonaje.vue";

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
        <div class="d-flex align-center ga-2 mb-2">
          <IconoTipoPersonaje :tipo="personaje?.tipo" size="32" />
          <button
            type="button"
            class="ficha-nombre text-start text-subtitle-1 font-weight-medium"
            :disabled="deshabilitado"
            @click="$emit('abrir')"
          >
            {{ nombre }}
          </button>
        </div>
        <div class="d-flex flex-wrap ga-1">
          <VChip
            v-if="!participante.estados.length"
            size="small"
            :color="coloresEstado.sano"
            variant="flat"
            >Sano</VChip
          >
          <VChip
            v-for="estado in participante.estados"
            :key="estado.estado"
            size="small"
            :color="coloresEstado[estado.estado]"
            :variant="coloresEstado[estado.estado] ? 'flat' : 'tonal'"
          >
            {{ etiquetasEstado[estado.estado]
            }}{{ estado.estado === "herido" ? ` ${estado.valor}` : "" }}
          </VChip>
          <VChip
            v-if="participante.adversarios?.length"
            size="small"
            prepend-icon="mdi-sword-cross"
          >
            Enzarzado ({{ participante.adversarios.length }})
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
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
