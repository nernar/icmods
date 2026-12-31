<template>
  <BaseNavTabs :links="links" :query="query" :full-width="fullWidth" match-subpath-fallback>
    <template v-if="$slots.actions" #actions>
      <slot name="actions" />
    </template>
  </BaseNavTabs>
</template>

<script setup lang="ts">
import { NavTabs as BaseNavTabs, type NavTab } from '@icmods/ui'

defineProps<{
  links: NavTab[]
  query?: string
  fullWidth?: boolean
}>()
</script>
