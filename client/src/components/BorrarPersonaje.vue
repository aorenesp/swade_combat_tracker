<script setup>
import { ref } from "vue";
import { VAlert } from "vuetify/components/VAlert";
import { VBtn } from "vuetify/components/VBtn";
import { VCard, VCardActions, VCardText } from "vuetify/components/VCard";
import { VDialog } from "vuetify/components/VDialog";
import { eliminarPersonaje } from "../api/personajes.js";

const props = defineProps({ personaje: { type: Object, required: true }, deshabilitado: Boolean });
const emit = defineEmits(["borrado"]);
const abierto = ref(false);
const borrando = ref(false);
const mensaje = ref("");
const combates = ref([]);

function abrir() {
  mensaje.value = "";
  combates.value = [];
  abierto.value = true;
}

async function borrar() {
  if (borrando.value) return;
  borrando.value = true;
  mensaje.value = "";
  try {
    await eliminarPersonaje(props.personaje.id);
    abierto.value = false;
    emit("borrado");
  } catch (error) {
    mensaje.value = error.message;
    combates.value = error.estado === 409 ? error.datos?.combates ?? [] : [];
  } finally {
    borrando.value = false;
  }
}
</script>

<template>
  <VDialog v-model="abierto" max-width="480" :persistent="borrando" aria-label="Borrar personaje">
    <template #activator="{ props: activador }">
      <VBtn v-bind="activador" variant="text" color="error" min-height="44" :disabled="deshabilitado" @click="abrir">
        Borrar personaje
      </VBtn>
    </template>
    <VCard title="Borrar personaje">
      <VCardText>
        <p>¿Borrar a {{ personaje.nombre }} del catálogo?</p>
        <VAlert v-if="mensaje" type="error" class="mt-3">
          {{ mensaje }}
          <template v-if="combates.length">
            <ul class="ms-5 my-2" aria-label="Combates afectados">
              <li v-for="combate in combates" :key="combate.id">{{ combate.nombre }}</li>
            </ul>
            <p>Quita el personaje de esos combates antes de borrarlo.</p>
          </template>
        </VAlert>
      </VCardText>
      <VCardActions class="flex-wrap ga-2">
        <VBtn min-height="44" :disabled="borrando" @click="abierto = false">
          {{ combates.length ? "Cerrar" : "Cancelar" }}
        </VBtn>
        <VBtn v-if="!combates.length" color="error" min-height="44" :loading="borrando" @click="borrar">
          Confirmar borrado
        </VBtn>
      </VCardActions>
    </VCard>
  </VDialog>
</template>