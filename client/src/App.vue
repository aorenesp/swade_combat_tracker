<script setup>
import { RouterView } from "vue-router";
import { VApp } from "vuetify/components/VApp";
import { VMain } from "vuetify/components/VMain";
</script>

<template>
  <VApp>
    <VMain max-width="640" class="w-100 mx-auto pa-4 pa-sm-6">
      <RouterView />
    </VMain>
  </VApp>
</template>
