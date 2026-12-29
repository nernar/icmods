<template>
  <section class="universal-card">
    <h2>{{ formatMessage(messages.subscriptionTitle) }}</h2>
    <p>{{ formatMessage(messages.subscriptionDescription) }}</p>
    <div class="universal-card recessed">
      <ConfirmModal
        ref="modalCancel"
        :title="formatMessage(cancelModalMessages.title)"
        :description="formatMessage(cancelModalMessages.description)"
        :proceed-label="formatMessage(cancelModalMessages.action)"
        @proceed="cancelSubscription(cancelSubscriptionId, true)"
      />
      <div class="flex flex-wrap justify-between gap-4">
        <div class="flex flex-col gap-4">
          <template v-if="midasCharge">
            <span v-if="midasCharge.status === 'open'">
              {{ formatMessage(messages.subscriptionActive) }}
            </span>
            <span v-else-if="midasCharge.status === 'processing'" class="text-orange">
              {{ formatMessage(messages.subscriptionProcessing) }}
            </span>
            <span v-else-if="midasCharge.status === 'cancelled'">
              {{ formatMessage(messages.subscriptionCancelled) }} <br />
              {{ formatMessage(messages.subscriptionCancelledHint) }}
            </span>
            <span v-else-if="midasCharge.status === 'failed'" class="text-red">
              {{ formatMessage(messages.subscriptionFailed) }}
            </span>
          </template>
          <span v-else class="text-secondary">
            {{ formatMessage(messages.subscriptionNone) }}
          </span>
        </div>
        <div class="flex w-full flex-wrap justify-between gap-4 xl:w-auto xl:flex-col">
          <div class="flex flex-col gap-1 xl:ml-auto xl:text-right">
            <span class="text-2xl font-bold text-dark">
              <template v-if="midasCharge">
                {{
                  formatMessage(messages.pricePerInterval, {
                    price: formatPrice(
                      vintl.locale,
                      midasSubscriptionPrice.prices.intervals[midasCharge.subscription_interval],
                      midasSubscriptionPrice.currency_code,
                    ),
                    interval: formatInterval(midasCharge.subscription_interval),
                  })
                }}
              </template>
              <template v-else-if="price">
                {{
                  formatMessage(messages.pricePerMonth, {
                    price: formatPrice(
                      vintl.locale,
                      price.prices.intervals.monthly,
                      price.currency_code,
                    ),
                  })
                }}
              </template>
            </span>
            <template v-if="midasCharge">
              <span class="text-sm text-secondary">
                {{
                  formatMessage(messages.subscriptionSince, {
                    date: formatMessage(commonMessages.dateTooltip, {
                      date: new Date(midasSubscription.created),
                    }),
                  })
                }}
              </span>
              <span v-if="midasCharge.status === 'open'" class="text-sm text-secondary">
                {{
                  formatMessage(messages.subscriptionRenews, {
                    date: formatMessage(commonMessages.dateTooltip, {
                      date: new Date(midasCharge.due),
                    }),
                  })
                }}
              </span>
              <span v-else-if="midasCharge.status === 'cancelled'" class="text-sm text-secondary">
                {{
                  formatMessage(messages.subscriptionExpires, {
                    date: formatMessage(commonMessages.dateTooltip, {
                      date: new Date(midasCharge.due),
                    }),
                  })
                }}
              </span>
            </template>

            <span v-else-if="price" class="text-sm text-secondary">
              {{
                formatMessage(messages.yearlyOffer, {
                  price: formatPrice(
                    vintl.locale,
                    price.prices.intervals.yearly,
                    price.currency_code,
                  ),
                  percent: calculateSavings(
                    price.prices.intervals.monthly,
                    price.prices.intervals.yearly,
                  ),
                })
              }}
            </span>
          </div>
          <div
            v-if="midasCharge && midasCharge.status === 'failed'"
            class="ml-auto flex flex-row-reverse items-center gap-2"
          >
            <button
              v-if="midasCharge && midasCharge.status === 'failed'"
              class="iconified-button raised-button"
              @click="
                () => {
                  purchaseModalStep = 0;
                  $refs.purchaseModal.show();
                }
              "
            >
              <UpdatedIcon />
              {{ formatMessage(messages.updateMethod) }}
            </button>
            <OverflowMenu
              class="btn icon-only transparent"
              :options="[
                {
                  id: 'cancel',
                  action: () => {
                    cancelSubscriptionId = midasSubscription.id;
                    $refs.modalCancel.show();
                  },
                },
              ]"
            >
              <MoreVerticalIcon />
              <template #cancel><XIcon /> {{ formatMessage(messages.cancelAction) }}</template>
            </OverflowMenu>
          </div>
          <button
            v-else-if="midasCharge && midasCharge.status !== 'cancelled'"
            class="iconified-button raised-button !ml-auto"
            @click="
              () => {
                cancelSubscriptionId = midasSubscription.id;
                $refs.modalCancel.show();
              }
            "
          >
            <XIcon /> {{ formatMessage(messages.cancelAction) }}
          </button>
          <button
            v-else-if="midasCharge && midasCharge.status === 'cancelled'"
            class="btn btn-purple btn-large ml-auto"
            @click="cancelSubscription(midasSubscription.id, false)"
          >
            <RightArrowIcon /> {{ formatMessage(messages.resubscribeAction) }}
          </button>
          <button
            v-else-if="price"
            class="btn btn-purple btn-large ml-auto"
            @click="
              () => {
                purchaseModalStep = 0;
                $refs.purchaseModal.show();
              }
            "
          >
            <RightArrowIcon />
            {{ formatMessage(messages.subscribeAction) }}
          </button>
        </div>
      </div>
    </div>
  </section>

  <section class="universal-card">
    <ConfirmModal
      ref="modal_confirm"
      :title="formatMessage(deleteModalMessages.title)"
      :description="formatMessage(deleteModalMessages.description)"
      :proceed-label="formatMessage(deleteModalMessages.action)"
      @proceed="removePaymentMethod(removePaymentMethodIndex)"
    />
    <PurchaseModal
      ref="purchaseModal"
      :product="midasProduct"
      :country="country"
      :publishable-key="config.public.stripePublishableKey"
      :send-billing-request="
        async (body) =>
          await useBaseFetch('billing/payment', { internal: true, method: 'POST', body })
      "
      :on-error="
        (err) =>
          data.$notify({
            group: 'main',
            title: 'An error occurred',
            type: 'error',
            text: err.message ?? (err.data ? err.data.description : err),
          })
      "
      :customer="customer"
      :payment-methods="paymentMethods"
      :return-url="`${config.public.siteUrl}/settings/billing`"
    />
    <NewModal ref="addPaymentMethodModal">
      <template #title>
        <span class="text-lg font-extrabold text-contrast">
          {{ formatMessage(messages.paymentMethodTitle) }}
        </span>
      </template>
      <div class="min-h-[16rem] md:w-[600px]">
        <div
          v-show="loadingPaymentMethodModal !== 2"
          class="flex min-h-[16rem] items-center justify-center"
        >
          <AnimatedLogo class="w-[80px]" />
        </div>
        <div v-show="loadingPaymentMethodModal === 2" class="min-h-[16rem] p-1">
          <div id="address-element"></div>
          <div id="payment-element" class="mt-4"></div>
        </div>
        <div v-show="loadingPaymentMethodModal === 2" class="input-group push-right mt-auto pt-4">
          <button class="btn" @click="$refs.addPaymentMethodModal.hide()">
            <XIcon />
            {{ formatMessage(commonMessages.cancelButton) }}
          </button>
          <button class="btn btn-primary" :disabled="loadingAddMethod" @click="submit">
            <PlusIcon />
            {{ formatMessage(messages.paymentMethodAdd) }}
          </button>
        </div>
      </div>
    </NewModal>
    <div class="header__row">
      <div class="header__title">
        <h2 class="text-2xl">{{ formatMessage(messages.paymentMethodTitle) }}</h2>
      </div>
      <nuxt-link class="btn" to="/settings/billing/charges">
        <HistoryIcon /> {{ formatMessage(messages.paymentMethodHistory) }}
      </nuxt-link>
      <button class="btn" @click="addPaymentMethod">
        <PlusIcon /> {{ formatMessage(messages.paymentMethodAdd) }}
      </button>
    </div>
    <div
      v-if="!paymentMethods || paymentMethods.length === 0"
      class="universal-card recessed !mb-0"
    >
      {{ formatMessage(messages.paymentMethodNone) }}
    </div>
    <div v-else class="flex flex-col gap-4">
      <div
        v-for="(method, index) in paymentMethods"
        :key="index"
        class="universal-card recessed !mb-0 flex items-center justify-between"
      >
        <div class="flex gap-2">
          <CardIcon v-if="method.type === 'card'" class="h-8 w-8" />
          <CurrencyIcon v-else-if="method.type === 'cashapp'" class="h-8 w-8" />
          <PayPalIcon v-else-if="method.type === 'paypal'" class="h-8 w-8" />
          <div class="flex flex-col">
            <div class="flex items-center gap-2">
              <div class="font-bold text-contrast">
                <template v-if="method.type === 'card'">
                  {{
                    formatMessage(messages.paymentMethodCardDisplay, {
                      card_brand:
                        formatMessage(paymentMethodTypes[method.card.brand]) ??
                        formatMessage(paymentMethodTypes.unknown),
                      last_four: method.card.last4,
                    })
                  }}
                </template>
                <template v-else>
                  {{
                    formatMessage(paymentMethodTypes[method.type]) ??
                    formatMessage(paymentMethodTypes.unknown)
                  }}
                </template>
              </div>
              <div
                v-if="primaryPaymentMethodId === method.id"
                class="border-r-ma rounded-md bg-button-bg px-2 py-0.5 text-sm font-bold text-secondary"
              >
                {{ formatMessage(messages.paymentMethodPrimary) }}
              </div>
            </div>
            <div v-if="method.type === 'card'" class="text-secondary">
              {{
                formatMessage(messages.paymentMethodCardExpiry, {
                  month: method.card.exp_month,
                  year: method.card.exp_year,
                })
              }}
            </div>
            <div v-else-if="method.type === 'cashapp'" class="text-secondary">
              {{ method.cashapp.cashtag }}
            </div>
            <div v-else-if="method.type === 'paypal'" class="text-secondary">
              {{ method.paypal.payer_email }}
            </div>
          </div>
        </div>
        <OverflowMenu
          class="btn icon-only transparent"
          :options="
            [
              {
                id: 'primary',
                action: () => editPaymentMethod(index, true),
              },
              {
                id: 'remove',
                action: () => {
                  removePaymentMethodIndex = index;
                  $refs.modal_confirm.show();
                },
                color: 'red',
                hoverOnly: true,
              },
            ].slice(primaryPaymentMethodId === method.id ? 1 : 0, 2)
          "
        >
          <MoreVerticalIcon />
          <template #primary>
            <StarIcon />
            {{ formatMessage(messages.paymentMethodMakePrimary) }}
          </template>
          <template #edit>
            <EditIcon />
            {{ formatMessage(commonMessages.editButton) }}
          </template>
          <template #remove>
            <TrashIcon />
            {{ formatMessage(commonMessages.deleteLabel) }}
          </template>
        </OverflowMenu>
      </div>
    </div>
  </section>
