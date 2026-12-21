<script setup lang="ts">
import { RadioButtonChecked, RadioButtonIcon } from '@icmods/assets'

withDefaults(
  defineProps<{
    checked?: boolean
  }>(),
  {
    checked: false,
  },
)

const emit = defineEmits<{
  (e: 'select'): void
}>()
</script>

<template>
  <button
    type="button"
    class="preview-radio button-base"
    :class="{ selected: checked }"
    :aria-pressed="checked"
    @click="emit('select')"
  >
    <div class="preview">
      <slot name="preview" />
    </div>
    <div class="label">
      <RadioButtonChecked v-if="checked" class="radio" />
      <RadioButtonIcon v-else class="radio" />
      <slot />
    </div>
  </button>
</template>
