<script setup>
import { ref, watch } from "vue";
import { useRouter } from "vue-router";
import { VAlert } from "vuetify/components/VAlert";
import { VBtn } from "vuetify/components/VBtn";
import {
  actualizarPersonaje,
  crearPersonaje,
  obtenerPersonaje,
} from "../api/personajes.js";
import BorrarPersonaje from "../components/BorrarPersonaje.vue";
import FormularioPersonaje from "../components/FormularioPersonaje.vue";

const props = defineProps({ id: String });
const router = useRouter();
const personaje = ref(null);
const mensajeError = ref("");
const errorAlGuardar = ref("");
const guardando = ref(false);

watch(
  () => props.id,
  async (id, _, alInvalidar) => {
    let vigente = true;
    alInvalidar(() => {
      vigente = false;
    });
    personaje.value = null;
    mensajeError.value = "";
    errorAlGuardar.value = "";
    if (!id) return;

    try {
      const resultado = await obtenerPersonaje(id);
      if (vigente) personaje.value = resultado;
    } catch (error) {
      if (vigente) mensajeError.value = error.message;
    }
  },
  { immediate: true },
);

function volver() {
  return router.push("/personajes");
}

async function guardar(datos) {
  if (guardando.value) return;
  guardando.value = true;
  errorAlGuardar.value = "";
  try {
    if (props.id) await actualizarPersonaje(props.id, datos);
    else await crearPersonaje(datos);
    await volver();
  } catch (error) {
    errorAlGuardar.value = error.message;
  } finally {
    guardando.value = false;
  }
}
</script>

<template>
  <VBtn
    to="/personajes"
    prepend-icon="mdi-arrow-left"
    variant="text"
    min-height="44"
    :disabled="guardando"
    class="mb-4"
  >
    Volver a personajes
  </VBtn>
  <VAlert v-if="mensajeError" type="error">{{ mensajeError }}</VAlert>
  <p v-else-if="id && !personaje" role="status">Cargando personaje…</p>
  <template v-else>
    <h1 class="text-h5 mb-4">{{ personaje?.nombre ?? "Nuevo personaje" }}</h1>
    <VAlert v-if="errorAlGuardar" type="error" class="mb-4">{{
      errorAlGuardar
    }}</VAlert>
    <FormularioPersonaje
      :key="id"
      :personaje="personaje"
      :guardando="guardando"
      @guardar="guardar"
    />
    <BorrarPersonaje
      v-if="personaje"
      :key="personaje.id"
      :personaje="personaje"
      :deshabilitado="guardando"
      class="mt-4"
      @borrado="volver"
    />
  </template>
</template>
