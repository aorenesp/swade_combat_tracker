<script setup>
import { VChip } from "vuetify/components/VChip";
import { etiquetasEstado } from "../participantes/estados.js";

const estados = defineModel({ type: Array, required: true });
defineProps({ deshabilitado: Boolean });

const valoresHerido = [0, -1, -2, -3];
const otrosEstados = Object.entries(etiquetasEstado).filter(
  ([estado]) => estado !== "herido",
);

function activo(estado) {
  return estados.value.some((item) => item.estado === estado);
}

function valorHerido() {
  return estados.value.find((item) => item.estado === "herido")?.valor;
}

function alternar(estado) {
  const restantes = estados.value.filter((item) => item.estado !== estado);
  estados.value = activo(estado) ? restantes : [...restantes, { estado }];
}

// Herido es un único estado con valor: los chips son excluyentes.
function alternarHerido(valor) {
  const restantes = estados.value.filter((item) => item.estado !== "herido");
  estados.value =
    valorHerido() === valor
      ? restantes
      : [...restantes, { estado: "herido", valor }];
}
</script>

<template>
  <fieldset class="border-0 w-100">
    <legend class="text-subtitle-1 mb-2">Estados</legend>
    <div class="d-flex flex-wrap ga-2">
      <VChip
        v-for="valor in valoresHerido"
        :key="`herido${valor}`"
        role="checkbox"
        :aria-checked="valorHerido() === valor"
        :aria-label="`Herido ${valor}`"
        size="large"
        class="chip-estado"
        filter
        :color="valorHerido() === valor ? 'primary' : undefined"
        :variant="valorHerido() === valor ? 'flat' : 'outlined'"
        :disabled="deshabilitado"
        @click="alternarHerido(valor)"
      >
        Herido {{ valor }}
      </VChip>
      <VChip
        v-for="[estado, etiqueta] in otrosEstados"
        :key="estado"
        role="checkbox"
        :aria-checked="activo(estado)"
        :aria-label="etiqueta"
        size="large"
        class="chip-estado"
        filter
        :color="activo(estado) ? 'primary' : undefined"
        :variant="activo(estado) ? 'flat' : 'outlined'"
        :disabled="deshabilitado"
        @click="alternar(estado)"
      >
        {{ etiqueta }}
      </VChip>
    </div>
  </fieldset>
</template>

<style scoped>
.chip-estado {
  min-height: 44px;
}
</style>
