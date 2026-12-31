<template>
  <BaseViewModeToggle :mode="mode" :label="label" :size="size" @click="emit('click', $event)" />
</template>

<script setup lang="ts">
import { ViewModeToggle as BaseViewModeToggle } from '@icmods/ui'

withDefaults(
  defineProps<{
    mode?: string
    label?: string
    size?: 'default' | 'nav'
  }>(),
  {
    mode: 'list',
    label: '',
    size: 'default',
  },
)

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()
</script>
