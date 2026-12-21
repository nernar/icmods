<template>
  <component :is="currentDoc" />
</template>

<script setup lang="ts">
import RulesEn from "~/components/legal/rules-en.vue";
import RulesRu from "~/components/legal/rules-ru.vue";

const vintl = useVIntl();
const isRu = computed(() => vintl.locale.startsWith("ru"));
const currentDoc = computed(() => (isRu.value ? RulesRu : RulesEn));

useSeoMeta({
  title: computed(() =>
    isRu.value
      ? "Правила публикации контента — Inner Core Mods"
      : "Content Rules — Inner Core Mods",
  ),
  description: computed(() =>
    isRu.value
      ? "Правила публикации контента на Inner Core Mods — платформе модов для Inner Core."
      : "The Content Rules of Inner Core Mods, a modding platform focused on Inner Core.",
  ),
  ogTitle: computed(() => (isRu.value ? "Правила публикации контента" : "Content Rules")),
  ogDescription: computed(() =>
    isRu.value
      ? "Правила публикации контента на Inner Core Mods — платформе модов для Inner Core."
      : "The Content Rules of Inner Core Mods, a modding platform focused on Inner Core.",
  ),
});
</script>
