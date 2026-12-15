import { createRouter, createWebHistory } from "vue-router";
import Inicio from "../views/Inicio.vue";
import DetallePersonaje from "../views/DetallePersonaje.vue";
import DestinoProvisional from "../views/DestinoProvisional.vue";
import Personajes from "../views/Personajes.vue";
import Combates from "../views/Combates.vue";
import DetalleCombate from "../views/DetalleCombate.vue";

export const accesosInicio = [
  { path: "/combates", titulo: "Combates", icono: "mdi-format-list-bulleted" },
  { path: "/personajes", titulo: "Personajes", icono: "mdi-account-group" },
  { path: "/combates/nuevo", titulo: "Crear combate", icono: "mdi-plus" },
];

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: "/", component: Inicio, props: { accesos: accesosInicio } },
    { path: "/combates", component: Combates },
    { path: "/combates/nuevo", component: DetalleCombate },
    { path: "/combates/:id(\\d+)", component: DetalleCombate, props: true },
    { path: "/personajes", component: Personajes },
    { path: "/personajes/nuevo", component: DetallePersonaje },
    { path: "/personajes/:id(\\d+)", component: DetallePersonaje, props: true },
    {
      path: "/:ruta(.*)*",
      component: DestinoProvisional,
      props: { titulo: "Página no encontrada" },
    },
  ],
});
