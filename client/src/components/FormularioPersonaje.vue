<script setup>
import { computed, ref, watch } from "vue";
import { VBtn } from "vuetify/components/VBtn";
import { VIcon } from "vuetify/components/VIcon";
import { VTextField } from "vuetify/components/VTextField";
import { iconosTipoPersonaje, tiposPersonaje } from "../personajes/tipos.js";

const props = defineProps({ personaje: Object, guardando: Boolean });
const emit = defineEmits(["guardar"]);
const nombre = ref(props.personaje?.nombre ?? "");
const tipo = ref(props.personaje?.tipo ?? null);
const imagenUrl = ref(props.personaje?.imagen_url ?? "");
const urlVistaPrevia = computed(() => imagenUrl.value.trim());
const errorImagen = ref(false);
const tipos = Object.entries(tiposPersonaje).map(([value, title]) => ({
  value,
  title,
  icono: iconosTipoPersonaje[value],
}));

watch(urlVistaPrevia, () => {
  errorImagen.value = false;
});

function guardar() {
  const nombreLimpio = nombre.value.trim();
  if (!nombreLimpio || !tipo.value || props.guardando) return;
  emit("guardar", {
    nombre: nombreLimpio,
    tipo: tipo.value,
    imagenUrl: imagenUrl.value.trim() || null,
  });
}
</script>

<template>
  <form @submit.prevent="guardar">
    <VTextField
      v-model="nombre"
      label="Nombre"
      required
      :disabled="guardando"
    />
    <div
      role="radiogroup"
      aria-label="Tipo"
      aria-required="true"
      class="d-flex flex-wrap ga-2 mb-4"
    >
      <VBtn
        v-for="opcion in tipos"
        :key="opcion.value"
        stacked
        role="radio"
        :aria-checked="tipo === opcion.value"
        :color="tipo === opcion.value ? 'primary' : undefined"
        :variant="tipo === opcion.value ? 'flat' : 'outlined'"
        min-width="96"
        height="72"
        :disabled="guardando"
        @click="tipo = opcion.value"
      >
        <VIcon :icon="opcion.icono" size="28" />
        {{ opcion.title }}
      </VBtn>
    </div>
    <VTextField
      v-model="imagenUrl"
      label="URL de imagen (opcional)"
      :disabled="guardando"
    />
    <div v-if="urlVistaPrevia" class="mb-4">
      <p v-if="errorImagen" role="status">No se pudo cargar la imagen.</p>
      <img
        v-else
        :key="urlVistaPrevia"
        :src="urlVistaPrevia"
        :alt="
          nombre.trim() ? `Imagen de ${nombre.trim()}` : 'Imagen del personaje'
        "
        class="vista-previa d-block rounded"
        referrerpolicy="no-referrer"
        @error="errorImagen = true"
      />
    </div>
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

<style scoped>
.vista-previa {
  width: min(100%, 240px);
  aspect-ratio: 1;
  object-fit: contain;
}
</style>
