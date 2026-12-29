<template>
  <div>
    <section class="card">
      <Breadcrumbs
        current-title="Past charges"
        :link-stack="[{ href: '/settings/billing', label: 'Billing and subscriptions' }]"
      />
      <h2>Past charges</h2>
      <p>All of your past charges to your Inner Core account will be listed here:</p>
      <div
        v-for="charge in charges"
        :key="charge.id"
        class="universal-card recessed flex items-center justify-between gap-4"
      >
        <div class="flex flex-col gap-1">
          <div class="flex items-center gap-1">
            <span class="font-bold text-primary">
              <template v-if="charge.product?.metadata?.type === 'midas'"> Inner Core Plus </template>
              <template v-else> Unknown product </template>
              <template v-if="charge.subscription_interval">
                {{ charge.subscription_interval }}
              </template>
            </span>
            ⋅
            <span>{{ formatPrice(vintl.locale, charge.amount, charge.currency_code) }}</span>
          </div>
          <div class="flex items-center gap-1">
            <Badge :color="charge.status === 'succeeded' ? 'green' : 'red'" :type="charge.status" />
            ⋅
            {{ formatMessage(commonMessages.dateTooltip, { date: new Date(charge.due) }) }}
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
<script setup>
import { commonMessages, Breadcrumbs, Badge } from "@icmods/ui";
import { formatPrice } from "@icmods/utils";
import { products } from "~/generated/state.json";

definePageMeta({
  middleware: "auth",
});

const vintl = useVIntl();
const { formatMessage } = vintl;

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
