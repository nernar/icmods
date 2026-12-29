<template>
  <div>
    <Modal
      v-if="project"
      ref="modalSubmit"
      :header="
        isProjectRejected
          ? formatMessage(messages.resubmitHeader)
          : formatMessage(messages.submitHeader)
      "
    >
      <div class="modal-submit universal-body">
        <span>
          {{ formatMessage(messages.submittingIntro, { title: project.title }) }}
        </span>
        <span>
          {{ formatMessage(messages.makeSureAddressed) }}
          <span class="known-errors">
            {{ formatMessage(messages.repeatedSubmissionsWarning) }}
          </span>
        </span>
        <Checkbox
          v-model="submissionConfirmation"
          :description="formatMessage(messages.confirmAddressedDesc)"
        >
          {{ formatMessage(messages.confirmAddressed) }}
        </Checkbox>
        <div class="input-group push-right">
          <button
            class="iconified-button moderation-button"
            :disabled="!submissionConfirmation"
            @click="resubmit()"
          >
            <ScaleIcon aria-hidden="true" /> {{ formatMessage(messages.resubmitHeader) }}
          </button>
        </div>
      </div>
    </Modal>
    <div v-if="showDeveloperId" class="thread-id">
      {{ formatMessage(messages.threadIdLabel) }} <CopyCode :text="thread.id" />
    </div>
    <div v-if="sortedMessages.length > 0" class="messages universal-card recessed">
      <ThreadMessage
        v-for="message in sortedMessages"
        :key="'message-' + message.id"
        :thread="thread"
        :message="message"
        :members="members"
        :report="report"
        :auth="auth"
        :user-link="userLink"
        :on-delete="onDeleteMessage"
        :format-relative-time="formatRelativeTime"
        raised
        @update-thread="() => updateThreadLocal()"
      />
    </div>
    <p v-else class="empty-thread">{{ formatMessage(messages.emptyThread) }}</p>
    <template v-if="report && report.closed">
      <p>{{ formatMessage(messages.threadClosed) }}</p>
      <button v-if="isUserStaff && onReopenReport" class="iconified-button" @click="reopenReport()">
        <CheckCircleIcon aria-hidden="true" /> {{ formatMessage(messages.reopenThread) }}
      </button>
    </template>
    <template v-else-if="auth?.user && onSendReply && (!report || !report.closed)">
      <div class="markdown-editor-spacing">
        <MarkdownEditor
          v-model="replyBody"
          :media-buttons="props.mediaButtons"
          :heading-buttons="props.headingButtons"
          :placeholder="
            commentary
              ? formatMessage(messages.placeholderComment)
              : sortedMessages.length > 0
                ? formatMessage(messages.placeholderReply)
                : formatMessage(messages.placeholderSend)
          "
          :on-image-upload="props.onUploadImage ? onUploadImage : undefined"
        />
      </div>
      <div class="input-group">
        <button
          v-if="commentary"
          class="btn btn-primary"
          :disabled="!replyBody"
          @click="sendReply()"
        >
          <MicrophoneIcon aria-hidden="true" /> {{ formatMessage(messages.publish) }}
        </button>
        <button
          v-else-if="sortedMessages.length > 0"
          class="btn btn-primary"
          :disabled="!replyBody"
          @click="sendReply()"
        >
          <ReplyIcon aria-hidden="true" /> {{ formatMessage(messages.reply) }}
        </button>
        <button v-else class="btn btn-primary" :disabled="!replyBody" @click="sendReply()">
          <SendIcon aria-hidden="true" /> {{ formatMessage(messages.send) }}
        </button>
        <button
          v-if="isUserStaff"
          class="btn"
          :disabled="!replyBody"
          @click="sendReply(null, true)"
        >
          <ScaleIcon aria-hidden="true" /> {{ formatMessage(messages.addPrivateNote) }}
        </button>
        <template v-if="currentMember && !isUserStaff && project">
          <template v-if="isProjectRejected">
            <button
              v-if="replyBody"
              class="iconified-button moderation-button"
              @click="openResubmitModal(true)"
            >
              <ScaleIcon aria-hidden="true" /> {{ formatMessage(messages.resubmitWithReply) }}
            </button>
            <button
              v-else
              class="iconified-button moderation-button"
              @click="openResubmitModal(false)"
            >
              <ScaleIcon aria-hidden="true" /> {{ formatMessage(messages.resubmitHeader) }}
            </button>
          </template>
        </template>
        <div class="spacer"></div>
        <div class="input-group extra-options">
          <template v-if="report && isUserStaff && onCloseReport">
            <button
              v-if="replyBody"
              class="iconified-button danger-button"
              @click="closeReport(true)"
            >
              <CheckCircleIcon aria-hidden="true" /> {{ formatMessage(messages.closeWithReply) }}
            </button>
            <button v-else class="iconified-button danger-button" @click="closeReport()">
              <CheckCircleIcon aria-hidden="true" /> {{ formatMessage(messages.closeThread) }}
            </button>
          </template>
          <template v-if="project && !commentary && isUserStaff">
            <button
              v-if="replyBody"
              class="btn btn-green"
              :disabled="isProjectApproved"
              @click="sendReply(requestedStatus)"
            >
              <CheckIcon aria-hidden="true" /> {{ formatMessage(messages.approveWithReply) }}
            </button>
            <button
              v-else
              class="btn btn-green"
              :disabled="isProjectApproved"
              @click="setStatus(requestedStatus)"
            >
              <CheckIcon aria-hidden="true" /> {{ formatMessage(messages.approve) }}
            </button>
            <div class="joined-buttons">
              <button
                v-if="replyBody"
                class="btn btn-danger"
                :disabled="project.status === 'rejected'"
                @click="sendReply('rejected')"
              >
                <XIcon aria-hidden="true" /> {{ formatMessage(messages.rejectWithReply) }}
              </button>
              <button
                v-else
                class="btn btn-danger"
                :disabled="project.status === 'rejected'"
                @click="setStatus('rejected')"
              >
                <XIcon aria-hidden="true" /> {{ formatMessage(messages.reject) }}
              </button>
              <OverflowMenu
                class="btn btn-danger btn-dropdown-animation icon-only"
                :options="
                  replyBody
                    ? [
                        {
                          id: 'withhold-reply',
                          color: 'danger',
                          action: () => {
                            sendReply('withheld')
                          },
                          hoverFilled: true,
                          disabled: project.status === 'withheld',
                        },
                      ]
                    : [
                        {
                          id: 'withhold',
                          color: 'danger',
                          action: () => {
                            setStatus('withheld')
                          },
                          hoverFilled: true,
                          disabled: project.status === 'withheld',
                        },
                      ]
                "
              >
                <DropdownIcon style="rotate: 180deg" aria-hidden="true" />
                <template #withhold-reply>
                  <EyeOffIcon aria-hidden="true" /> {{ formatMessage(messages.withholdWithReply) }}
                </template>
                <template #withhold>
                  <EyeOffIcon aria-hidden="true" /> {{ formatMessage(messages.withhold) }}
                </template>
              </OverflowMenu>
            </div>
          </template>
        </div>
      </div>
    </template>
    <div v-else-if="signInLink || onSignIn" class="suggestion-blurb">
      <LightBulbIcon />
      <span>
        {{ formatMessage(messages.signInPrompt) }}
        <AutoLink v-if="signInLink" class="text-link" :to="signInLink">
          {{ formatMessage(messages.signInLink) }}
        </AutoLink>
        <button v-else type="button" class="text-link inline-sign-in-btn" @click="onSignIn()">
          {{ formatMessage(messages.signInLink) }}
        </button>
        {{ formatMessage(messages.signInSuffix) }}
      </span>
    </div>
    <div v-else class="suggestion-blurb read-only-blurb">
      <LightBulbIcon />
      <span>{{ formatMessage(messages.readOnlyNotice) }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useVIntl, defineMessages } from '@vintl/vintl'
