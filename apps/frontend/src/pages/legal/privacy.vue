<template>
  <component :is="currentDoc" />
</template>

<script setup lang="ts">
import PrivacyEn from "~/components/legal/privacy-en.vue";
import PrivacyRu from "~/components/legal/privacy-ru.vue";

const vintl = useVIntl();
const isRu = computed(() => vintl.locale.startsWith("ru"));
const currentDoc = computed(() => (isRu.value ? PrivacyRu : PrivacyEn));

useSeoMeta({
  title: computed(() =>
    isRu.value
      ? "Политика конфиденциальности — Inner Core Mods"
      : "Privacy Policy — Inner Core Mods",
  ),
  description: computed(() =>
    isRu.value
      ? "Политика конфиденциальности Inner Core Mods — платформы модов для Inner Core."
      : "The Privacy Policy of Inner Core Mods, a modding platform focused on Inner Core.",
  ),
  ogTitle: computed(() => (isRu.value ? "Политика конфиденциальности" : "Privacy Policy")),
  ogDescription: computed(() =>
    isRu.value
      ? "Политика конфиденциальности Inner Core Mods — платформы модов для Inner Core."
      : "The Privacy Policy of Inner Core Mods, a modding platform focused on Inner Core.",
  ),
});
</script>
