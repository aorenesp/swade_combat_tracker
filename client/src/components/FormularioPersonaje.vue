<script setup>
import { ref } from "vue";
import { VBtn } from "vuetify/components/VBtn";
import { VSelect } from "vuetify/components/VSelect";
import { VTextField } from "vuetify/components/VTextField";
import { tiposPersonaje } from "../personajes/tipos.js";

const props = defineProps({ personaje: Object, guardando: Boolean });
const emit = defineEmits(["guardar"]);
const nombre = ref(props.personaje?.nombre ?? "");
const tipo = ref(props.personaje?.tipo ?? null);
const imagenUrl = ref(props.personaje?.imagen_url ?? "");
const tipos = Object.entries(tiposPersonaje).map(([value, title]) => ({ value, title }));

function guardar() {
  const nombreLimpio = nombre.value.trim();
  if (!nombreLimpio || !tipo.value || props.guardando) return;
  emit("guardar", { nombre: nombreLimpio, tipo: tipo.value, imagenUrl: imagenUrl.value.trim() || null });
}
</script>

<template>
  <form @submit.prevent="guardar">
    <VTextField v-model="nombre" label="Nombre" required :disabled="guardando" />
    <VSelect v-model="tipo" label="Tipo" :items="tipos" aria-required="true" :disabled="guardando" />
    <VTextField v-model="imagenUrl" label="URL de imagen (opcional)" :disabled="guardando" />
    <VBtn
      type="submit"
      color="primary"
      min-height="44"
      :loading="guardando"
      :disabled="!nombre.trim() || !tipo"
    >
      Guardar
    </VBtn>
  </form>
</template>