</template>

<script setup>
import {
  commonMessages,
  ConfirmModal,
  NewModal,
  OverflowMenu,
  AnimatedLogo,
  PurchaseModal,
  ButtonStyled,
  CopyCode,
} from "@icmods/ui";
import {
  PlusIcon,
  XIcon,
  CardIcon,
  MoreVerticalIcon,
  TrashIcon,
  EditIcon,
  StarIcon,
  PayPalIcon,
  CurrencyIcon,
  CheckCircleIcon,
  RightArrowIcon,
  UpdatedIcon,
  HistoryIcon,
} from "@icmods/assets";
import { calculateSavings, formatPrice, createStripeElements, getCurrency } from "@icmods/utils";
import { ref, computed } from "vue";
import { products } from "~/generated/state.json";

definePageMeta({
  middleware: "auth",
});

useHead({
  script: [
    {
      src: "https://js.stripe.com/v3/",
      defer: true,
      async: true,
    },
  ],
});

const data = useNuxtApp();
const config = useRuntimeConfig();

const vintl = useVIntl();
const { formatMessage } = vintl;

const deleteModalMessages = defineMessages({
  title: {
    id: "settings.billing.modal.delete.title",
    defaultMessage: "Are you sure you want to remove this payment method?",
  },
  description: {
    id: "settings.billing.modal.delete.description",
    defaultMessage: "This will remove this payment method forever (like really forever).",
  },
  action: {
    id: "settings.billing.modal.delete.action",
    defaultMessage: "Remove this payment method",
  },
});

