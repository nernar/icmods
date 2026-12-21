<template>
  <NewModal ref="purchaseModal">
    <template #title>
      <span class="text-contrast text-xl font-extrabold">
        <template v-if="product.metadata.type === 'midas'">{{ formatMessage(messages.subscribePlus) }}</template>
        <template v-else>{{ formatMessage(messages.purchaseProduct) }}</template>
      </span>
    </template>
    <div class="flex items-center gap-1 pb-4">
      <span
        :class="{
          'text-secondary': purchaseModalStep !== 0,
          'font-bold': purchaseModalStep === 0,
        }"
      >
        {{ formatMessage(messages.stepPlanSelection) }}
      </span>
      <ChevronRightIcon class="h-5 w-5 text-secondary" />
      <span
        :class="{
          'text-secondary': purchaseModalStep !== 1,
          'font-bold': purchaseModalStep === 1,
        }"
      >
        {{ formatMessage(messages.stepPayment) }}
      </span>
      <ChevronRightIcon class="h-5 w-5 text-secondary" />
      <span
        :class="{
          'text-secondary': purchaseModalStep !== 2,
          'font-bold': purchaseModalStep === 2,
        }"
      >
        {{ formatMessage(messages.stepReview) }}
      </span>
    </div>
    <div v-if="purchaseModalStep === 0" class="md:w-[600px]">
      <div>
        <p class="my-2 text-lg font-bold">{{ formatMessage(messages.chooseBillingInterval) }}</p>
        <div class="flex flex-col gap-4">
          <div
            v-for="([interval, rawPrice], index) in Object.entries(price.prices.intervals)"
            :key="index"
            class="flex cursor-pointer items-center gap-2"
            @click="selectedPlan = interval"
          >
            <RadioButtonChecked v-if="selectedPlan === interval" class="h-8 w-8 text-brand" />
            <RadioButtonIcon v-else class="h-8 w-8 text-secondary" />
            <span
              class="text-lg capitalize"
              :class="{ 'text-secondary': selectedPlan !== interval }"
            >
              {{ interval }}
            </span>
            <span
              v-if="interval === 'yearly'"
              class="rounded-md bg-brand px-2 py-1 font-bold text-brand-inverted"
            >
              {{ formatMessage(messages.savePercent, { percent: calculateSavings(price.prices.intervals.monthly, rawPrice) }) }}
            </span>
            <span class="ml-auto text-lg" :class="{ 'text-secondary': selectedPlan !== interval }">
              {{ formatPrice(locale, rawPrice, price.currency_code) }}
            </span>
          </div>
        </div>
        <div class="mt-4 flex justify-between border-0 border-t border-solid border-code-bg pt-4">
          <span class="text-xl text-secondary">{{ formatMessage(messages.total) }}</span>
          <div class="flex items-baseline gap-2">
            <span class="text-2xl font-extrabold text-primary">
              {{ formatPrice(locale, price.prices.intervals[selectedPlan], price.currency_code) }}
            </span>
            <span class="text-lg text-secondary">/ {{ selectedPlan }}</span>
          </div>
        </div>

        <div class="flex items-center gap-2 pt-4">
          <InfoIcon class="hidden sm:block" />
          <span class="text-sm text-secondary">
            {{ formatMessage(messages.finalPriceNote) }}
          </span>
        </div>
      </div>
    </div>
    <template v-if="purchaseModalStep === 1">
      <div
        v-show="loadingPaymentMethodModal !== 2"
        class="flex min-h-[16rem] items-center justify-center md:w-[600px]"
      >
        <AnimatedLogo class="w-[80px]" />
      </div>
      <div v-show="loadingPaymentMethodModal === 2" class="min-h-[16rem] p-1 md:w-[600px]">
        <div id="address-element"></div>
        <div id="payment-element" class="mt-4"></div>
      </div>
    </template>
    <div v-if="purchaseModalStep === 2" class="md:w-[650px]">
      <div>
        <div class="r-4 rounded-xl bg-bg p-4">
          <p class="my-2 text-lg font-bold text-primary">{{ formatMessage(messages.purchaseDetails) }}</p>
          <div class="mb-2 flex justify-between">
            <span class="text-secondary">Inner Core+ {{ selectedPlan }}</span>
            <span class="text-secondary text-end">
      
              {{ formatPrice(locale, price.prices.intervals[selectedPlan], price.currency_code) }} /
              {{ selectedPlan }}
            </span>
          </div>
          <div class="flex justify-between">
            <span class="text-secondary">{{ formatMessage(messages.tax) }}</span>
            <span class="text-secondary text-end">{{
              formatPrice(locale, tax, price.currency_code)
            }}</span>
          </div>
          <div class="mt-4 flex justify-between border-0 border-t border-solid border-code-bg pt-4">
            <span class="text-lg font-bold">{{ formatMessage(messages.todaysTotal) }}</span>
            <span class="text-lg font-extrabold text-primary text-end">
              {{ formatPrice(locale, price.prices.intervals[selectedPlan], price.currency_code) }}
            </span>
          </div>
        </div>
        <p class="my-2 text-lg font-bold">{{ formatMessage(messages.payWith) }}</p>
        <multiselect
          v-model="selectedPaymentMethod"
          :placeholder="formatMessage(messages.paymentMethodPlaceholder)"
          label="id"
          track-by="id"
          :options="selectablePaymentMethods"
          :option-height="104"
          :show-labels="false"
          :searchable="false"
          :close-on-select="true"
          :allow-empty="false"
          open-direction="top"
          class="max-w-[20rem]"
          @select="selectPaymentMethod"
        >
          <!-- eslint-disable-next-line vue/no-template-shadow -->
          <template #singleLabel="props">
            <div class="flex items-center gap-2">
              <CardIcon v-if="props.option.type === 'card'" class="h-8 w-8" />
              <CurrencyIcon v-else-if="props.option.type === 'cashapp'" class="h-8 w-8" />
              <PayPalIcon v-else-if="props.option.type === 'paypal'" class="h-8 w-8" />

              <span v-if="props.option.type === 'card'">
                {{
                  formatMessage(messages.paymentMethodCardDisplay, {
                    card_brand:
                      formatMessage(paymentMethodTypes[props.option.card.brand]) ??
                      formatMessage(paymentMethodTypes.unknown),
                    last_four: props.option.card.last4,
                  })
                }}
              </span>
              <template v-else>
                {{
                  formatMessage(paymentMethodTypes[props.option.type]) ??
                  formatMessage(paymentMethodTypes.unknown)
                }}
              </template>

              <span v-if="props.option.type === 'cashapp' && props.option.cashapp.cashtag">
                ({{ props.option.cashapp.cashtag }})
              </span>
              <span v-else-if="props.option.type === 'paypal' && props.option.paypal.payer_email">
                ({{ props.option.paypal.payer_email }})
              </span>
            </div>
          </template>
          <!-- eslint-disable-next-line vue/no-template-shadow -->
          <template #option="props">
            <div class="flex items-center gap-2">
              <template v-if="props.option.id === 'new'">
                <PlusIcon class="h-8 w-8" />
                <span class="text-secondary">{{ formatMessage(messages.addPaymentMethod) }}</span>
              </template>
              <template v-else>
                <CardIcon v-if="props.option.type === 'card'" class="h-8 w-8" />
                <CurrencyIcon v-else-if="props.option.type === 'cashapp'" class="h-8 w-8" />
                <PayPalIcon v-else-if="props.option.type === 'paypal'" class="h-8 w-8" />

                <span v-if="props.option.type === 'card'">
                  {{
                    formatMessage(messages.paymentMethodCardDisplay, {
                      card_brand:
                        formatMessage(paymentMethodTypes[props.option.card.brand]) ??
                        formatMessage(paymentMethodTypes.unknown),
                      last_four: props.option.card.last4,
                    })
                  }}
                </span>
                <template v-else>
                  {{
                    formatMessage(paymentMethodTypes[props.option.type]) ??
                    formatMessage(paymentMethodTypes.unknown)
                  }}
                </template>

                <span v-if="props.option.type === 'cashapp'">
                  ({{ props.option.cashapp.cashtag }})
                </span>
                <span v-else-if="props.option.type === 'paypal'">
                  ({{ props.option.paypal.payer_email }})
                </span>
              </template>
            </div>
          </template>
        </multiselect>
      </div>
      <p class="m-0 mt-9 text-sm text-secondary">
        <strong>{{ formatMessage(messages.recurringDisclaimer) }}</strong>
        <br />
        {{ formatMessage(messages.recurringChargeNote, { price: formatPrice(locale, price.prices.intervals[selectedPlan], price.currency_code), interval: selectedPlan }) }}


        <br />
        {{ formatMessage(messages.recurringCancelNote) }}
      </p>
    </div>
    <div class="input-group push-right pt-4">
      <template v-if="purchaseModalStep === 0">
        <button class="btn" @click="$refs.purchaseModal.hide()">
          <XIcon />
          {{ formatMessage(messages.cancel) }}
        </button>
        <button class="btn btn-primary" :disabled="paymentLoading" @click="beginPurchaseFlow(true)">
          <RightArrowIcon />
          {{ formatMessage(messages.select) }}
        </button>
      </template>
      <template v-else-if="purchaseModalStep === 1">
        <button
          class="btn"
          @click="
            () => {
              purchaseModalStep = 0
              loadingPaymentMethodModal = 0
              paymentLoading = false
            }
          "
        >
          {{ formatMessage(messages.back) }}
        </button>
        <button class="btn btn-primary" :disabled="paymentLoading" @click="validatePayment">
          <RightArrowIcon />
          {{ formatMessage(messages.continue) }}
        </button>
      </template>
      <template v-else-if="purchaseModalStep === 2">
        <button class="btn" @click="$refs.purchaseModal.hide()">
          <XIcon />
          {{ formatMessage(messages.cancel) }}
        </button>
        <button class="btn btn-primary" :disabled="paymentLoading" @click="submitPayment">
          <CheckCircleIcon /> {{ formatMessage(messages.subscribe) }}
        </button>
      </template>
    </div>
  </NewModal>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import NewModal from '../modal/NewModal.vue'