import {
  CheckCircleIcon,
  CheckIcon,
  DropdownIcon,
  EyeOffIcon,
  LightBulbIcon,
  MicrophoneIcon,
  ReplyIcon,
  ScaleIcon,
  SendIcon,
  XIcon,
} from '@icmods/assets'
import AutoLink from '../base/AutoLink.vue'
import Checkbox from '../base/Checkbox.vue'
import CopyCode from '../base/CopyCode.vue'
import MarkdownEditor from '../base/MarkdownEditor.vue'
import OverflowMenu from '../base/OverflowMenu.vue'
import Modal from '../modal/Modal.vue'
import ThreadMessage from './ThreadMessage.vue'

const STAFF_ROLES = ['moderator', 'admin']
const APPROVED_STATUSES = ['approved', 'archived', 'unlisted', 'private']
const REJECTED_STATUSES = ['rejected', 'withheld']

const { formatMessage } = useVIntl()
const messages = defineMessages({
  resubmitHeader: {
    id: 'thread.conversation.resubmit-header',
    defaultMessage: 'Resubmit for review',
  },
  submitHeader: {
    id: 'thread.conversation.submit-header',
    defaultMessage: 'Submit for review',
  },
  submittingIntro: {
    id: 'thread.conversation.submitting-intro',
    defaultMessage: "You're submitting {title} to be reviewed again by the moderators.",
  },
  makeSureAddressed: {
    id: 'thread.conversation.make-sure-addressed',
    defaultMessage: 'Make sure you have addressed the comments from the moderation team.',
  },
  repeatedSubmissionsWarning: {
    id: 'thread.conversation.repeated-warning',
    defaultMessage:
      "Repeated submissions without addressing the moderators' comments may result in an account suspension.",
  },
  confirmAddressedDesc: {
    id: 'thread.conversation.confirm-addressed-desc',
    defaultMessage: 'Confirm I have addressed the messages from the moderators',
  },
  confirmAddressed: {
    id: 'thread.conversation.confirm-addressed',
    defaultMessage: "I confirm that I have properly addressed the moderators' comments.",
  },
  threadIdLabel: {
    id: 'thread.conversation.thread-id',
    defaultMessage: 'Thread ID:',
  },
  emptyThread: {
    id: 'thread.summary.empty',
    defaultMessage: 'There are no messages in this thread yet.',
  },
  threadClosed: {
    id: 'thread.conversation.closed',
    defaultMessage: 'This thread is closed and new messages cannot be sent to it.',
  },
  reopenThread: {
    id: 'thread.conversation.reopen',
    defaultMessage: 'Reopen thread',
  },
  placeholderComment: {
    id: 'thread.conversation.placeholder-comment',
    defaultMessage: 'Publish a comment...',
  },
  placeholderReply: {
    id: 'thread.conversation.placeholder-reply',
    defaultMessage: 'Reply to thread...',
  },
  placeholderSend: {
    id: 'thread.conversation.placeholder-send',
    defaultMessage: 'Send a message...',
  },
  publish: {
    id: 'thread.conversation.publish',
    defaultMessage: 'Publish',
  },
  reply: {
    id: 'thread.conversation.reply',
    defaultMessage: 'Reply',
  },
  send: {
    id: 'thread.conversation.send',
    defaultMessage: 'Send',
  },
  addPrivateNote: {
    id: 'thread.conversation.add-private-note',
    defaultMessage: 'Add private note',
  },
  resubmitWithReply: {
    id: 'thread.conversation.resubmit-with-reply',
    defaultMessage: 'Resubmit for review with reply',
  },
  closeWithReply: {
    id: 'thread.conversation.close-with-reply',
    defaultMessage: 'Close with reply',
  },
  closeThread: {
    id: 'thread.conversation.close-thread',
    defaultMessage: 'Close thread',
  },
  approveWithReply: {
    id: 'thread.conversation.approve-with-reply',
    defaultMessage: 'Approve with reply',
  },
  approve: {
    id: 'thread.conversation.approve',
    defaultMessage: 'Approve',
  },
  rejectWithReply: {
    id: 'thread.conversation.reject-with-reply',
    defaultMessage: 'Reject with reply',
  },
  reject: {
    id: 'thread.conversation.reject',
    defaultMessage: 'Reject',
  },
  withholdWithReply: {
    id: 'thread.conversation.withhold-with-reply',
    defaultMessage: 'Withhold with reply',
  },
  withhold: {
    id: 'thread.conversation.withhold',
    defaultMessage: 'Withhold',
  },
  signInPrompt: {
    id: 'thread.conversation.sign-in-prompt',
    defaultMessage: 'Would you like to share your impressions or support developer?',
  },
  signInLink: {
    id: 'thread.conversation.sign-in-link',
    defaultMessage: 'Sign in',
  },
  signInSuffix: {
    id: 'thread.conversation.sign-in-suffix',
    defaultMessage: 'to leave a comment.',
  },
  readOnlyNotice: {
    id: 'thread.conversation.read-only',
    defaultMessage: 'Comments are currently available in read-only mode in the app.',
  },
})

