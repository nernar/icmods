<template>
  <AutoLink
    class="flex gap-2 items-center w-fit text-primary leading-[1.2] font-semibold group no-underline"
    :to="to"
    :target="linkTarget ?? null"
  >
    <Avatar :src="src" :alt="alt || name" :size="size" circle />
    <div class="flex flex-col">
      <span class="flex flex-row flex-nowrap items-center gap-1 group-hover:underline">
        {{ name }}
        <CrownIcon v-if="isOwner" v-tooltip="ownerTooltip" class="text-brand-orange" />
        <ExternalIcon v-if="linkTarget === '_blank'" />
      </span>
      <span v-if="subtitle" class="text-secondary text-sm font-medium">{{ subtitle }}</span>
    </div>
  </AutoLink>
</template>

<script setup lang="ts">
import { CrownIcon, ExternalIcon } from '@icmods/assets'
import Avatar from './Avatar.vue'
import AutoLink from './AutoLink.vue'

withDefaults(
  defineProps<{
    to: string
    src?: string | null
    alt?: string
    name: string
    subtitle?: string
    size?: string
    isOwner?: boolean
    ownerTooltip?: string
    linkTarget?: string
  }>(),
  {
    src: null,
    alt: '',
    subtitle: '',
    size: '32px',
    isOwner: false,
    ownerTooltip: '',
    linkTarget: undefined,
  },
)
</script>
