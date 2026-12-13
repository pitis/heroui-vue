<script setup lang="ts">
import { autocompleteVariants } from '@heroui/styles'
import { inject } from 'vue'
import { selectKey } from '../select/context'
import SelectIndicator from '../select/SelectIndicator.vue'

// attrs (class…) go on the indicator, as in React
defineOptions({ inheritAttrs: false })

const select = inject(selectKey)!
</script>

<template>
  <!-- React Aria's trigger button; here the whole Autocomplete.Trigger is the button, so this is only its look -->
  <span aria-hidden="true" data-slot="autocomplete-indicator-button" :class="autocompleteVariants().indicatorButton()" :data-disabled="select.isDisabled || undefined">
    <SelectIndicator v-bind="$attrs">
      <template v-if="$slots.default" #default>
        <slot />
      </template>
    </SelectIndicator>
  </span>
</template>
