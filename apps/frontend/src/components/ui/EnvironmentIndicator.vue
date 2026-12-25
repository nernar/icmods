<template>
  <span v-if="typeOnly" class="environment">
    <InfoIcon aria-hidden="true" />
    {{ formatMessage(messages.typeLabel, { type }) }}
  </span>
  <span
    v-else-if="!categories.some((x) => tags.loaderData.behaviorPackLoaders.includes(x))"
    class="environment"
  >
    <template v-if="clientSide === 'optional' && serverSide === 'optional'">
      <MonitorSmartphoneIcon aria-hidden="true" />
      {{ formatMessage(messages.clientOrServerLabel) }}
    </template>
    <template v-else-if="clientSide === 'required' && serverSide === 'required'">
      <MonitorSmartphoneIcon aria-hidden="true" />
      {{ formatMessage(messages.clientAndServerLabel) }}
    </template>
    <template
      v-else-if="
        (clientSide === 'optional' || clientSide === 'required') &&
        (serverSide === 'optional' || serverSide === 'unsupported')
      "
    >
      <ClientIcon aria-hidden="true" />
      {{ formatMessage(messages.clientLabel) }}
    </template>
    <template
      v-else-if="
        (serverSide === 'optional' || serverSide === 'required') &&
        (clientSide === 'optional' || clientSide === 'unsupported')
      "
    >
      <ServerIcon aria-hidden="true" />
      {{ formatMessage(messages.serverLabel) }}
    </template>
    <template v-else-if="serverSide === 'unsupported' && clientSide === 'unsupported'">
      <GlobeIcon aria-hidden="true" />
      {{ formatMessage(messages.unsupportedLabel) }}
    </template>
    <template v-else-if="alwaysShow">
      <InfoIcon aria-hidden="true" />
      {{ formatMessage(messages.typeLabel, { type }) }}
    </template>
  </span>
</template>
<script setup>
import { ClientIcon, GlobeIcon, InfoIcon, MonitorSmartphoneIcon, ServerIcon } from "@icmods/assets";
import { defineMessages, useVIntl } from "@vintl/vintl";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  clientLabel: {
    id: "omorphia.component.environment-indicator.label.client",
    defaultMessage: "Client",
  },
  clientAndServerLabel: {
    id: "omorphia.component.environment-indicator.label.client-and-server",
    defaultMessage: "Client and server",
  },
  clientOrServerLabel: {
    id: "omorphia.component.environment-indicator.label.client-or-server",
    defaultMessage: "Client or server",
  },
  serverLabel: {
    id: "omorphia.component.environment-indicator.label.server",
    defaultMessage: "Server",
  },
  typeLabel: {
    id: "omorphia.component.environment-indicator.label.type",
    defaultMessage: "A {type}",
  },
  unsupportedLabel: {
    id: "omorphia.component.environment-indicator.label.unsupported",
    defaultMessage: "Unsupported",
  },
});

defineProps({
  type: {
    type: String,
    default: "mod",
  },
  serverSide: {
    type: String,
    required: false,
    default: "",
  },
  clientSide: {
    type: String,
    required: false,
    default: "",
  },
  typeOnly: {
    type: Boolean,
    required: false,
    default: false,
  },
  alwaysShow: {
    type: Boolean,
    required: false,
    default: false,
  },
  search: {
    type: Boolean,
    required: false,
    default: false,
  },
  categories: {
    type: Array,
    required: false,
    default() {
      return [];
    },
  },
});

const tags = useTags();
</script>
<style lang="scss" scoped>
.environment {
  display: flex;
  align-items: center;
  color: var(--color-text) !important;
  font-weight: bold;
  svg {
    width: 1rem;
    height: 1rem;
    margin-right: 0.2rem;
  }
}
</style>
