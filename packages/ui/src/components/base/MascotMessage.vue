<script setup lang="ts">
import { computed } from 'vue'
import CluelessZorix from '../../assets/zorix/clueless.webp'
import ExhaustedZorix from '../../assets/zorix/exhausted.webp'
import SternZorix from '../../assets/zorix/stern.webp'

type MascotMood = 'clueless' | 'exhausted' | 'stern'

const MASCOT_IMAGES: Record<MascotMood, string> = {
  clueless: CluelessZorix,
  exhausted: ExhaustedZorix,
  stern: SternZorix,
}

const props = withDefaults(
  defineProps<{
    message?: string
    mood?: MascotMood
    image?: string
  }>(),
  {
    message: '',
    mood: 'clueless',
    image: undefined,
  },
)

const mascotSrc = computed(() => props.image ?? MASCOT_IMAGES[props.mood] ?? CluelessZorix)
</script>

<template>
  <div class="w-full flex flex-col items-center justify-center mt-6 max-w-[48rem] mx-auto">
    <div class="top-box w-full pt-2 overflow-hidden">
      <div
        class="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 max-w-[34rem] w-full mx-auto px-4 text-center sm:text-left"
      >
        <div class="relative w-28 h-28 shrink-0 sm:self-end">
          <img
            :src="mascotSrc"
            class="pointer-events-none select-none absolute bottom-0 left-1/2 -translate-x-1/2 h-28 w-auto max-w-none z-0"
            alt=""
          />
        </div>
        <span class="mascot-text relative z-10 text-contrast font-bold text-xl">
          <slot name="message">{{ message }}</slot>
        </span>
      </div>
    </div>
    <div class="top-box-divider"></div>
    <div v-if="$slots.default" class="flex flex-wrap items-center justify-center gap-4 sm:gap-6 py-4">
      <slot />
    </div>
  </div>
</template>

<style scoped lang="scss">
.top-box {
  background-image: radial-gradient(
    50% 100% at 50% 100%,
    rgba(23, 129, 169, 0.28) 10%,
    #ffffff00 100%
  );
}

.mascot-text {
  text-shadow:
    0 1px 10px var(--color-bg),
    0 0 18px var(--color-bg);
}

.top-box-divider {
  background-image: linear-gradient(90deg, #ffffff00 0%, #1781a9 50%, #ffffff00 100%);
  width: 100%;
  height: 1px;
}
</style>
