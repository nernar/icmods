<template>
  <div class="normal-page">
    <div class="normal-page__sidebar">
      <aside class="universal-card">
        <h1>{{ formatMessage(messages.legal) }}</h1>
        <NavStack>
          <NavStackItem link="/legal/terms" :label="formatMessage(messages.termsOfService)">
            <HeartHandshakeIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem link="/legal/rules" :label="formatMessage(messages.contentRules)">
            <ScaleIcon aria-hidden="true" />
          </NavStackItem>
          <h3>{{ formatMessage(messages.privacy) }}</h3>
          <NavStackItem link="/legal/privacy" :label="formatMessage(messages.privacyPolicy)">
            <LockIcon aria-hidden="true" />
          </NavStackItem>
        </NavStack>
      </aside>
    </div>
    <div class="normal-page__content">
      <NuxtPage class="universal-card" :route="route" />
    </div>
  </div>
</template>

<script setup>
import { ScaleIcon, HeartHandshakeIcon, LockIcon } from "@icmods/assets";
import { defineMessages, useVIntl } from "@vintl/vintl";
import NavStack from "~/components/ui/NavStack.vue";
import NavStackItem from "~/components/ui/NavStackItem.vue";

const { formatMessage } = useVIntl();
const route = useNativeRoute();

const messages = defineMessages({
  legal: { id: "legal.sidebar.title", defaultMessage: "Legal" },
  termsOfService: { id: "legal.sidebar.terms", defaultMessage: "Terms of Service" },
  contentRules: { id: "legal.sidebar.rules", defaultMessage: "Content Rules" },
  privacy: { id: "legal.sidebar.privacy", defaultMessage: "Privacy" },
  privacyPolicy: { id: "legal.sidebar.privacy-policy", defaultMessage: "Privacy Policy" },
});
</script>

<style lang="scss" scoped>
.normal-page__content :deep(a) {
  color: var(--color-link);
  text-decoration: underline;

  &:focus-visible,
  &:hover {
    color: var(--color-link-hover);
  }

  &:active {
    color: var(--color-link-active);
  }
}
</style>
