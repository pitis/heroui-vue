import type { Component, VNodeChild } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { Autocomplete, Checkbox, ColorPicker, ComboBox, DatePicker, DateRangePicker, Dropdown, Popover, Select, Sheet, ToggleButton, Tooltip } from '@pitis/heroui-vue'
import { afterEach, expect, test, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'

// What @heroui/react 3.2.8 and 3.2.9 changed in its markup and behaviour (the rest of both is in @heroui/styles),
// and the popover height limit the port was missing, which the 3.2.9 styles rely on.
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

async function render(node: () => VNodeChild) {
  const wrapper = mount({ render: node }, { attachTo: document.body })
  await flushPromises()
  return wrapper
}

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)

test('ToggleButton fullWidth fills its container', async () => {
  const wrapper = await render(() => [h(ToggleButton, { fullWidth: true }, () => 'A'), h(ToggleButton, () => 'B')])
  const [full, plain] = wrapper.findAll('button')
  expect(full!.classes()).toContain('toggle-button--full-width')
  expect(plain!.classes()).not.toContain('toggle-button--full-width')
})

test('the indeterminate line of a Checkbox is always there, so the styles can fade it', async () => {
  await render(() => h(Checkbox, () => h(Checkbox.Content, () => h(Checkbox.Control, () => h(Checkbox.Indicator)))))
  expect(slot('checkbox-default-indicator--indeterminate')).not.toBeNull()
})

test('an indeterminate Checkbox has the attribute that shows the line, only while it is indeterminate', async () => {
  const isIndeterminate = ref(true)
  await render(() => h(Checkbox, { isIndeterminate: isIndeterminate.value }))
  expect(slot('checkbox')!.dataset.indeterminate).toBe('true')
  isIndeterminate.value = false
  await nextTick()
  expect(slot('checkbox')!.dataset.indeterminate).toBeUndefined()
})

test('the Select and Autocomplete chevrons turn two frames after the popover opens or closes', async () => {
  for (const [Root, name] of [[Select, 'select'], [Autocomplete, 'autocomplete']] as const) {
    const frames: FrameRequestCallback[] = []
    const open = ref(false)
    const wrapper = await render(() => h(Root, { open: open.value }, () => h(Root.Trigger, () => [h(Root.Value), h(Root.Indicator)])))
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame))
    const isTurned = () => slot(`${name}-default-indicator`)!.dataset.open === 'true'

    for (const next of [true, false]) {
      open.value = next
      await nextTick()
      for (let frame = 0; frame < 2; frame++) {
        expect(isTurned()).toBe(!next)
        frames.splice(0).forEach(run => run(0))
        await nextTick()
      }
      expect(isTurned()).toBe(next)
    }
    wrapper.unmount()
    vi.unstubAllGlobals()
  }
})

test('a Select that starts open has its chevron turned from the first render', async () => {
  await render(() => h(Select, { open: true }, () => h(Select.Trigger, () => h(Select.Indicator))))
  expect(slot('select-default-indicator')!.dataset.open).toBe('true')
})

test('an icon of your own in Select.Indicator and Autocomplete.Indicator replaces the chevron and turns too', async () => {
  for (const [Root, name] of [[Select, 'select'], [Autocomplete, 'autocomplete']] as const) {
    const wrapper = await render(() => h(Root, { open: true }, () => h(Root.Trigger, () => h(Root.Indicator, () => h('i', { id: 'mine' })))))
    expect(slot(`${name}-indicator`)!.querySelector('#mine')).not.toBeNull()
    expect(slot(`${name}-indicator`)!.dataset.open).toBe('true')
    expect(slot(`${name}-default-indicator`)).toBeNull()
    wrapper.unmount()
  }
})

test('Autocomplete.Indicator sits in its indicator-button; a class goes to the chevron', async () => {
  await render(() => h(Autocomplete, () => h(Autocomplete.Trigger, () => h(Autocomplete.Indicator, { class: 'mine' }))))
  const button = slot('autocomplete-indicator-button')!
  const chevron = slot('autocomplete-default-indicator')!
  expect(button.className).toBe('autocomplete__indicator-button')
  expect(chevron.parentElement).toBe(button)
  expect(chevron.classList.contains('mine')).toBe(true)
})

const openOverlay = (Root: Component, Trigger: Component, Content: Component) =>
  render(() => h(Root, { open: true }, () => [h(Trigger, () => 'Open'), h(Content, () => 'Content')]))

