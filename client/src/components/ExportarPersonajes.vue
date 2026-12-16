<script setup>
import { ref } from "vue";
import { VAlert } from "vuetify/components/VAlert";
import { VBtn } from "vuetify/components/VBtn";
import { VCard, VCardActions, VCardText } from "vuetify/components/VCard";
import { VCheckbox } from "vuetify/components/VCheckbox";
import { VDialog } from "vuetify/components/VDialog";
import { exportarPersonajes } from "../api/personajes.js";
import IconoTipoPersonaje from "./IconoTipoPersonaje.vue";

const props = defineProps({ personajes: Array, deshabilitado: Boolean });
const abierto = ref(false);
const seleccion = ref([]);
const ocupado = ref(false);
const error = ref("");

function marcarTodos() {
  seleccion.value = props.personajes.map(({ id }) => id);
}

function abrir() {
  marcarTodos();
  error.value = "";
  abierto.value = true;
}

async function descargar() {
  ocupado.value = true;
  error.value = "";
  try {
    const url = URL.createObjectURL(await exportarPersonajes(seleccion.value));
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "personajes-swade.json";
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    abierto.value = false;
  } catch (fallo) {
    error.value = fallo.message;
  } finally {
    ocupado.value = false;
  }
}
</script>

<template>
  <VBtn
    prepend-icon="mdi-download"
    min-height="44"
    :disabled="deshabilitado || !personajes.length"
    @click="abrir"
    >Exportar</VBtn
  >
  <VDialog
    v-model="abierto"
    aria-label="Exportar personajes"
    :persistent="ocupado"
    max-width="560"
    scrollable
  >
    <VCard title="Exportar personajes">
      <VCardText>
        <VAlert v-if="error" type="error" class="mb-3">{{ error }}</VAlert>
        <VBtn
          variant="text"
          min-height="44"
          :disabled="ocupado"
          @click="
            seleccion.length === personajes.length
              ? (seleccion = [])
              : marcarTodos()
          "
        >
          {{
            seleccion.length === personajes.length
              ? "Desmarcar todos"
              : "Marcar todos"
          }}
        </VBtn>
        <VCheckbox
          v-for="personaje in personajes"
          :key="personaje.id"
          v-model="seleccion"
          :value="personaje.id"
          :disabled="ocupado"
          hide-details
        >
          <template #label>
            <IconoTipoPersonaje :tipo="personaje.tipo" size="28" class="me-2" />
            {{ personaje.nombre }}
          </template>
        </VCheckbox>
      </VCardText>
      <VCardActions class="flex-wrap">
        <VBtn min-height="44" :disabled="ocupado" @click="abierto = false"
          >Cancelar</VBtn
        >
        <VBtn
          color="primary"
          min-height="44"
          :disabled="!seleccion.length"
          :loading="ocupado"
          @click="descargar"
          >Descargar JSON</VBtn
        >
      </VCardActions>
    </VCard>
  </VDialog>
</template>
