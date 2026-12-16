<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { VAlert } from "vuetify/components/VAlert";
import { VBtn } from "vuetify/components/VBtn";
import { VCard, VCardActions, VCardText } from "vuetify/components/VCard";
import { VDialog } from "vuetify/components/VDialog";
import { VSelect } from "vuetify/components/VSelect";
import { VSnackbar } from "vuetify/components/VSnackbar";
import { VTextField } from "vuetify/components/VTextField";
import { obtenerCombate } from "../api/combates.js";
import {
  agregarParticipantes,
  crearGrupo,
  enfrentarParticipantes,
  guardarEstados,
  quitarEnfrentamiento,
  quitarGrupo,
  quitarParticipante,
  renombrarReplica,
} from "../api/participantes.js";
import { listarPersonajes } from "../api/personajes.js";
import { crearColaGuardado } from "../participantes/colaGuardado.js";
import FichaParticipante from "./FichaParticipante.vue";
import IconoTipoPersonaje from "./IconoTipoPersonaje.vue";
import SelectorEstados from "./SelectorEstados.vue";

const props = defineProps({ combate: { type: Object, required: true } });
const emit = defineEmits(["actualizar"]);
const catalogo = ref([]);
const errorCatalogo = ref("");
const errorAccion = ref("");
const errorActualizacion = ref("");
const ocupado = ref(false);
const dialogo = ref(null);
const grupoVisible = ref(null);
const grupoId = ref(null);
const objetivo = ref(null);
const personajeId = ref(null);
const cantidad = ref(1);
const nombreGrupo = ref("");
const estados = ref([]);
const nombreReplica = ref("");
const pila = ref([]);
const anadiendoAdversario = ref(false);
const avisoGuardado = ref(false);
const porId = computed(
  () => new Map(catalogo.value.map((personaje) => [personaje.id, personaje])),
);
const sueltos = computed(() =>
  props.combate.participantes.filter(
    (participante) => participante.grupo_id === null,
  ),
);
const grupoActivo = computed(() =>
  props.combate.grupos.find((grupo) => grupo.id === grupoVisible.value),
);
const seleccionado = computed(() => porId.value.get(personajeId.value));
const fichaActual = computed(() =>
  dialogo.value === "ficha"
    ? (props.combate.participantes.find(
        (participante) => participante.id === objetivo.value?.id,
      ) ?? objetivo.value)
    : null,
);
const adversarios = computed(() => fichaActual.value?.adversarios ?? []);
const candidatos = computed(() => {
  if (!fichaActual.value) return [];
  const yaEnfrentados = new Set(adversarios.value.map(({ id }) => id));
  return props.combate.participantes
    .filter(
      (participante) =>
        participante.id !== fichaActual.value.id &&
        !yaEnfrentados.has(participante.id),
    )
    .map((participante) => ({
      id: participante.id,
      nombre: nombreDe(participante),
    }));
});
const anterior = computed(() => {
  const entrada = pila.value.at(-1);
  return entrada
    ? props.combate.participantes.find(({ id }) => id === entrada.id)
    : null;
});
const duplicable = computed(
  () => seleccionado.value && seleccionado.value.tipo !== "comodin",
);
const disponibles = computed(() =>
  catalogo.value.filter(
    (personaje) =>
      personaje.tipo !== "comodin" ||
      !props.combate.participantes.some(
        (participante) => participante.personaje_id === personaje.id,
      ),
  ),
);
const puedeConfirmar = computed(() => {
  if (dialogo.value === "grupo") return Boolean(nombreGrupo.value.trim());
  if (dialogo.value === "personaje")
    return (
      seleccionado.value &&
      (!duplicable.value ||
        (Number.isSafeInteger(Number(cantidad.value)) &&
          Number(cantidad.value) >= 1))
    );
  return Boolean(objetivo.value);
});
const titulos = {
  elegir: "Añadir al combate",
  personaje: "Añadir personaje",
  grupo: "Crear grupo",
  quitarParticipante: "Quitar participante",
  quitarGrupo: "Borrar grupo",
  ficha: "Ficha de participante",
};