const cancelModalMessages = defineMessages({
  title: {
    id: "settings.billing.modal.cancel.title",
    defaultMessage: "Are you sure you want to cancel your subscription?",
  },
  description: {
    id: "settings.billing.modal.cancel.description",
    defaultMessage:
      "This will cancel your subscription. You will retain your perks until the end of the current billing cycle.",
  },
  action: {
    id: "settings.billing.modal.cancel.action",
    defaultMessage: "Cancel subscription",
  },
});

const messages = defineMessages({
  subscriptionTitle: {
    id: "settings.billing.subscription.title",
    defaultMessage: "Subscriptions",
  },
  subscriptionDescription: {
    id: "settings.billing.subscription.description",
    defaultMessage: "Manage your Inner Core Mods subscriptions.",
  },
  subscriptionNone: {
    id: "settings.billing.subscription.none",
    defaultMessage: "No active subscriptions.",
  },
  subscriptionActive: {
    id: "settings.billing.subscription.active",
    defaultMessage: "You're currently subscribed to:",
  },
  subscriptionProcessing: {
    id: "settings.billing.subscription.processing",
    defaultMessage: "Your payment is being processed. Perks will activate once payment is complete.",
  },
  subscriptionCancelled: {
    id: "settings.billing.subscription.cancelled",
    defaultMessage: "You've cancelled your subscription.",
  },
  subscriptionCancelledHint: {
    id: "settings.billing.subscription.cancelled-hint",
    defaultMessage: "You will retain your perks until the end of the current billing cycle.",
  },
  subscriptionFailed: {
    id: "settings.billing.subscription.failed",
    defaultMessage: "Your subscription payment failed. Please update your payment method.",
  },
  pricePerInterval: {
    id: "settings.billing.subscription.price-interval",
    defaultMessage: "{price} / {interval}",
  },
  pricePerMonth: {
    id: "settings.billing.subscription.price-month",
    defaultMessage: "{price} / month",
  },
  intervalMonthly: {
    id: "settings.billing.interval.monthly",
    defaultMessage: "month",
  },
  intervalYearly: {
    id: "settings.billing.interval.yearly",
    defaultMessage: "year",
  },
  subscriptionSince: {
    id: "settings.billing.subscription.since",
    defaultMessage: "Since {date}",
  },
  subscriptionRenews: {
    id: "settings.billing.subscription.renews",
    defaultMessage: "Renews {date}",
  },
  subscriptionExpires: {
    id: "settings.billing.subscription.expires",
    defaultMessage: "Expires {date}",
  },
  yearlyOffer: {
    id: "settings.billing.subscription.yearly-offer",
    defaultMessage: "Or {price} / year (save {percent}%)!",
  },
  updateMethod: {
    id: "settings.billing.subscription.action.update-method",
    defaultMessage: "Update method",
  },
  cancelAction: {
    id: "settings.billing.subscription.action.cancel",
    defaultMessage: "Cancel",
  },
  resubscribeAction: {
    id: "settings.billing.subscription.action.resubscribe",
    defaultMessage: "Resubscribe",
  },
  subscribeAction: {
    id: "settings.billing.subscription.action.subscribe",
    defaultMessage: "Subscribe",
  },
  paymentMethodTitle: {
    id: "settings.billing.payment_method.title",
    defaultMessage: "Payment methods",
  },
  paymentMethodNone: {
    id: "settings.billing.payment_method.none",
    defaultMessage: "You have not added any payment methods.",
  },
  paymentMethodHistory: {
    id: "settings.billing.payment_method.action.history",
    defaultMessage: "View past charges",
  },
  paymentMethodAdd: {
    id: "settings.billing.payment_method.action.add",
    defaultMessage: "Add payment method",
  },
  paymentMethodPrimary: {
    id: "settings.billing.payment_method.primary",
    defaultMessage: "Primary",
  },
  paymentMethodMakePrimary: {
    id: "settings.billing.payment_method.action.primary",
    defaultMessage: "Make primary",
  },
  paymentMethodCardDisplay: {
    id: "settings.billing.payment_method.card_display",
    defaultMessage: "{card_brand} ending in {last_four}",
  },
  paymentMethodCardExpiry: {
    id: "settings.billing.payment_method.card_expiry",
    defaultMessage: "Expires {month}/{year}",
  },
});

