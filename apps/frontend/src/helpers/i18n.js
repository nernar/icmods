import { useNuxtApp } from "#imports";

export function formatMessageSafe(descriptor, values) {
  try {
    const app = useNuxtApp();
    if (typeof app.$formatMessage === "function") {
      return app.$formatMessage(descriptor, values);
    }
  } catch {
    // Fall back to descriptor defaultMessage outside Nuxt context
  }
  if (!descriptor?.defaultMessage) {
    return descriptor?.id ?? "";
  }
  if (!values) {
    return descriptor.defaultMessage;
  }
  return descriptor.defaultMessage.replace(/\{(\w+)\}/g, (_, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}
