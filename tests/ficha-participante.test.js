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
  });
});

describe("Selector de estados", () => {
  it("acumula estados, admite Herido de 0 a -3 y permite quitarlos todos", async () => {
    const vista = mount(SelectorEstados, {
      props: {
        modelValue: [],
        "onUpdate:modelValue": (estados) =>
          vista.setProps({ modelValue: estados }),
      },
      global: {
        stubs: {
          VCheckbox: {
            props: ["modelValue", "label"],
            template: `<input type="checkbox" :aria-label="label" :checked="modelValue" @change="$emit('update:modelValue', $event.target.checked)">`,
          },
          VSelect: {
            props: ["items", "modelValue", "label"],
            template: `<select :aria-label="label" :value="modelValue" @change="$emit('update:modelValue', Number($event.target.value))"><option v-for="valor in items" :key="valor" :value="valor">{{ valor }}</option></select>`,
          },
        },
      },
    });
    const herido = vista.get('[aria-label="Herido"]');
    const espera = vista.get('[aria-label="Espera"]');
    await herido.setValue(true);
    expect(vista.props("modelValue")).toEqual([{ estado: "herido", valor: 0 }]);
    const valor = vista.get('[aria-label="Valor de Herido"]');
    expect(valor.findAll("option").map((opcion) => opcion.text())).toEqual([
      "0",
      "-1",
      "-2",
      "-3",
    ]);
    await valor.setValue("-3");
    await espera.setValue(true);
    expect(vista.props("modelValue")).toEqual([
      { estado: "herido", valor: -3 },
      { estado: "espera" },
    ]);
    await herido.setValue(false);
    expect(vista.props("modelValue")).toEqual([{ estado: "espera" }]);
    expect(vista.find("select").exists()).toBe(false);
    await espera.setValue(false);
    expect(vista.props("modelValue")).toEqual([]);
  });
});