function formatInterval(interval) {
  if (interval === "monthly") return formatMessage(messages.intervalMonthly);
  if (interval === "yearly") return formatMessage(messages.intervalYearly);
  return interval;
}

const paymentMethodTypes = defineMessages({
  visa: {
    id: "settings.billing.payment_method_type.visa",
    defaultMessage: "Visa",
  },
  amex: { id: "settings.billing.payment_method_type.amex", defaultMessage: "American Express" },
  diners: { id: "settings.billing.payment_method_type.diners", defaultMessage: "Diners Club" },
  discover: { id: "settings.billing.payment_method_type.discover", defaultMessage: "Discover" },
  eftpos: { id: "settings.billing.payment_method_type.eftpos", defaultMessage: "EFTPOS" },
  jcb: { id: "settings.billing.payment_method_type.jcb", defaultMessage: "JCB" },
  mastercard: {
    id: "settings.billing.payment_method_type.mastercard",
    defaultMessage: "MasterCard",
  },
  unionpay: { id: "settings.billing.payment_method_type.unionpay", defaultMessage: "UnionPay" },
  paypal: { id: "settings.billing.payment_method_type.paypal", defaultMessage: "PayPal" },
  cashapp: { id: "settings.billing.payment_method_type.cashapp", defaultMessage: "Cash App" },
  amazon_pay: {
    id: "settings.billing.payment_method_type.amazon_pay",
    defaultMessage: "Amazon Pay",
  },
  unknown: {
    id: "settings.billing.payment_method_type.unknown",
    defaultMessage: "Unknown payment method",
  },
});

