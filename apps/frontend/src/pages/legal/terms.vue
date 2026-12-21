<template>
  <component :is="currentDoc" />
</template>

<script setup lang="ts">
import TermsEn from "~/components/legal/terms-en.vue";
import TermsRu from "~/components/legal/terms-ru.vue";

const vintl = useVIntl();
const isRu = computed(() => vintl.locale.startsWith("ru"));
const currentDoc = computed(() => (isRu.value ? TermsRu : TermsEn));

useSeoMeta({
  title: computed(() =>
    isRu.value
      ? "Условия использования — Inner Core Mods"
      : "Terms of Service — Inner Core Mods",
  ),
  description: computed(() =>
    isRu.value
      ? "Условия использования Inner Core Mods — платформы модов для Inner Core."
      : "The Terms of Service of Inner Core Mods, a modding platform focused on Inner Core.",
  ),
  ogTitle: computed(() => (isRu.value ? "Условия использования" : "Terms of Service")),
  ogDescription: computed(() =>
    isRu.value
      ? "Условия использования Inner Core Mods — платформы модов для Inner Core."
      : "The Terms of Service of Inner Core Mods, a modding platform focused on Inner Core.",
  ),
});
</script>
