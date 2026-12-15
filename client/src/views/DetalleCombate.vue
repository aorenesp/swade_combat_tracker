<script setup>
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { VAlert } from "vuetify/components/VAlert";
import { VBtn } from "vuetify/components/VBtn";
import { VCard, VCardActions, VCardText } from "vuetify/components/VCard";
import { VDialog } from "vuetify/components/VDialog";
import { VTextField } from "vuetify/components/VTextField";
import TableroCombate from "../components/TableroCombate.vue";
import {
  crearCombate,
  eliminarCombate,
  obtenerCombate,
  renombrarCombate,
} from "../api/combates.js";

const props = defineProps({ id: String });
const route = useRoute();
const router = useRouter();
const combate = ref(null);
const nombre = ref("");
const dialogo = ref(null);
const ocupado = ref(false);
const errorCarga = ref("");
const errorAccion = ref("");
const nombreLimpio = computed(() => nombre.value.trim());

watch(
  () => props.id,
  async (id, anterior, alInvalidar) => {
    let vigente = true;
    alInvalidar(() => {
      vigente = false;
    });
    combate.value = null;
    dialogo.value = null;
    nombre.value = "";
    errorCarga.value = "";
    errorAccion.value = "";
    if (!id) return;
    try {
      const resultado = await obtenerCombate(id);
      if (vigente) combate.value = resultado;
    } catch (error) {
      if (vigente) errorCarga.value = error.message;
    }
  },
  { immediate: true },
);

function abrir(accion) {
  nombre.value = combate.value.nombre;
  errorAccion.value = "";
  dialogo.value = accion;
}

async function confirmar() {
  const accion = dialogo.value;
  if (ocupado.value || (accion !== "borrar" && !nombreLimpio.value)) return;
  const rutaActual = route.fullPath;
  const id = props.id;
  ocupado.value = true;
  errorAccion.value = "";
  try {
    if (!id) {
      const creado = await crearCombate(nombreLimpio.value);
      if (route.fullPath === rutaActual)
        await router.replace(`/combates/${creado.id}`);
    } else if (accion === "renombrar") {
      const actualizado = await renombrarCombate(id, nombreLimpio.value);
      if (route.fullPath === rutaActual) {
        combate.value = { ...combate.value, ...actualizado };
        dialogo.value = null;
      }
    } else if (accion === "borrar") {
      await eliminarCombate(id);
      if (route.fullPath === rutaActual) await router.replace("/combates");
    }
  } catch (error) {
    if (route.fullPath === rutaActual) errorAccion.value = error.message;
  } finally {
    ocupado.value = false;
  }
}
</script>

<template>
  <VBtn
    to="/combates"
    prepend-icon="mdi-arrow-left"
    variant="text"
    min-height="44"
    class="mb-4"
    :disabled="ocupado"
  >
    Volver a combates
  </VBtn>
  <template v-if="!id">
    <h1 class="text-h5 mb-4">Crear combate</h1>
    <VAlert v-if="errorAccion" type="error" class="mb-4">{{
      errorAccion
    }}</VAlert>
    <form @submit.prevent="confirmar">
      <VTextField
        v-model="nombre"
        label="Nombre del combate"
        required
        :disabled="ocupado"
      />
      <VBtn
        type="submit"
        color="primary"
        min-height="44"
        :loading="ocupado"
        :disabled="!nombreLimpio"
      >
        Crear combate
      </VBtn>
    </form>
  </template>
  <VAlert v-else-if="errorCarga" type="error">{{ errorCarga }}</VAlert>
  <p v-else-if="!combate" role="status">Cargando combate...</p>
  <template v-else>
    <h1 class="text-h5 mb-4 text-break">{{ combate.nombre }}</h1>
    <div class="d-flex flex-wrap ga-2">
      <VBtn
        prepend-icon="mdi-pencil"
        variant="tonal"
        min-height="44"
        @click="abrir('renombrar')"
      >
        Renombrar
      </VBtn>
      <VBtn
        prepend-icon="mdi-delete-outline"
        variant="text"
        color="error"
        min-height="44"
        @click="abrir('borrar')"
      >
        Borrar combate
      </VBtn>
    </div>
    <TableroCombate
      :key="combate.id"
      :combate="combate"
      @actualizar="combate = $event"
    />
    <VDialog
      :model-value="dialogo !== null"
      :persistent="ocupado"
      :aria-label="
        dialogo === 'borrar' ? 'Borrar combate' : 'Renombrar combate'
      "
      max-width="480"
      @update:model-value="!$event && (dialogo = null)"
    >
      <VCard
        :title="dialogo === 'borrar' ? 'Borrar combate' : 'Renombrar combate'"
      >
        <form @submit.prevent="confirmar">
          <VCardText>
            <template v-if="dialogo === 'borrar'">
              <p class="text-break">¿Borrar «{{ combate.nombre }}»?</p>
              <p>
                También se borrarán sus grupos, participantes y estados. No se
                puede deshacer.
              </p>
            </template>
            <VTextField
              v-else
              v-model="nombre"
              label="Nuevo nombre"
              required
              :disabled="ocupado"
            />
            <VAlert v-if="errorAccion" type="error" class="mt-3">{{
              errorAccion
            }}</VAlert>
          </VCardText>
          <VCardActions class="flex-wrap ga-2">
            <VBtn min-height="44" :disabled="ocupado" @click="dialogo = null"
              >Cancelar</VBtn
            >
            <VBtn
              type="submit"
              min-height="44"
              :color="dialogo === 'borrar' ? 'error' : 'primary'"
              :loading="ocupado"
              :disabled="
                dialogo === 'renombrar' &&
                (!nombreLimpio || nombreLimpio === combate.nombre)
              "
            >
              {{
                dialogo === "borrar" ? "Confirmar borrado" : "Guardar nombre"
              }}
            </VBtn>
          </VCardActions>
        </form>
      </VCard>
    </VDialog>
  </template>
</template>
