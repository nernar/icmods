<template>
  <div class="entity-avatar" :class="{ 'is-raised': raised }">
    <Avatar
      :src="src"
      :alt="alt"
      :size="size"
      :circle="circle || kind === 'user'"
      :raised="raised"
      no-shadow
    />
    <span class="entity-avatar__badge" aria-hidden="true">
      <PackageOpenIcon v-if="kind === 'modpack'" />
      <ServerIcon v-else-if="kind === 'server'" />
      <VersionIcon v-else-if="kind === 'version'" />
      <UserIcon v-else-if="kind === 'user'" />
      <BoxIcon v-else />
    </span>
  </div>
</template>

<script setup lang="ts">
import {
  BoxIcon,
  PackageOpenIcon,
  ServerIcon,
  VersionIcon,
  UserIcon,
} from "@icmods/assets";
import Avatar from "~/components/ui/Avatar.vue";

withDefaults(
  defineProps<{
    src?: string | null;
    alt?: string;
    kind?: "mod" | "modpack" | "server" | "version" | "user" | string;
    size?: string;
    circle?: boolean;
    raised?: boolean;
  }>(),
  {
    src: null,
    alt: "",
    kind: "mod",
    size: "sm",
    circle: false,
    raised: false,
  },
);
</script>

<style scoped lang="scss">
.entity-avatar {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  margin-right: 0.375rem;
  margin-bottom: 0.25rem;

  --_badge-bg: var(--color-bg);
  --_cutout: var(--color-raised-bg);

  &.is-raised {
    --_badge-bg: var(--color-raised-bg);
    --_cutout: var(--color-bg);
  }

  .entity-avatar__badge {
    position: absolute;
    right: -0.25rem;
    bottom: -0.25rem;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 1.25rem;
    height: 1.25rem;
    border-radius: 0.375rem;
    background-color: var(--_badge-bg);
    color: var(--color-text-dark);
    border: 2px solid var(--_cutout);
    box-sizing: content-box;

    svg {
      width: 0.8rem;
      height: 0.8rem;
    }
  }
}
</style>
