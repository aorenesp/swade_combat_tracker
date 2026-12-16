// @vitest-environment jsdom
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import FichaParticipante from "../client/src/components/FichaParticipante.vue";
import SelectorEstados from "../client/src/components/SelectorEstados.vue";

const contenedor = { template: "<div><slot /></div>" };

describe("Ficha de participante", () => {
  it("muestra el retrato, el tipo y los estados; abrir y quitar son acciones distintas", async () => {
    const vista = mount(FichaParticipante, {
      props: {
        nombre: "Corsario 2",
        participante: {
          estados: [{ estado: "herido", valor: 0 }, { estado: "espera" }],
        },
        personaje: { tipo: "extra", imagen_url: "/corsario.png" },
      },
      global: {
        stubs: {
          VAvatar: contenedor,
          VCard: contenedor,
          VCardText: contenedor,
          VChip: contenedor,
          VIcon: true,
          VTooltip: contenedor,
          VBtn: { template: "<button />" },
        },
      },
    });
    expect(vista.get("img").attributes("src")).toBe("/corsario.png");
    expect(vista.text()).toContain("Extra");
    expect(vista.text()).toContain("Herido 0");
    expect(vista.text()).toContain("Espera");
    expect(vista.text()).not.toContain("Sano");
    await vista.get(".ficha-nombre").trigger("click");
    expect(vista.emitted("abrir")).toHaveLength(1);
    expect(vista.emitted("quitar")).toBeUndefined();
    await vista.get('[aria-label="Quitar a Corsario 2"]').trigger("click");
    expect(vista.emitted("quitar")).toHaveLength(1);
    await vista.setProps({ participante: { estados: [] } });
    expect(vista.text()).toContain("Sano");
    expect(vista.html()).toContain('color="success"');
    await vista.setProps({
      participante: {
        estados: [{ estado: "incapacitado" }, { estado: "espera" }],
      },
    });
    expect(vista.html()).toContain('color="error"');
    expect(vista.html()).not.toContain('color="success"');
  });
});

describe("Selector de estados", () => {
  it("acumula estados, Herido es excluyente de 0 a -3 y permite quitarlos todos", async () => {
    const vista = mount(SelectorEstados, {
      props: {
        modelValue: [],
        "onUpdate:modelValue": (estados) =>
          vista.setProps({ modelValue: estados }),
      },
      global: {
        stubs: {
          VChip: { template: "<button type='button'><slot /></button>" },
        },
      },
    });
    const chip = (etiqueta) => vista.get(`[aria-label="${etiqueta}"]`);
    expect(vista.findAll("[aria-label^='Herido ']")).toHaveLength(4);
    await chip("Herido 0").trigger("click");
    expect(vista.props("modelValue")).toEqual([{ estado: "herido", valor: 0 }]);
    await chip("Herido -3").trigger("click");
    await chip("Espera").trigger("click");
    expect(vista.props("modelValue")).toEqual([
      { estado: "herido", valor: -3 },
      { estado: "espera" },
    ]);
    await chip("Herido -3").trigger("click");
    expect(vista.props("modelValue")).toEqual([{ estado: "espera" }]);
    await chip("Espera").trigger("click");
    expect(vista.props("modelValue")).toEqual([]);
  });
});
