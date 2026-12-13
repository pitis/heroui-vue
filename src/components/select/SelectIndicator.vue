<script setup lang="ts">
import { inject } from 'vue'
import { useFrameDeferred } from '../../utils/frame-deferred'
import { IconChevronDown } from '../icons'
import { selectKey } from './context'

const select = inject(selectKey)!
const isOpen = useFrameDeferred(() => select.open)
</script>

<template>
  <span v-if="$slots.default" aria-hidden="true" :data-slot="`${select.prefix}-indicator`" :class="select.slots.indicator()" :data-open="isOpen || undefined">
    <slot />
  </span>
  <IconChevronDown v-else :data-slot="`${select.prefix}-default-indicator`" :class="select.slots.indicator()" :data-open="isOpen || undefined" />
</template>