import {
  CardIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  CurrencyIcon,
  InfoIcon,
  PayPalIcon,
  PlusIcon,
  RadioButtonChecked,
  RadioButtonIcon,
  RightArrowIcon,
  XIcon,
} from '@icmods/assets'
import AnimatedLogo from '../brand/AnimatedLogo.vue'
import { getCurrency, calculateSavings, formatPrice, createStripeElements } from '@icmods/utils'
import { useVIntl, defineMessages } from '@vintl/vintl'
import { Multiselect } from 'vue-multiselect'

const { locale, formatMessage } = useVIntl()

const props = defineProps({
  product: {
    type: Object,
    required: true,
  },
  customer: {
    type: Object,
    required: true,
  },
  paymentMethods: {
    type: Array,
    required: true,
  },
  country: {
    type: String,
    required: true,
  },
  returnUrl: {
    type: String,
    required: true,
  },
  publishableKey: {
    type: String,
    required: true,
  },
  fetchPaymentData: {
    type: Function,
    default: async () => {},
  },
  sendBillingRequest: {
    type: Function,
    required: true,
  },
  onError: {
    type: Function,
    required: true,
  },
})

const messages = defineMessages({
  cancel: {
    id: 'button.cancel',
    defaultMessage: 'Cancel',
  },
  continue: {
    id: 'button.continue',
    defaultMessage: 'Continue',
  },
  subscribePlus: {
    id: 'omorphia.component.purchase_modal.subscribe_plus',
    defaultMessage: 'Subscribe to Inner Core Plus!',
  },
  purchaseProduct: {
    id: 'omorphia.component.purchase_modal.purchase_product',
    defaultMessage: 'Purchase product',
  },
  stepPlanSelection: {
    id: 'omorphia.component.purchase_modal.step.plan_selection',
    defaultMessage: 'Plan selection',
  },
  stepPayment: {
    id: 'omorphia.component.purchase_modal.step.payment',
    defaultMessage: 'Payment',
  },
  stepReview: {
    id: 'omorphia.component.purchase_modal.step.review',
    defaultMessage: 'Review',
  },
  chooseBillingInterval: {
    id: 'omorphia.component.purchase_modal.choose_billing_interval',
    defaultMessage: 'Choose billing interval',
  },
  savePercent: {
    id: 'omorphia.component.purchase_modal.save_percent',
    defaultMessage: 'SAVE {percent}%',
  },
  total: {
    id: 'omorphia.component.purchase_modal.total',
    defaultMessage: 'Total',
  },
  finalPriceNote: {
    id: 'omorphia.component.purchase_modal.final_price_note',
    defaultMessage: 'Final price and currency will be based on your selected payment method.',
  },
  purchaseDetails: {
    id: 'omorphia.component.purchase_modal.purchase_details',
    defaultMessage: 'Purchase details',
  },
  tax: {
    id: 'omorphia.component.purchase_modal.tax',
    defaultMessage: 'Tax',
  },
  todaysTotal: {
    id: 'omorphia.component.purchase_modal.todays_total',
    defaultMessage: "Today's total",
  },
  payWith: {
    id: 'omorphia.component.purchase_modal.pay_with',
    defaultMessage: 'Pay for it with',
  },
  paymentMethodPlaceholder: {
    id: 'omorphia.component.purchase_modal.payment_method_placeholder',
    defaultMessage: 'Payment method',
  },
  addPaymentMethod: {
    id: 'omorphia.component.purchase_modal.add_payment_method',
    defaultMessage: 'Add payment method',
  },
  recurringDisclaimer: {
    id: 'omorphia.component.purchase_modal.recurring_disclaimer',
    defaultMessage: 'By clicking "Subscribe", you are purchasing a recurring subscription.',
  },
  recurringChargeNote: {
    id: 'omorphia.component.purchase_modal.recurring_charge_note',
    defaultMessage: "You'll be charged {price} / {interval} plus applicable taxes starting today, until you cancel.",
  },
  recurringCancelNote: {
    id: 'omorphia.component.purchase_modal.recurring_cancel_note',
    defaultMessage: 'You can cancel anytime from your settings page.',
  },
  select: {
    id: 'omorphia.component.purchase_modal.button.select',
    defaultMessage: 'Select',
  },
  back: {
    id: 'omorphia.component.purchase_modal.button.back',
    defaultMessage: 'Back',
  },
  subscribe: {
    id: 'omorphia.component.purchase_modal.button.subscribe',
    defaultMessage: 'Subscribe',
  },
  paymentMethodCardDisplay: {
    id: 'omorphia.component.purchase_modal.payment_method_card_display',
    defaultMessage: '{card_brand} ending in {last_four}',
  },
})