test('a list or picker in a popover is no taller than the room next to its trigger', async () => {
  for (const [name, Root, Trigger, Content] of [
    ['select', Select, Select.Trigger, Select.Popover],
    ['autocomplete', Autocomplete, Autocomplete.Trigger, Autocomplete.Popover],
    ['combo-box', ComboBox, ComboBox.Trigger, ComboBox.Popover],
    ['dropdown', Dropdown, Dropdown.Trigger, Dropdown.Popover],
    ['date-picker', DatePicker, DatePicker.Trigger, DatePicker.Popover],
    ['date-range-picker', DateRangePicker, DateRangePicker.Trigger, DateRangePicker.Popover],
    ['color-picker', ColorPicker, ColorPicker.Trigger, ColorPicker.Popover],
  ] as const) {
    const wrapper = await openOverlay(Root, Trigger, Content)
    const { style } = slot(`${name}-popover`)!
    // the variable is one Reka sets on this element: with a wrong name there would be no limit, and no error
    const variable = /^var\((.+)\)$/.exec(style.maxHeight)?.[1] ?? ''
    expect(style.getPropertyValue(variable), name).not.toBe('')
    wrapper.unmount()
  }
})

test('Popover and Tooltip have no height limit: they do not scroll, so their content would spill out', async () => {
  for (const [name, Root, Trigger, Content] of [
    ['popover', Popover, Popover.Trigger, Popover.Content],
    ['tooltip', Tooltip, Tooltip.Trigger, Tooltip.Content],
  ] as const) {
    const wrapper = await openOverlay(Root, Trigger, Content)
    expect(slot(name)!.style.maxHeight, name).toBe('')
    wrapper.unmount()
  }
})

test('Autocomplete.Filter is a column that shrinks, so in a short popover the list scrolls', async () => {
  const wrapper = await render(() => h(Autocomplete, { open: true }, () => [h(Autocomplete.Trigger), h(Autocomplete.Popover, () => h(Autocomplete.Filter))]))
  const { display, flexDirection, minHeight } = slot('autocomplete-filter')!.style
  expect([display, flexDirection, Number.parseFloat(minHeight)]).toEqual(['flex', 'column', 0])
  wrapper.unmount()
})

test('a Sheet leaves room for the on-screen keyboard, and ignores pinch zoom', async () => {
  const viewport = Object.assign(new EventTarget(), { height: 800, scale: 1 })
  vi.stubGlobal('visualViewport', viewport)
  const wrapper = await render(() => h(Sheet, { open: true }, () => h(Sheet.Backdrop, () => h(Sheet.Content, () => h(Sheet.Dialog, () => h(Sheet.Heading, () => 'Share'))))))
  const padding = () => slot('sheet-overlay')!.style.getPropertyValue('--sheet-scroll-padding-y')
  const resize = async (size: { height: number, scale: number }) => {
    Object.assign(viewport, size)
    viewport.dispatchEvent(new Event('resize'))
    await nextTick()
  }
  expect(padding()).toBe('calc(100dvh - 800px)')
  await resize({ height: 500, scale: 1 })
  expect(padding()).toBe('calc(100dvh - 500px)')
  await resize({ height: 250, scale: 2 })
  expect(padding()).toBe('calc(100dvh - 500px)')
  wrapper.unmount()
})

test('a Sheet opened later measures the keyboard then, and stops listening once closed', async () => {
  const viewport = Object.assign(new EventTarget(), { height: 800, scale: 1 })
  const removed = vi.spyOn(viewport, 'removeEventListener')
  vi.stubGlobal('visualViewport', viewport)
  const open = ref(false)
  const wrapper = await render(() => h(Sheet, { open: open.value }, () => h(Sheet.Backdrop, () => h(Sheet.Content, () => h(Sheet.Dialog, () => h(Sheet.Heading, () => 'Share'))))))
  viewport.height = 500
  open.value = true
  await flushPromises()
  expect(slot('sheet-overlay')!.style.getPropertyValue('--sheet-scroll-padding-y')).toBe('calc(100dvh - 500px)')
  expect(removed).not.toHaveBeenCalled()
  open.value = false
  await vi.waitFor(() => expect(removed).toHaveBeenCalledOnce())
  wrapper.unmount()
})