function nombreDe(participante) {
  const base =
    porId.value.get(participante.personaje_id)?.nombre ?? "Personaje";
  return (
    participante.nombre ??
    (participante.es_replica ? `${base} ${participante.numero}` : base)
  );
}

function miembros(grupo) {
  return props.combate.participantes.filter(
    (participante) => participante.grupo_id === grupo.id,
  );
}

async function cargarCatalogo() {
  errorCatalogo.value = "";
  try {
    catalogo.value = await listarPersonajes();
  } catch (error) {
    errorCatalogo.value = error.message;
  }
}

onMounted(cargarCatalogo);

const copiarEstados = (lista) =>
  lista.map(({ estado, valor }) =>
    estado === "herido" ? { estado, valor } : { estado },
  );

function reponerEstados(combate, id) {
  const participante = combate.participantes.find((item) => item.id === id);
  if (participante && dialogo.value === "ficha" && objetivo.value?.id === id)
    estados.value = copiarEstados(participante.estados);
}

const cola = crearColaGuardado({
  guardar: guardarEstados,
  async alFallar(id) {
    errorActualizacion.value = "";
    try {
      const actual = await obtenerCombate(props.combate.id);
      emit("actualizar", actual);
      reponerEstados(actual, id);
    } catch (error) {
      errorActualizacion.value = error.message;
    }
    avisoGuardado.value = true;
  },
  async alVaciar() {
    errorActualizacion.value = "";
    try {
      const actual = await obtenerCombate(props.combate.id);
      emit("actualizar", actual);
      if (!cola.ocupada() && objetivo.value)
        reponerEstados(actual, objetivo.value.id);
    } catch (error) {
      errorActualizacion.value = error.message;
    }
  },
});

function cambiarEstados(nuevos) {
  estados.value = nuevos;
  cola.encolar(objetivo.value.id, nuevos);
}

watch(dialogo, (valor) => {
  if (valor !== "ficha") pila.value = [];
});

function abrir(accion, destino = null) {
  errorAccion.value = "";
  anadiendoAdversario.value = false;
  objetivo.value = destino;
  grupoId.value = accion === "personaje" ? (destino?.id ?? null) : null;
  personajeId.value = null;
  cantidad.value = 1;
  nombreGrupo.value = "";
  if (accion === "ficha") {
    estados.value = copiarEstados(destino.estados);
    nombreReplica.value = destino.nombre ?? "";
  }
  dialogo.value = accion;
}

async function actualizar() {
  errorActualizacion.value = "";
  try {
    emit("actualizar", await obtenerCombate(props.combate.id));
  } catch (error) {
    errorActualizacion.value = error.message;
  }
}

function abrirAdversario(adversario) {
  const destino = props.combate.participantes.find(
    ({ id }) => id === adversario.id,
  );
  if (!destino) return;
  pila.value.push({
    id: objetivo.value.id,
    nombreReplica: nombreReplica.value,
  });
  abrir("ficha", destino);
}

function volver() {
  const entrada = pila.value.pop();
  const destino = props.combate.participantes.find(
    ({ id }) => id === entrada?.id,
  );
  if (!destino) return;
  abrir("ficha", destino);
  nombreReplica.value = entrada.nombreReplica;
}

async function cambiarAdversario(accion, rivalId) {
  if (ocupado.value || !rivalId) return;
  ocupado.value = true;
  errorAccion.value = "";
  try {
    const id = objetivo.value.id;
    if (accion === "anadir") await enfrentarParticipantes(id, rivalId);
    else await quitarEnfrentamiento(id, rivalId);
    anadiendoAdversario.value = false;
    await actualizar();
  } catch (error) {
    errorAccion.value = error.message;
  } finally {
    ocupado.value = false;
  }
}