const paymentMethodTypes = defineMessages({
  visa: {
    id: 'omorphia.component.purchase_modal.payment_method_type.visa',
    defaultMessage: 'Visa',
  },
  amex: {
    id: 'omorphia.component.purchase_modal.payment_method_type.amex',
    defaultMessage: 'American Express',
  },
  diners: {
    id: 'omorphia.component.purchase_modal.payment_method_type.diners',
    defaultMessage: 'Diners Club',
  },
  discover: {
    id: 'omorphia.component.purchase_modal.payment_method_type.discover',
    defaultMessage: 'Discover',
  },
  eftpos: {
    id: 'omorphia.component.purchase_modal.payment_method_type.eftpos',
    defaultMessage: 'EFTPOS',
  },
  jcb: { id: 'omorphia.component.purchase_modal.payment_method_type.jcb', defaultMessage: 'JCB' },
  mastercard: {
    id: 'omorphia.component.purchase_modal.payment_method_type.mastercard',
    defaultMessage: 'MasterCard',
  },
  unionpay: {
    id: 'omorphia.component.purchase_modal.payment_method_type.unionpay',
    defaultMessage: 'UnionPay',
  },
  paypal: {
    id: 'omorphia.component.purchase_modal.payment_method_type.paypal',
    defaultMessage: 'PayPal',
  },
  cashapp: {
    id: 'omorphia.component.purchase_modal.payment_method_type.cashapp',
    defaultMessage: 'Cash App',
  },
  amazon_pay: {
    id: 'omorphia.component.purchase_modal.payment_method_type.amazon_pay',
    defaultMessage: 'Amazon Pay',
  },
  unknown: {
    id: 'omorphia.component.purchase_modal.payment_method_type.unknown',
    defaultMessage: 'Unknown payment method',
  },
})