let stripe = null;
let elements = null;

function loadStripe() {
  try {
    if (!stripe) {
      stripe = Stripe(config.public.stripePublishableKey);
    }
  } catch (error) {
    console.error("Error loading Stripe:", error);
  }
}

const [
  { data: paymentMethods, refresh: refreshPaymentMethods },
  { data: charges, refresh: refreshCharges },
  { data: customer, refresh: refreshCustomer },
  { data: subscriptions, refresh: refreshSubscriptions },
] = await Promise.all([
  useAsyncData("billing/payment_methods", () =>
    useBaseFetch("billing/payment_methods", { internal: true }),
  ),
  useAsyncData("billing/payments", () => useBaseFetch("billing/payments", { internal: true })),
  useAsyncData("billing/customer", () => useBaseFetch("billing/customer", { internal: true })),
  useAsyncData("billing/subscriptions", () =>
    useBaseFetch("billing/subscriptions", { internal: true }),
  ),
  useAsyncData("billing/products", () => useBaseFetch("billing/products", { internal: true })),
]);

const midasProduct = ref(products.find((x) => x.metadata?.type === "midas"));
const midasSubscription = computed(() =>
  subscriptions.value?.find(
    (x) =>
      x.status === "provisioned" && midasProduct.value?.prices?.find((y) => y.id === x.price_id),
  ),
);
const midasSubscriptionPrice = computed(() =>
  midasSubscription.value
    ? midasProduct.value?.prices?.find((x) => x.id === midasSubscription.value.price_id)
    : null,
);
const midasCharge = computed(() =>
  midasSubscription.value
    ? charges.value?.find((x) => x.subscription_id === midasSubscription.value.id)
    : null,
);

