<script setup>
import { VCheckbox } from "vuetify/components/VCheckbox";
import { VSelect } from "vuetify/components/VSelect";
import { etiquetasEstado } from "../participantes/estados.js";

const estados = defineModel({ type: Array, required: true });
defineProps({ deshabilitado: Boolean });

function cambiar(estado, activo) {
  const restantes = estados.value.filter((item) => item.estado !== estado);
  estados.value = activo
    ? [...restantes, estado === "herido" ? { estado, valor: 0 } : { estado }]
    : restantes;
}

function cambiarHerida(valor) {
  estados.value = estados.value.map((item) =>
    item.estado === "herido" ? { estado: "herido", valor } : item,
  );
}
</script>

<template>
  <fieldset class="border-0 w-100">
    <legend class="text-subtitle-1">Estados</legend>
    <template v-for="(etiqueta, estado) in etiquetasEstado" :key="estado">
      <VCheckbox
        :label="etiqueta"
        :model-value="estados.some((item) => item.estado === estado)"
        :disabled="deshabilitado"
        hide-details
        @update:model-value="cambiar(estado, $event)"
      />
      <VSelect
        v-if="
          estado === 'herido' &&
          estados.some((item) => item.estado === 'herido')
        "
        label="Valor de Herido"
        :items="[0, -1, -2, -3]"
        :model-value="estados.find((item) => item.estado === 'herido').valor"
        :disabled="deshabilitado"
        @update:model-value="cambiarHerida"
      />
    </template>
  </fieldset>
</template>