let stripe = null
let elements = null

const purchaseModal = ref()
const purchaseModalStep = ref(0)
const loadingPaymentMethodModal = ref(0)
const paymentLoading = ref(false)

const selectedPlan = ref('yearly')
const currency = computed(() => getCurrency(props.country))
const price = computed(() => {
  return (
    props.product?.prices?.find((x) => x.currency_code === currency.value) ??
    props.product?.prices?.find((x) => x.currency_code === 'USD') ??
    null
  )
})

const clientSecret = ref()
const paymentIntentId = ref()
const confirmationToken = ref()
const tax = ref()
const total = ref()

const selectedPaymentMethod = ref()
const inputtedPaymentMethod = ref()
const selectablePaymentMethods = computed(() => {
  const values = [
    ...(props.paymentMethods ?? []),
    {
      id: 'new',
    },
  ]

  if (inputtedPaymentMethod.value) {
    values.unshift(inputtedPaymentMethod.value)
  }

  return values
})

const primaryPaymentMethodId = computed(() => {
  if (
    props.customer &&
    props.customer.invoice_settings &&
    props.customer.invoice_settings.default_payment_method
  ) {
    return props.customer.invoice_settings.default_payment_method
  } else if (props.paymentMethods && props.paymentMethods[0] && props.paymentMethods[0].id) {
    return props.paymentMethods[0].id
  } else {
    return null
  }
})

