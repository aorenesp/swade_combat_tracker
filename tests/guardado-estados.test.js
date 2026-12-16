// @vitest-environment jsdom
import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TableroCombate from "../client/src/components/TableroCombate.vue";
import { guardarEstados } from "../client/src/api/participantes.js";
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
  VChip: boton,
  VIcon: true,
  VTooltip: contenedor,
  VTextField: true,
  VSelect: true,
  VSnackbar: {
    props: ["modelValue"],
    template: "<div v-if='modelValue' role='status'><slot /></div>",
  },
  VDialog: {
    props: ["modelValue"],
    template: "<div><div v-if='modelValue' role='dialog'><slot /></div></div>",
  },
};

const pirata = {
  id: 1,
  personaje_id: 10,
  grupo_id: null,
  es_replica: 0,
  numero: null,
  nombre: null,
  estados: [],
  adversarios: [],
};
const combate = { id: 1, nombre: "Puerto", grupos: [], participantes: [pirata] };
const conEstados = (estados) => ({
  ...combate,
  participantes: [{ ...pirata, estados }],
});

function diferida() {
  const control = {};
  control.promesa = new Promise((resolver, rechazar) => {
    control.resolver = resolver;
    control.rechazar = rechazar;
  });
  return control;
}

async function abrirFicha() {
  const vista = mount(TableroCombate, { props: { combate }, global: { stubs } });
  await flushPromises();
  await vista.get(".ficha-nombre").trigger("click");
  return vista;
}

const chip = (vista, etiqueta) =>
  vista.get(`[role="dialog"] [aria-label="${etiqueta}"]`);
const marcado = (vista, etiqueta) =>
  chip(vista, etiqueta).attributes("aria-checked");

beforeEach(() => {
  vi.resetAllMocks();
  listarPersonajes.mockResolvedValue([{ id: 10, nombre: "Pirata", tipo: "extra" }]);
  obtenerCombate.mockResolvedValue(combate);
});

describe("Guardado de estados al pulsar", () => {
  it("la ficha no tiene Guardar estados ni Cancelar y se cierra con Volver sin descartar", async () => {
    guardarEstados.mockResolvedValue({});
    const vista = await abrirFicha();
    const textos = vista.findAll('[role="dialog"] button').map((b) => b.text());
    expect(textos).toContain("Volver");
    expect(textos).not.toContain("Cerrar");
    expect(textos).not.toContain("Guardar estados");
    expect(textos).not.toContain("Cancelar");
    await chip(vista, "Espera").trigger("click");
    await vista
      .findAll('[role="dialog"] button')
      .find((b) => b.text() === "Volver")
      .trigger("click");
    expect(vista.find('[role="dialog"]').exists()).toBe(false);
    await flushPromises();
    expect(guardarEstados).toHaveBeenCalledWith(1, [{ estado: "espera" }]);
  });

  it("el chip cambia al instante, antes de que responda el servidor", async () => {
    guardarEstados.mockReturnValue(diferida().promesa);
    const vista = await abrirFicha();
    await chip(vista, "Atrapado").trigger("click");
    expect(marcado(vista, "Atrapado")).toBe("true");
    expect(guardarEstados).toHaveBeenCalledTimes(1);
  });

  it("Herido guarda cada valor al pulsarlo", async () => {
    guardarEstados.mockResolvedValue({});
    const vista = await abrirFicha();
    await chip(vista, "Herido -1").trigger("click");
    await flushPromises();
    await chip(vista, "Herido -2").trigger("click");
    await flushPromises();
    expect(guardarEstados.mock.calls).toEqual([
      [1, [{ estado: "herido", valor: -1 }]],
      [1, [{ estado: "herido", valor: -2 }]],
    ]);
  });

  it("varios toques durante una petición en curso envían solo el último estado", async () => {
    const primera = diferida();
    guardarEstados.mockReturnValueOnce(primera.promesa);
    guardarEstados.mockResolvedValue({});
    const vista = await abrirFicha();
    await chip(vista, "Espera").trigger("click");
    await chip(vista, "Atrapado").trigger("click");
    await chip(vista, "Atrapado").trigger("click");
    await chip(vista, "En el suelo").trigger("click");
    expect(guardarEstados).toHaveBeenCalledTimes(1);
    primera.resolver({});
    await flushPromises();
    expect(guardarEstados).toHaveBeenCalledTimes(2);
    expect(guardarEstados).toHaveBeenLastCalledWith(1, [
      { estado: "espera" },
      { estado: "en_el_suelo" },
    ]);
  });

  it("si falla, el chip vuelve al estado del servidor y se avisa", async () => {
    const peticion = diferida();
    guardarEstados.mockReturnValue(peticion.promesa);
    obtenerCombate.mockResolvedValue(conEstados([{ estado: "espera" }]));
    const vista = await abrirFicha();
    await chip(vista, "Atrapado").trigger("click");
    expect(marcado(vista, "Atrapado")).toBe("true");
    peticion.rechazar(new Error("fallo"));
    await flushPromises();
    expect(marcado(vista, "Atrapado")).toBe("false");
    expect(marcado(vista, "Espera")).toBe("true");
    expect(vista.get('[role="status"]').text()).toContain(
      "No se pudo guardar el estado",
    );
    expect(vista.emitted("actualizar")).toBeTruthy();
  });
});
