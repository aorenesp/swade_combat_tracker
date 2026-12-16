// @vitest-environment jsdom
import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BorrarPersonaje from "../client/src/components/BorrarPersonaje.vue";
import FormularioPersonaje from "../client/src/components/FormularioPersonaje.vue";
import { eliminarPersonaje } from "../client/src/api/personajes.js";

vi.mock("../client/src/api/personajes.js", () => ({
  eliminarPersonaje: vi.fn(),
}));

const contenedor = { template: "<div><slot /></div>" };
const campo = {
  props: ["modelValue", "label"],
  template: `<label>{{ label }}<input :value="modelValue" @input="$emit('update:modelValue', $event.target.value)"></label>`,
};
const boton = { template: "<button><slot /></button>" };
const personaje = {
  id: 8,
  nombre: "Pirata",
  tipo: "extra",
  imagen_url: "https://example.test/pirata.png",
};

function montarFormulario(props) {
  return mount(FormularioPersonaje, {
    props,
    global: {
      stubs: { VBtn: boton, VTextField: campo, VIcon: true },
    },
  });
}

function montarBorrado() {
  return mount(BorrarPersonaje, {
    props: { personaje },
    global: {
      stubs: {
        VBtn: boton,
        VCard: contenedor,
        VCardText: contenedor,
        VCardActions: contenedor,
        VAlert: contenedor,
        VDialog: {
          props: ["modelValue"],
          template: `<div><slot name="activator" :props="{}" /><div v-if="modelValue" role="dialog"><slot /></div></div>`,
        },
      },
    },
  });
}

function pulsar(vista, texto) {
  return vista
    .findAll("button")
    .find((boton) => boton.text() === texto)
    .trigger("click");
}

describe("Formulario de personaje", () => {
  it("muestra la imagen guardada al abrir la ficha", () => {
    const vista = montarFormulario({ personaje });
    expect(vista.get("img").attributes("src")).toBe(personaje.imagen_url);
  });

  it("actualiza la vista previa al editar la URL y se recupera de una imagen rota", async () => {
    const vista = montarFormulario();
    const campoImagen = vista.findAll("input")[1];
    const url = "https://example.test/retrato.png";
    expect(vista.find("img").exists()).toBe(false);
    await campoImagen.setValue(` ${url} `);
    expect(vista.get("img").attributes("src")).toBe(url);
    await vista.get("img").trigger("error");
    expect(vista.get('[role="status"]').text()).toBe(
      "No se pudo cargar la imagen.",
    );
    await campoImagen.setValue(personaje.imagen_url);
    expect(vista.get("img").attributes("src")).toBe(personaje.imagen_url);
    await campoImagen.setValue("");
    expect(vista.find("img").exists()).toBe(false);
  });

  it("no envía el alta sin los campos obligatorios y normaliza la imagen vacía", async () => {
    const vista = montarFormulario();
    const campos = vista.findAll("input");
    await campos[0].setValue("   ");
    await vista.get("form").trigger("submit");
    expect(vista.emitted("guardar")).toBeUndefined();
    await campos[0].setValue("  Pirata  ");
    await pulsar(vista, "Extra");
    expect(vista.get('[aria-checked="true"]').text()).toBe("Extra");
    await vista.get("form").trigger("submit");
    expect(vista.emitted("guardar")).toEqual([
      [{ nombre: "Pirata", tipo: "extra", imagenUrl: null }],
    ]);
  });

  it("precarga el personaje y conserva su tipo e imagen al editar el nombre", async () => {
    const vista = montarFormulario({ personaje });
    await vista.get("input").setValue("Pirata jefe");
    await vista.get("form").trigger("submit");
    expect(vista.emitted("guardar")).toEqual([
      [
        {
          nombre: "Pirata jefe",
          tipo: "extra",
          imagenUrl: personaje.imagen_url,
        },
      ],
    ]);
  });
});

describe("Borrado de personaje", () => {
  beforeEach(() => vi.resetAllMocks());

  it("permite cancelar sin borrar y notifica el borrado confirmado", async () => {
    eliminarPersonaje.mockResolvedValue({ eliminado: true });
    const vista = montarBorrado();
    await pulsar(vista, "Borrar personaje");
    await pulsar(vista, "Cancelar");
    expect(eliminarPersonaje).not.toHaveBeenCalled();
    await pulsar(vista, "Borrar personaje");
    await pulsar(vista, "Confirmar borrado");
    await flushPromises();
    expect(eliminarPersonaje).toHaveBeenCalledExactlyOnceWith(8);
    expect(vista.emitted("borrado")).toHaveLength(1);
  });

  it("muestra todos los combates del 409 y no emite borrado", async () => {
    eliminarPersonaje.mockRejectedValue({
      estado: 409,
      message: "Personaje en uso.",
      datos: {
        combates: [
          { id: 1, nombre: "Asalto" },
          { id: 2, nombre: "Emboscada" },
        ],
      },
    });
    const vista = montarBorrado();
    await pulsar(vista, "Borrar personaje");
    await pulsar(vista, "Confirmar borrado");
    await flushPromises();
    expect(
      vista
        .get('[role="dialog"]')
        .findAll("li")
        .map((fila) => fila.text()),
    ).toEqual(["Asalto", "Emboscada"]);
    expect(vista.emitted("borrado")).toBeUndefined();
  });
});