async function beginPurchaseFlow(skip = false) {
  if (!props.customer) {
    paymentLoading.value = true
    await props.fetchPaymentData()
    paymentLoading.value = false
  }

  if (primaryPaymentMethodId.value && skip) {
    paymentLoading.value = true
    await refreshPayment(null, primaryPaymentMethodId.value)
    paymentLoading.value = false
    purchaseModalStep.value = 2
  } else {
    try {
      loadingPaymentMethodModal.value = 0
      purchaseModalStep.value = 1

      await nextTick()

      const {
        elements: elementsVal,
        addressElement,
        paymentElement,
      } = createStripeElements(stripe, props.paymentMethods, {
        mode: 'payment',
        amount: price.value.prices.intervals[selectedPlan.value],
        currency: price.value.currency_code.toLowerCase(),
        paymentMethodCreation: 'manual',
        setupFutureUsage: 'off_session',
      })

      elements = elementsVal
      paymentElement.on('ready', () => {
        loadingPaymentMethodModal.value += 1
      })
      addressElement.on('ready', () => {
        loadingPaymentMethodModal.value += 1
      })
    } catch (err) {
      props.onError(err)
    }
  }
}

async function createConfirmationToken() {
  const { error, confirmationToken: confirmation } = await stripe.createConfirmationToken({
    elements,
  })

  if (error) {
    props.onError(error)
    return
  }

  return confirmation.id
}

async function validatePayment() {
  paymentLoading.value = true
  const { error: submitError } = await elements.submit()

  if (submitError) {
    paymentLoading.value = false
    props.onError(submitError)
    return
  }

  await refreshPayment(await createConfirmationToken())

  elements.update({ currency: price.value.currency_code.toLowerCase(), amount: total.value })

  loadingPaymentMethodModal.value = 0
  confirmationToken.value = await createConfirmationToken()
  purchaseModalStep.value = 2
  paymentLoading.value = false
}

async function selectPaymentMethod(paymentMethod) {
  if (paymentMethod.id === 'new') {
    await beginPurchaseFlow(false)
  } else if (inputtedPaymentMethod.value && inputtedPaymentMethod.value.id === paymentMethod.id) {
    paymentLoading.value = true
    await refreshPayment(confirmationToken.value)
    paymentLoading.value = false
  } else {
    paymentLoading.value = true
    await refreshPayment(null, paymentMethod.id)
    paymentLoading.value = false
  }
}

async function refreshPayment(confirmationId, paymentMethodId) {
  try {
    const base = confirmationId
      ? {
          type: 'confirmation_token',
          token: confirmationId,
        }
      : {
          type: 'payment_method',
          id: paymentMethodId,
        }

    const result = await props.sendBillingRequest({
      charge: {
        type: 'new',
        product_id: props.product.id,
        interval: selectedPlan.value,
      },
      existing_payment_intent: paymentIntentId.value,
      ...base,
    })

    if (!paymentIntentId.value) {
      paymentIntentId.value = result.payment_intent_id
      clientSecret.value = result.client_secret
    }

    price.value = props.product.prices.find((x) => x.id === result.price_id)
    currency.value = price.value.currency_code
    tax.value = result.tax
    total.value = result.total

    if (confirmationId) {
      confirmationToken.value = confirmationId
      inputtedPaymentMethod.value = result.payment_method
    }

    selectedPaymentMethod.value = result.payment_method
  } catch (err) {
    props.onError(err)
  }
}

async function submitPayment() {
  paymentLoading.value = true
  const { error } = await stripe.confirmPayment({
    clientSecret: clientSecret.value,
    confirmParams: {
      confirmation_token: confirmationToken.value,
      return_url: `${props.returnUrl}?priceId=${price.value.id}&plan=${selectedPlan.value}`,
    },
  })

  if (error) {
    props.onError(error)
  }
  paymentLoading.value = false
}

defineExpose({
  show: () => {
    stripe = Stripe(props.publishableKey)

    selectedPlan.value = 'yearly'

    purchaseModalStep.value = 0
    loadingPaymentMethodModal.value = 0
    paymentLoading.value = false

    purchaseModal.value.show()
  },
})
</script>
<style scoped lang="scss"></style>
