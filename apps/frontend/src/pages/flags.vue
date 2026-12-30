<template>
  <div class="flags-page">
    <section class="universal-card">
      <div class="flags-header">
        <h2 class="text-2xl">{{ formatMessage(messages.title) }}</h2>
        <button
          type="button"
          class="btn"
          :disabled="isAllDefault"
          @click="resetAllFlags"
        >
          <UndoIcon aria-hidden="true" />
          {{ formatMessage(messages.resetAll) }}
        </button>
      </div>
      <div
        v-for="flag in Object.keys(flags) as FeatureFlag[]"
        :key="`flag-${flag}`"
        class="adjacent-input small"
      >
        <label :for="`toggle-${flag}`">
          <span class="label__title">
            {{ formatFlagName(flag) }}
          </span>
          <span class="label__description">
            <IntlFormatted
              :message-id="
                DEFAULT_FEATURE_FLAGS[flag] ? messages.defaultEnabled : messages.defaultDisabled
              "
            >
              <template #state="{ children }">
                <span
                  :style="`color:var(--color-${
                    DEFAULT_FEATURE_FLAGS[flag] === false ? 'red' : 'green'
                  })`"
                >
                  <component :is="() => children" />
                </span>
              </template>
            </IntlFormatted>
          </span>
        </label>
        <input
          :id="`toggle-${flag}`"
          v-model="flags[flag]"
          class="switch stylized-toggle"
          type="checkbox"
          @change="() => saveFeatureFlags()"
        />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { UndoIcon } from "@icmods/assets";
import {
  type FeatureFlag,
  DEFAULT_FEATURE_FLAGS,
  saveFeatureFlags,
} from "~/composables/featureFlags.ts";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  title: { id: "flags.title", defaultMessage: "Feature flags" },
  defaultEnabled: { id: "flags.default.enabled", defaultMessage: "<state>Enabled</state> by default" },
  defaultDisabled: { id: "flags.default.disabled", defaultMessage: "<state>Disabled</state> by default" },
  resetAll: { id: "flags.reset-all", defaultMessage: "Reset all" },
});

const flags = shallowReactive(useFeatureFlags().value);

const isAllDefault = computed(() =>
  (Object.keys(DEFAULT_FEATURE_FLAGS) as FeatureFlag[]).every(
    (flag) => flags[flag] === DEFAULT_FEATURE_FLAGS[flag],
  ),
);

function formatFlagName(flag: string) {
  const spaced = flag
    .replaceAll("_", " ")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .trim()
    .toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function resetAllFlags() {
  for (const flag of Object.keys(DEFAULT_FEATURE_FLAGS) as FeatureFlag[]) {
    flags[flag] = DEFAULT_FEATURE_FLAGS[flag];
  }
  saveFeatureFlags();
}
</script>

<style lang="scss" scoped>
.flags-page {
  width: calc(100% - 2 * var(--spacing-card-md));
  max-width: 56rem;
  margin-inline: auto;
  margin-block: var(--spacing-card-md);
  box-sizing: border-box;
}

.flags-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-card-sm);
  margin-bottom: var(--spacing-card-md);

  h2 {
    margin: 0;
  }
}
</style>