async function guardarNombre() {
  const nombre = nombreReplica.value.trim();
  if (ocupado.value || !nombre) return;
  ocupado.value = true;
  errorAccion.value = "";
  try {
    const resultado = await renombrarReplica(objetivo.value.id, nombre);
    objetivo.value = { ...objetivo.value, ...resultado };
    await actualizar();
  } catch (error) {
    errorAccion.value = error.message;
  } finally {
    ocupado.value = false;
  }
}

async function confirmar() {
  if (dialogo.value === "ficha" || ocupado.value || !puedeConfirmar.value)
    return;
  ocupado.value = true;
  errorAccion.value = "";
  try {
    switch (dialogo.value) {
      case "personaje":
        await agregarParticipantes({
          combateId: props.combate.id,
          grupoId: grupoId.value,
          personajeId: personajeId.value,
          cantidad: duplicable.value ? Number(cantidad.value) : 1,
        });
        break;
      case "grupo":
        await crearGrupo(props.combate.id, nombreGrupo.value.trim());
        break;
      case "quitarParticipante":
        await quitarParticipante(objetivo.value.id);
        break;
      case "quitarGrupo":
        await quitarGrupo(objetivo.value.id);
        if (grupoVisible.value === objetivo.value.id) grupoVisible.value = null;
        break;
    }
    dialogo.value = null;
    await actualizar();
  } catch (error) {
    errorAccion.value = error.message;
  } finally {
    ocupado.value = false;
  }
}
</script>

