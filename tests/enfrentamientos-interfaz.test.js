// @vitest-environment jsdom
import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FichaParticipante from "../client/src/components/FichaParticipante.vue";
import TableroCombate from "../client/src/components/TableroCombate.vue";
import {
  enfrentarParticipantes,
  quitarEnfrentamiento,
} from "../client/src/api/participantes.js";
import { obtenerCombate } from "../client/src/api/combates.js";
import { listarPersonajes } from "../client/src/api/personajes.js";

vi.mock("../client/src/api/participantes.js", () => ({
  agregarParticipantes: vi.fn(),
  crearGrupo: vi.fn(),
  enfrentarParticipantes: vi.fn(),
  guardarEstados: vi.fn(),
  quitarEnfrentamiento: vi.fn(),
  quitarGrupo: vi.fn(),
  quitarParticipante: vi.fn(),
  renombrarReplica: vi.fn(),
}));
vi.mock("../client/src/api/combates.js", () => ({ obtenerCombate: vi.fn() }));
vi.mock("../client/src/api/personajes.js", () => ({
  listarPersonajes: vi.fn(),
}));

const contenedor = { template: "<div><slot /></div>" };
const boton = { template: "<button type='button'><slot /></button>" };
const stubs = {
  VAvatar: contenedor,
  VAlert: contenedor,
  VBtn: boton,
  VCard: { template: "<div><slot name='title' /><slot /></div>" },
  VCardText: contenedor,
  VCardActions: contenedor,
  VChip: contenedor,
  VIcon: true,
  VTooltip: contenedor,
  VTextField: true,
  VSnackbar: true,
  VDialog: {
    props: ["modelValue"],
    template: "<div><div v-if='modelValue' role='dialog'><slot /></div></div>",
  },
  VSelect: {
    props: ["items", "label"],
    emits: ["update:modelValue"],
    template: `<select :aria-label="label" @change="$emit('update:modelValue', Number($event.target.value))"><option v-for="item in items" :key="item.id" :value="item.id">{{ item.nombre }}</option></select>`,
  },
  SelectorEstados: true,
};

const catalogo = [
  { id: 10, nombre: "Pirata", tipo: "extra" },
  { id: 11, nombre: "Capitana", tipo: "comodin" },
];
const pirata1 = {
  id: 1,
  personaje_id: 10,
  grupo_id: null,
  es_replica: 1,
  numero: 1,
  nombre: null,
  estados: [],
  adversarios: [{ id: 2, nombre: "Pirata 2" }],
};
const pirata2 = {
  ...pirata1,
  id: 2,
  numero: 2,
  adversarios: [{ id: 1, nombre: "Pirata 1" }],
};
const capitana = {
  id: 3,
  personaje_id: 11,
  grupo_id: null,
  es_replica: 0,
  numero: null,
  nombre: null,
  estados: [],
  adversarios: [],
};
const combate = {
  id: 1,
  nombre: "Puerto",
  grupos: [],
  participantes: [pirata1, pirata2, capitana],
};

async function montar() {
  const vista = mount(TableroCombate, {
    props: { combate },
    global: { stubs },
  });
  await flushPromises();
  return vista;
}

const abrirFicha = (vista, nombre) =>
  vista
    .findAll(".ficha-nombre")
    .find((elemento) => elemento.text() === nombre)
    .trigger("click");
const dialogo = (vista) => vista.get('[role="dialog"]');
const pulsar = (vista, texto) =>
  dialogo(vista)
    .findAll("button")
    .find((elemento) => elemento.text() === texto)
    .trigger("click");

beforeEach(() => {
  vi.resetAllMocks();
  listarPersonajes.mockResolvedValue(catalogo);
  obtenerCombate.mockResolvedValue(combate);
});

describe("Enzarzado", () => {
  it("el chip muestra el número de adversarios y no aparece con cero", () => {
    const base = { estados: [] };
    const montarFicha = (participante) =>
      mount(FichaParticipante, {
        props: { nombre: "Pirata 1", participante },
        global: { stubs },
      });
    expect(
      montarFicha({ ...base, adversarios: [{ id: 2 }, { id: 3 }] }).text(),
    ).toContain("Enzarzado (2)");
    expect(montarFicha({ ...base, adversarios: [] }).text()).not.toContain(
      "Enzarzado",
    );
    expect(montarFicha(base).text()).not.toContain("Enzarzado");
  });

  it("el tablero marca a ambos adversarios y no a quien no tiene", async () => {
    const vista = await montar();
    expect(vista.text().match(/Enzarzado \(1\)/g)).toHaveLength(2);
    expect(vista.text()).not.toContain("Enzarzado (0)");
  });
});

describe("Adversarios en la ficha", () => {
  it("navega a la ficha del adversario y vuelve con el enlace", async () => {
    const vista = await montar();
    await abrirFicha(vista, "Pirata 1");
    expect(dialogo(vista).text()).toContain("Pirata 2");
    expect(dialogo(vista).text()).not.toContain("Volver a");

    await pulsar(vista, "Pirata 2");
    expect(dialogo(vista).text()).toContain("Volver a Pirata 1");
    expect(
      dialogo(vista)
        .find('[aria-label="Quitar a Pirata 1 como adversario"]')
        .exists(),
    ).toBe(true);

    await pulsar(vista, "Volver a Pirata 1");
    expect(dialogo(vista).text()).not.toContain("Volver a");
    expect(
      dialogo(vista)
        .find('[aria-label="Quitar a Pirata 2 como adversario"]')
        .exists(),
    ).toBe(true);
  });

  it("solo ofrece como candidatos a quien no es adversario ni el propio participante", async () => {
    const vista = await montar();
    await abrirFicha(vista, "Pirata 1");
    await pulsar(vista, "Añadir adversario");
    const opciones = dialogo(vista)
      .findAll("option")
      .map((opcion) => opcion.text());
    expect(opciones).toEqual(["Capitana"]);
  });

  it("añade un adversario y refresca el combate", async () => {
    enfrentarParticipantes.mockResolvedValue([]);
    const vista = await montar();
    await abrirFicha(vista, "Capitana");
    expect(dialogo(vista).text()).toContain("Sin adversarios.");
    await pulsar(vista, "Añadir adversario");
    expect(
      dialogo(vista)
        .findAll("option")
        .map((opcion) => opcion.text()),
    ).toEqual(["Pirata 1", "Pirata 2"]);
    await dialogo(vista).get("select").setValue("1");
    await flushPromises();
    expect(enfrentarParticipantes).toHaveBeenCalledExactlyOnceWith(3, 1);
    expect(obtenerCombate).toHaveBeenCalledWith(1);
    expect(vista.emitted("actualizar")).toHaveLength(1);
  });

  it("quita un adversario sin quitar al participante", async () => {
    quitarEnfrentamiento.mockResolvedValue({ eliminado: true });
    const vista = await montar();
    await abrirFicha(vista, "Pirata 1");
    await dialogo(vista)
      .get('[aria-label="Quitar a Pirata 2 como adversario"]')
      .trigger("click");
    await flushPromises();
    expect(quitarEnfrentamiento).toHaveBeenCalledExactlyOnceWith(1, 2);
    expect(vista.emitted("actualizar")).toHaveLength(1);
  });
});