const props = defineProps({
  thread: {
    type: Object,
    required: true,
  },
  report: {
    type: Object,
    default: null,
  },
  project: {
    type: Object,
    default: null,
  },
  commentary: {
    type: Boolean,
    default: false,
  },
  setStatus: {
    type: Function,
    default: () => {},
  },
  currentMember: {
    type: Object,
    default: null,
  },
  mediaButtons: {
    type: Boolean,
    default: true,
  },
  headingButtons: {
    type: Boolean,
    default: true,
  },
  auth: {
    type: Object,
    default: null,
  },
  userLink: {
    type: Function,
    default: (username) => `/user/${username}`,
  },
  signInLink: {
    type: String,
    default: '',
  },
  onSignIn: {
    type: Function,
    default: null,
  },
  showDeveloperId: {
    type: Boolean,
    default: false,
  },
  formatRelativeTime: {
    type: Function,
    default: null,
  },
  onSendReply: {
    type: Function,
    default: null,
  },
  onDeleteMessage: {
    type: Function,
    default: null,
  },
  onUploadImage: {
    type: Function,
    default: null,
  },
  onCloseReport: {
    type: Function,
    default: null,
  },
  onReopenReport: {
    type: Function,
    default: null,
  },
  onRefreshThread: {
    type: Function,
    default: null,
  },
})

