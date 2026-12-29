<template>
  <div>
    <section class="card">
      <Breadcrumbs
        :current-title="formatMessage(messages.title)"
        :link-stack="[{ href: '/settings/billing', label: formatMessage(messages.billingTitle) }]"
      />
      <h2>{{ formatMessage(messages.title) }}</h2>
      <p>{{ formatMessage(messages.description) }}</p>
      <p v-if="!charges || charges.length === 0" class="text-secondary">
        {{ formatMessage(messages.empty) }}
      </p>
      <div
        v-for="charge in charges"
        :key="charge.id"
        class="universal-card recessed flex items-center justify-between gap-4"
      >
        <div class="flex flex-col gap-1">
          <div class="flex items-center gap-1">
            <span class="font-bold text-primary">
              <template v-if="charge.product?.metadata?.type === 'midas'">
                {{ formatMessage(messages.innerCorePlus) }}
              </template>
              <template v-else>{{ formatMessage(messages.unknownProduct) }}</template>
              <template v-if="charge.subscription_interval">
                ({{ formatInterval(charge.subscription_interval) }})
              </template>
            </span>
            ⋅
            <span>{{ formatPrice(vintl.locale, charge.amount, charge.currency_code) }}</span>
          </div>
          <div class="flex items-center gap-1">
            <Badge
              :color="charge.status === 'succeeded' ? 'green' : 'red'"
              :type="formatStatus(charge.status)"
            />
            ⋅
            {{ formatMessage(commonMessages.dateTooltip, { date: new Date(charge.due) }) }}
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
<script setup>
import { defineMessages } from "@vintl/vintl";
import { commonMessages, Breadcrumbs, Badge } from "@icmods/ui";
import { formatPrice } from "@icmods/utils";
import { products } from "~/generated/state.json";

definePageMeta({
  middleware: "auth",
});

const vintl = useVIntl();
const { formatMessage } = vintl;

const messages = defineMessages({
  billingTitle: {
    id: "settings.billing.title",
    defaultMessage: "Billing and subscriptions",
  },
  title: {
    id: "settings.billing.charges.title",
    defaultMessage: "Past charges",
  },
  description: {
    id: "settings.billing.charges.description",
    defaultMessage: "All of your past charges to your Inner Core account will be listed here:",
  },
  empty: {
    id: "settings.billing.charges.empty",
    defaultMessage: "No past charges yet.",
  },
  innerCorePlus: {
    id: "badge.role.plus",
    defaultMessage: "Inner Core Plus",
  },
  unknownProduct: {
    id: "settings.billing.charges.unknown-product",
    defaultMessage: "Unknown product",
  },
  intervalMonthly: {
    id: "settings.billing.charges.interval.monthly",
    defaultMessage: "monthly",
  },
  intervalYearly: {
    id: "settings.billing.charges.interval.yearly",
    defaultMessage: "yearly",
  },
  statusSucceeded: {
    id: "settings.billing.charges.status.succeeded",
    defaultMessage: "Succeeded",
  },
  statusFailed: {
    id: "settings.billing.charges.status.failed",
    defaultMessage: "Failed",
  },
  statusProcessing: {
    id: "settings.billing.charges.status.processing",
    defaultMessage: "Processing",
  },
  statusRefunded: {
    id: "settings.billing.charges.status.refunded",
    defaultMessage: "Refunded",
  },
});

function formatInterval(interval) {
  if (interval === "monthly") return formatMessage(messages.intervalMonthly);
  if (interval === "yearly") return formatMessage(messages.intervalYearly);
  return interval;
}

function formatStatus(status) {
  if (status === "succeeded") return formatMessage(messages.statusSucceeded);
  if (status === "failed") return formatMessage(messages.statusFailed);
  if (status === "processing") return formatMessage(messages.statusProcessing);
  if (status === "refunded") return formatMessage(messages.statusRefunded);
  return status;
}

const { data: charges } = await useAsyncData(
  "billing/payments",
  () => useBaseFetch("billing/payments", { internal: true }),
  {
    transform: (charges) => {
      return (charges ?? [])
        .filter((charge) => charge.status !== "open" && charge.status !== "cancelled")
        .map((charge) => {
          const product = products.find((product) =>
            product.prices.some((price) => price.id === charge.price_id),
          );

          charge.product = product;

          return charge;
        });
    },
  },
);
</script>
