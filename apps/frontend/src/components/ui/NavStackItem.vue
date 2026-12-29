<template>
  <NuxtLink
    v-if="link !== null"
    class="nav-link button-base"
    :class="{ 'is-subpage-active': subpageActive }"
    :to="link"
  >
    <div class="nav-content">
      <slot />
      <span>{{ label }}</span>
      <span v-if="beta" class="beta-badge">BETA</span>
      <span v-if="chevron" class="chevron"><ChevronRightIcon /></span>
      <span v-if="dot" class="status-dot" aria-hidden="true" />
    </div>
  </NuxtLink>
  <button
    v-else-if="action"
    class="nav-link button-base"
    :class="{ 'danger-button': danger }"
    @click="action"
  >
    <span class="nav-content">
      <slot />
      <span>{{ label }}</span>
      <span v-if="beta" class="beta-badge">BETA</span>
    </span>
  </button>
  <span v-else>i forgor 💀</span>
</template>

<script>
import ChevronRightIcon from "~/assets/images/utils/chevron-right.svg?component";

export default {
  components: {
    ChevronRightIcon,
  },
  props: {
    link: {
      default: null,
      type: String,
    },
    action: {
      default: null,
      type: Function,
    },
    label: {
      required: true,
      type: String,
    },
    beta: {
      default: false,
      type: Boolean,
    },
    chevron: {
      default: false,
      type: Boolean,
    },
    danger: {
      default: false,
      type: Boolean,
    },
    dot: {
      default: false,
      type: Boolean,
    },
    subpageActive: {
      default: false,
      type: Boolean,
    },
  },
};
</script>

<style lang="scss" scoped>
.nav-link {
  font-weight: var(--font-weight-bold);
  background-color: transparent;
  color: var(--text-color);
  position: relative;
  display: flex;
  flex-direction: row;
  gap: 0.25rem;
  box-shadow: none;
  padding: 0;
  width: 100%;
  outline: none;

  :where(.nav-link) {
    --text-color: var(--color-text);
    --background-color: var(--color-raised-bg);
  }

  .nav-content {
    box-sizing: border-box;
    padding: 0.5rem 0.75rem;
    border-radius: var(--size-rounded-sm);
    display: flex;
    align-items: center;
    gap: 0.4rem;
    flex-grow: 1;
    background-color: var(--background-color);
  }

  &:focus-visible {
    .nav-content {
      border-radius: 0.25rem;
    }
  }

  &.router-link-exact-active {
    outline: 2px solid transparent;
    border-radius: 0.25rem;

    .nav-content {
      color: var(--color-contrast, var(--color-button-text-active));
      background-color: var(--color-brand-highlight);
      box-shadow: none;

      > :deep(svg) {
        color: var(--color-brand);
      }
    }
  }

  &.is-subpage-active:not(.router-link-exact-active) {
    .nav-content {
      color: var(--color-contrast, var(--color-button-text-active));
      background-color: var(--color-button-bg);
      box-shadow: none;

      > :deep(svg) {
        color: var(--color-contrast, var(--color-button-text-active));
      }
    }
  }

  .beta-badge {
    margin: 0;
  }

  .chevron {
    margin-left: auto;
  }

  .status-dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 9999px;
    background-color: var(--color-orange);
    margin-left: auto;
    flex-shrink: 0;
  }

  .status-dot + .chevron {
    margin-left: 0.25rem;
  }
}
</style>