const emit = defineEmits(['update-thread'])

const isUserStaff = computed(() => {
  const user = props.auth?.user
  return Boolean(user && STAFF_ROLES.includes(user.role))
})

const isProjectApproved = computed(() =>
  Boolean(props.project && APPROVED_STATUSES.includes(props.project.status)),
)
const isProjectRejected = computed(() =>
  Boolean(props.project && REJECTED_STATUSES.includes(props.project.status)),
)

const members = computed(() => {
  const map = {}
  for (const member of props.thread.members || []) {
    map[member.id] = member
  }
  return map
})

const replyBody = ref('')
const imageIDs = ref([])
const modalSubmit = ref(null)

const sortedMessages = computed(() => {
  if (props.thread?.messages) {
    return props.thread.messages
      .slice()
      .sort((a, b) => new Date(a.created).getTime() - new Date(b.created).getTime())
  }
  return []
})

async function updateThreadLocal() {
  if (props.onRefreshThread) {
    const thread = await props.onRefreshThread()
    emit('update-thread', thread)
  } else {
    emit('update-thread')
  }
}

async function onUploadImage(file) {
  if (!props.onUploadImage) return ''
  const response = await props.onUploadImage(file)
  if (response?.id) {
    imageIDs.value.push(response.id)
    imageIDs.value = imageIDs.value.slice(-10)
  }
  return response?.url ?? response
}

async function sendReply(status = null, privateMessage = false) {
  if (!props.onSendReply) return
  const payload = {
    body: {
      type: 'text',
      body: replyBody.value,
      private: privateMessage,
    },
  }
  if (imageIDs.value.length > 0) {
    payload.body = {
      ...payload.body,
      uploaded_images: imageIDs.value,
    }
  }
  const ok = await props.onSendReply(payload, { status, privateMessage })
  if (ok !== false) {
    replyBody.value = ''
    imageIDs.value = []
    await updateThreadLocal()
    if (status !== null) {
      await props.setStatus(status)
    }
  }
}

async function closeReport(reply) {
  if (reply) {
    await sendReply()
  }
  if (props.onCloseReport) {
    const ok = await props.onCloseReport()
    if (ok !== false) {
      await updateThreadLocal()
    }
  }
}

async function reopenReport() {
  if (props.onReopenReport) {
    const ok = await props.onReopenReport()
    if (ok !== false) {
      await updateThreadLocal()
    }
  }
}

const replyWithSubmission = ref(false)
const submissionConfirmation = ref(false)

function openResubmitModal(reply) {
  submissionConfirmation.value = false
  replyWithSubmission.value = reply
  modalSubmit.value?.show()
}

async function resubmit() {
  if (replyWithSubmission.value) {
    await sendReply('processing')
  } else {
    await props.setStatus('processing')
  }
  modalSubmit.value?.hide()
}

const requestedStatus = computed(() => props.project?.requested_status ?? 'approved')
</script>

<style lang="scss" scoped>
.markdown-editor-spacing {
  margin-bottom: var(--gap-md);
}

.messages {
  display: flex;
  flex-direction: column;
  padding: var(--spacing-card-md, 0.5rem);
  gap: 0.25rem;
  background-color: var(--color-bg);
  border-radius: var(--size-rounded-card, var(--radius-xl, 1rem));
}

.empty-thread {
  color: var(--color-secondary);
  margin: 0.5rem 0;
}

.thread-id {
  margin-bottom: var(--spacing-card-md, 0.75rem);
  font-weight: bold;
  color: var(--color-heading, var(--color-contrast));
}

.input-group {
  .spacer {
    flex-grow: 1;
    flex-shrink: 1;
  }

  .extra-options {
    flex-basis: fit-content;
  }
}

.suggestion-blurb {
  display: flex;
  align-items: center;
  gap: var(--gap-xs);
  margin-top: var(--gap-sm);
  color: var(--color-secondary);

  svg {
    width: 1.125rem;
    height: 1.125rem;
    flex-shrink: 0;
  }
}

.inline-sign-in-btn {
  background: transparent;
  border: 0;
  padding: 0;
  font: inherit;
  cursor: pointer;
}

.modal-submit {
  padding: var(--spacing-card-bg, 1rem);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-lg, 1rem);
}
</style>
