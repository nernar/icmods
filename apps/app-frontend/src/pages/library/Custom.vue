<script setup>
import GridDisplay from '@/components/GridDisplay.vue'
import { defineMessages, useVIntl } from '@vintl/vintl'

const { formatMessage } = useVIntl()
const messages = defineMessages({
  modpacks: {
    id: 'app.nav.modpacks',
    defaultMessage: 'Modpacks',
  },
})

defineProps({
  instances: {
    type: Array,
    required: true,
  },
})
</script>
<template>
  <GridDisplay
    v-if="instances.length > 0"
    :label="formatMessage(messages.modpacks)"
    :instances="instances.filter((i) => i.install_stage !== 'archived' && !i.linked_data)"
  />
</template>
