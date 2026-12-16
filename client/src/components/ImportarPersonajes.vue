<script setup>
import { computed, ref } from "vue";
import { VAlert } from "vuetify/components/VAlert";
import { VBtn } from "vuetify/components/VBtn";
import { VCard, VCardActions, VCardText } from "vuetify/components/VCard";
import { VCheckbox } from "vuetify/components/VCheckbox";
import { VChip } from "vuetify/components/VChip";
import { VDialog } from "vuetify/components/VDialog";
import { VFileInput } from "vuetify/components/VFileInput";
import { VSelect } from "vuetify/components/VSelect";
import { VTextField } from "vuetify/components/VTextField";
import {
  confirmarImportacion,
  previsualizarImportacion,
} from "../api/personajes.js";
import { tiposPersonaje } from "../personajes/tipos.js";

const props = defineProps({ personajes: Array, deshabilitado: Boolean });
const emit = defineEmits(["actualizar"]);
const abierto = ref(false);
const archivo = ref(null);
const filas = ref([]);
const ocupado = ref(false);
const error = ref("");
const conflicto = ref(false);
const resumen = ref(null);
const opciones = [
  { title: "Saltar", value: "saltar" },
  { title: "Cambiar nombre", value: "renombrar" },
];
const etiquetas = {
  nuevo: "Nuevo",
  duplicado: "Duplicado",
  no_valido: "No válido",
};

const erroresNombre = computed(() =>
  filas.value.map((fila) => {
    if (fila.accion !== "renombrar") return "";
    const nombre = fila.nombreNuevo.trim();
    if (!nombre) return "Escribe un nombre.";
    if (
      props.personajes.some(
        (personaje) =>
          personaje.nombre === nombre && personaje.tipo === fila.tipo,
      )
    ) {
      return "Ya hay un personaje con ese nombre y tipo.";
    }
    if (
      filas.value.some(
        (otra) =>
          otra !== fila &&
          otra.tipo === fila.tipo &&
          ((otra.accion === "importar" && otra.nombre === nombre) ||
            (otra.accion === "renombrar" &&
              otra.nombreNuevo.trim() === nombre)),
      )
    )
      return "Ese nombre ya está seleccionado para este tipo en el fichero.";
    return "";
  }),
);

function abrir() {
  archivo.value = null;
  filas.value = [];
  error.value = "";
  conflicto.value = false;
  resumen.value = null;
  abierto.value = true;
}

async function previsualizar(valor) {
  archivo.value = Array.isArray(valor) ? valor[0] : valor;
  filas.value = [];
  error.value = "";
  conflicto.value = false;
  resumen.value = null;
  if (!archivo.value) return;
  if (archivo.value.size > 1024 * 1024) {
    error.value = "El fichero supera el límite de 1 MB.";
    return;
  }
  ocupado.value = true;
  try {
    const texto = await archivo.value.text();
    let fichero;
    try {
      fichero = JSON.parse(texto);
    } catch {
      throw new Error("El fichero no contiene un JSON válido.");
    }
    const { personajes } = await previsualizarImportacion(fichero);
    filas.value = personajes.map((fila) => ({
      ...fila,
      accion: fila.estado === "nuevo" ? "importar" : "saltar",
      nombreNuevo:
        fila.estado === "duplicado" ? `${fila.nombre} (importado)` : "",
    }));
    if (!filas.value.length) error.value = "El fichero no contiene personajes.";
  } catch (fallo) {
    error.value = fallo.message;
  } finally {
    ocupado.value = false;
  }
}

async function confirmar() {
  ocupado.value = true;
  error.value = "";
  try {
    resumen.value = await confirmarImportacion(
      filas.value.map(({ nombre, tipo, imagen_url, accion, nombreNuevo }) => ({
        nombre,
        tipo,
        imagen_url,
        accion,
        ...(accion === "renombrar" ? { nombreNuevo: nombreNuevo.trim() } : {}),
      })),
    );
    emit("actualizar");
  } catch (fallo) {
    error.value = fallo.message;
    if (fallo.estado === 409) {
      conflicto.value = true;
      emit("actualizar");
    }
  } finally {
    ocupado.value = false;
  }
}
</script>

<template>
  <VBtn
    prepend-icon="mdi-upload"
    min-height="44"
    :disabled="deshabilitado"
    @click="abrir"
    >Importar</VBtn
  >
  <VDialog
    v-model="abierto"
    aria-label="Importar personajes"
    :persistent="ocupado"
    max-width="640"
    scrollable
  >
    <VCard title="Importar personajes">
      <VCardText>
        <VAlert v-if="resumen" type="success" role="status">
          Importados: {{ resumen.importados }}. Omitidos:
          {{ resumen.omitidos }}. No válidos: {{ resumen.noValidos }}.
        </VAlert>
        <template v-else>
          <VFileInput
            :model-value="archivo"
            label="Fichero JSON"
            accept=".json,application/json"
            :disabled="ocupado"
            :loading="ocupado"
            @update:model-value="previsualizar"
          />
          <VAlert v-if="error" type="error" class="mb-3">{{ error }}</VAlert>
          <VBtn
            v-if="conflicto"
            min-height="44"
            :disabled="ocupado"
            @click="previsualizar(archivo)"
            >Actualizar vista previa</VBtn
          >
          <div
            v-for="(fila, indice) in filas"
            :key="indice"
            class="border-b py-3 text-break"
          >
            <div class="d-flex flex-wrap align-center ga-2">
              <strong>{{
                typeof fila.nombre === "string" && fila.nombre.trim()
                  ? fila.nombre
                  : "Sin nombre"
              }}</strong>
              <span v-if="tiposPersonaje[fila.tipo]">{{
                tiposPersonaje[fila.tipo]
              }}</span>
              <VChip
                size="small"
                :color="
                  fila.estado === 'nuevo'
                    ? 'success'
                    : fila.estado === 'duplicado'
                      ? 'warning'
                      : 'error'
                "
              >
                {{ etiquetas[fila.estado] }}
              </VChip>
            </div>
            <p v-if="fila.motivo" class="mt-2">{{ fila.motivo }}</p>
            <VCheckbox
              v-if="fila.estado === 'nuevo'"
              v-model="fila.accion"
              true-value="importar"
              false-value="saltar"
              :label="`Importar a ${fila.nombre}`"
              :disabled="ocupado"
              hide-details
            />
            <template v-else-if="fila.estado === 'duplicado'">
              <VSelect
                v-model="fila.accion"
                label="Acción para el duplicado"
                :items="opciones"
                :disabled="ocupado"
                class="mt-2"
                hide-details
              />
              <VTextField
                v-if="fila.accion === 'renombrar'"
                v-model="fila.nombreNuevo"
                label="Nombre nuevo"
                :error-messages="erroresNombre[indice]"
                :disabled="ocupado"
                class="mt-2"
              />
            </template>
          </div>
        </template>
      </VCardText>
      <VCardActions class="flex-wrap">
        <VBtn min-height="44" :disabled="ocupado" @click="abierto = false">{{
          resumen ? "Cerrar" : "Cancelar"
        }}</VBtn>
        <VBtn
          v-if="!resumen"
          color="primary"
          min-height="44"
          :loading="ocupado"
          :disabled="!filas.length || conflicto || erroresNombre.some(Boolean)"
          @click="confirmar"
          >Confirmar importación</VBtn
        >
      </VCardActions>
    </VCard>
  </VDialog>
</template>