<template>
  <section class="mt-6" aria-label="Participantes y grupos">
    <VAlert v-if="errorCatalogo" type="error" class="mb-3">
      {{ errorCatalogo }}
      <VBtn min-height="44" @click="cargarCatalogo">Reintentar catálogo</VBtn>
    </VAlert>
    <VAlert v-if="errorActualizacion" type="error" class="mb-3">
      {{ errorActualizacion }}
      <VBtn min-height="44" @click="actualizar">Actualizar combate</VBtn>
    </VAlert>
    <div class="d-flex align-center justify-space-between mb-3">
      <h2 class="text-h6">Tablero</h2>
      <VBtn
        icon="mdi-plus"
        color="primary"
        aria-label="Añadir al combate"
        :disabled="ocupado"
        @click="abrir('elegir')"
      />
    </div>
    <h2 class="text-h6">Participantes</h2>
    <p v-if="!sueltos.length">No hay participantes sueltos.</p>
    <div v-else class="d-flex flex-column ga-2 mt-2">
      <FichaParticipante
        v-for="participante in sueltos"
        :key="participante.id"
        :participante="participante"
        :nombre="nombreDe(participante)"
        :personaje="porId.get(participante.personaje_id)"
        :deshabilitado="ocupado"
        @abrir="abrir('ficha', participante)"
        @quitar="abrir('quitarParticipante', participante)"
      />
    </div>
    <h2 class="text-h6 mt-4">Grupos</h2>
    <p v-if="!combate.grupos.length">No hay grupos.</p>
    <div v-else class="d-flex flex-column ga-2 mt-2">
      <VCard v-for="grupo in combate.grupos" :key="grupo.id" variant="outlined">
        <VCardActions class="flex-wrap">
          <button
            type="button"
            class="grupo-nombre text-start me-auto"
            :disabled="ocupado"
            @click="grupoVisible = grupo.id"
          >
            {{ grupo.nombre }} ({{ miembros(grupo).length }})
          </button>
          <VBtn
            icon="mdi-plus"
            size="44"
            :disabled="ocupado"
            :aria-label="`Añadir a ${grupo.nombre}`"
            @click="abrir('personaje', grupo)"
          />
          <VBtn
            icon="mdi-minus"
            size="44"
            :disabled="ocupado"
            :aria-label="`Borrar ${grupo.nombre}`"
            @click="abrir('quitarGrupo', grupo)"
          />
        </VCardActions>
      </VCard>
    </div>
    <VDialog
      :model-value="Boolean(grupoActivo) && !dialogo"
      scrollable
      max-width="600"
      aria-label="Miembros del grupo"
      @update:model-value="!$event && (grupoVisible = null)"
    >
      <VCard v-if="grupoActivo" :title="grupoActivo.nombre">
        <VCardText>
          <p v-if="!miembros(grupoActivo).length">El grupo está vacío.</p>
          <div v-else class="d-flex flex-column ga-2">
            <FichaParticipante
              v-for="participante in miembros(grupoActivo)"
              :key="participante.id"
              :participante="participante"
              :nombre="nombreDe(participante)"
              :personaje="porId.get(participante.personaje_id)"
              :deshabilitado="ocupado"
              @abrir="abrir('ficha', participante)"
              @quitar="abrir('quitarParticipante', participante)"
            />
          </div>
        </VCardText>
        <VCardActions>
          <VBtn
            icon="mdi-plus"
            aria-label="Añadir personaje al grupo"
            @click="abrir('personaje', grupoActivo)"
          />
          <VBtn min-height="44" @click="grupoVisible = null">Cerrar grupo</VBtn>
        </VCardActions>
      </VCard>
    </VDialog>
    <VDialog
      :model-value="Boolean(dialogo)"
      :persistent="ocupado"
      :aria-label="titulos[dialogo]"
      max-width="480"
      @update:model-value="!$event && (dialogo = null)"
    >
      <VCard
        v-if="dialogo"
        :title="dialogo === 'ficha' ? undefined : titulos[dialogo]"
        class="text-break"
      >
        <template v-if="dialogo === 'ficha'" #title>
          <div class="d-flex align-center ga-3">
            <IconoTipoPersonaje
              :tipo="porId.get(objetivo.personaje_id)?.tipo"
              size="40"
            />
            <span class="text-wrap">{{ nombreDe(objetivo) }}</span>
          </div>
        </template>
        <VCardActions v-if="dialogo === 'elegir'" class="flex-wrap">
          <VBtn min-height="44" @click="abrir('personaje')">Personaje</VBtn>
          <VBtn min-height="44" @click="abrir('grupo')">Grupo</VBtn>
          <VBtn min-height="44" @click="dialogo = null">Cancelar</VBtn>
        </VCardActions>
        <form
          v-else
          class="d-flex flex-column formulario-dialogo"
          @submit.prevent="confirmar"
        >
          <VCardText class="overflow-y-auto">
            <template v-if="dialogo === 'ficha'">
              <VBtn
                v-if="anterior"
                type="button"
                variant="text"
                prepend-icon="mdi-arrow-left"
                min-height="44"
                class="mb-2"
                :disabled="ocupado"
                @click="volver"
                >Volver a {{ nombreDe(anterior) }}</VBtn
              >
              <img
                v-if="porId.get(objetivo.personaje_id)?.imagen_url"
                :src="porId.get(objetivo.personaje_id).imagen_url"
                :alt="`Imagen de ${nombreDe(objetivo)}`"
                class="retrato-grande d-block mb-3"
                referrerpolicy="no-referrer"
              />
              <template v-if="objetivo.es_replica">
                <VTextField
                  v-model="nombreReplica"
                  label="Nombre propio (opcional)"
                  :disabled="ocupado"
                />
                <VBtn
                  type="button"
                  min-height="44"
                  variant="tonal"
                  class="mb-3"
                  :disabled="
                    ocupado ||
                    !nombreReplica.trim() ||
                    nombreReplica.trim() === objetivo.nombre
                  "
                  @click="guardarNombre"
                  >Guardar nombre</VBtn
                >
              </template>
              <SelectorEstados
                :model-value="estados"
                @update:model-value="cambiarEstados"
              />
              <section class="mt-4" aria-label="Adversarios">
                <h3 class="text-subtitle-1 mb-2">Adversarios</h3>
                <p v-if="!adversarios.length">Sin adversarios.</p>
                <ul v-else class="lista-adversarios">
                  <li
                    v-for="adversario in adversarios"
                    :key="adversario.id"
                    class="d-flex align-center ga-1"
                  >
                    <VBtn
                      type="button"
                      variant="text"
                      min-height="44"
                      class="me-auto text-none"
                      :disabled="ocupado"
                      @click="abrirAdversario(adversario)"
                      >{{ adversario.nombre }}</VBtn
                    >
                    <VBtn
                      type="button"
                      icon="mdi-minus"
                      size="44"
                      variant="text"
                      :aria-label="`Quitar a ${adversario.nombre} como adversario`"
                      :disabled="ocupado"
                      @click="cambiarAdversario('quitar', adversario.id)"
                    />
                  </li>
                </ul>
                <VBtn
                  v-if="!anadiendoAdversario"
                  type="button"
                  variant="tonal"
                  prepend-icon="mdi-sword-cross"
                  min-height="44"
                  :disabled="ocupado || !candidatos.length"
                  @click="anadiendoAdversario = true"
                  >Añadir adversario</VBtn
                >
                <VSelect
                  v-else
                  label="Nuevo adversario"
                  :items="candidatos"
                  item-title="nombre"
                  item-value="id"
                  :model-value="null"
                  :disabled="ocupado"
                  @update:model-value="cambiarAdversario('anadir', $event)"
                />
              </section>
            </template>
            <template v-else-if="dialogo === 'personaje'">
              <VSelect
                v-model="personajeId"
                label="Personaje"
                :items="disponibles"
                item-title="nombre"
                item-value="id"
                no-data-text="No hay personajes disponibles"
                :disabled="ocupado"
                @update:model-value="cantidad = 1"
              />
              <VTextField
                v-if="duplicable"
                v-model="cantidad"
                label="Cantidad de réplicas"
                type="number"
                min="1"
                step="1"
                required
                :disabled="ocupado"
              />
            </template>
            <VTextField
              v-else-if="dialogo === 'grupo'"
              v-model="nombreGrupo"
              label="Nombre del grupo"
              required
              :disabled="ocupado"
            />
            <p v-else-if="dialogo === 'quitarGrupo'">
              ¿Borrar «{{ objetivo.nombre }}» y quitar a todos sus miembros del
              combate?
            </p>
            <p v-else>¿Quitar a «{{ nombreDe(objetivo) }}» del combate?</p>
            <VAlert v-if="errorAccion" type="error">{{ errorAccion }}</VAlert>
          </VCardText>
          <VCardActions v-if="dialogo === 'ficha'">
            <VBtn type="button" min-height="44" @click="dialogo = null"
              >Cerrar</VBtn
            >
          </VCardActions>
          <VCardActions v-else class="flex-wrap">
            <VBtn min-height="44" :disabled="ocupado" @click="dialogo = null"
              >Cancelar</VBtn
            >
            <VBtn
              type="submit"
              min-height="44"
              :color="dialogo.startsWith('quitar') ? 'error' : 'primary'"
              :disabled="!puedeConfirmar"
              :loading="ocupado"
            >
              {{
                dialogo.startsWith("quitar")
                  ? "Confirmar"
                  : dialogo === "grupo"
                    ? "Crear grupo"
                    : "Añadir"
              }}
            </VBtn>
          </VCardActions>
        </form>
      </VCard>
    </VDialog>
    <VSnackbar v-model="avisoGuardado" timeout="4000" color="error">
      No se pudo guardar el estado. Se muestra el estado actual.
    </VSnackbar>
  </section>
</template>

<style scoped>
.grupo-nombre {
  min-height: 44px;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.formulario-dialogo {
  min-height: 0;
}
.lista-adversarios {
  list-style: none;
  padding: 0;
}
.retrato-grande {
  width: min(100%, 240px);
  aspect-ratio: 1;
  object-fit: contain;
}
</style>