const purchaseModal = ref();
const country = useUserCountry();
const price = computed(() =>
  midasProduct.value?.prices?.find((x) => x.currency_code === getCurrency(country.value)),
);

const primaryPaymentMethodId = computed(() => {
  if (customer.value?.invoice_settings?.default_payment_method) {
    return customer.value.invoice_settings.default_payment_method;
  } else if (paymentMethods.value?.[0]?.id) {
    return paymentMethods.value[0].id;
  } else {
    return null;
  }
});

const addPaymentMethodModal = ref();
const loadingPaymentMethodModal = ref(0);
async function addPaymentMethod() {
  try {
    loadingPaymentMethodModal.value = 0;
    addPaymentMethodModal.value.show();

    const result = await useBaseFetch("billing/payment_method", {
      internal: true,
      method: "POST",
    });

    loadStripe();
    const {
      elements: elementsVal,
      addressElement,
      paymentElement,
    } = createStripeElements(stripe, paymentMethods.value, {
      clientSecret: result.client_secret,
    });

    elements = elementsVal;
    paymentElement.on("ready", () => {
      loadingPaymentMethodModal.value += 1;
    });
    addressElement.on("ready", () => {
      loadingPaymentMethodModal.value += 1;
    });
  } catch (err) {
    data.$notify({
      group: "main",
      title: "An error occurred",
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
}

const loadingAddMethod = ref(false);
async function submit() {
  startLoading();
  loadingAddMethod.value = true;

  loadStripe();
  const { error } = await stripe.confirmSetup({
    elements,
    confirmParams: {
      return_url: `${config.public.siteUrl}/settings/billing`,
    },
  });

  if (error && error.type !== "validation_error") {
    data.$notify({
      group: "main",
      title: "An error occurred",
      text: error.message,
      type: "error",
    });
  } else if (!error) {
    await refresh();
    addPaymentMethodModal.value.close();
  }
  loadingAddMethod.value = false;
  stopLoading();
}

const removePaymentMethodIndex = ref();

async function editPaymentMethod(index, primary) {
  startLoading();
  try {
    await useBaseFetch(`billing/payment_method/${paymentMethods.value[index].id}`, {
      internal: true,
      method: "PATCH",
      data: {
        primary,
      },
    });
    await refresh();
  } catch (err) {
    data.$notify({
      group: "main",
      title: "An error occurred",
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
  stopLoading();
}

async function removePaymentMethod(index) {
  startLoading();
  try {
    await useBaseFetch(`billing/payment_method/${paymentMethods.value[index].id}`, {
      internal: true,
      method: "DELETE",
    });
    await refresh();
  } catch (err) {
    data.$notify({
      group: "main",
      title: "An error occurred",
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
  stopLoading();
}

const cancelSubscriptionId = ref(null);
async function cancelSubscription(id, cancelled) {
  startLoading();
  try {
    await useBaseFetch(`billing/subscription/${id}`, {
      internal: true,
      method: "PATCH",
      body: {
        cancelled,
      },
    });
    await refresh();
  } catch (err) {
    data.$notify({
      group: "main",
      title: "An error occurred",
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
  stopLoading();
}

const modalCancel = ref(null);

const refresh = async () => {
  await Promise.all([
    refreshPaymentMethods(),
    refreshCharges(),
    refreshCustomer(),
    refreshSubscriptions(),
  ]);
};
</script>
