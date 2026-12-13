import type { VNodeChild } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { Autocomplete, Checkbox, Dropdown, ListBox, Select, Sheet, ToggleButton } from 'heroui-vue'
import { afterEach, expect, test, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'

// What @heroui/react 3.2.8 and 3.2.9 changed in its markup and behaviour (the rest of both is in @heroui/styles).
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

test('the Select and Autocomplete chevrons turn two frames after the popover opens', async () => {
  for (const [Root, name] of [[Select, 'select'], [Autocomplete, 'autocomplete']] as const) {
    const frames: FrameRequestCallback[] = []
    const open = ref(false)
    const wrapper = await render(() => h(Root, { open: open.value }, () => h(Root.Trigger, () => [h(Root.Value), h(Root.Indicator)])))
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame))
    const isTurned = () => slot(`${name}-default-indicator`)!.dataset.open === 'true'

    open.value = true
    await nextTick()
    for (let frame = 0; frame < 2; frame++) {
      expect(isTurned()).toBe(false)
      frames.splice(0).forEach(run => run(0))
      await nextTick()
    }
    expect(isTurned()).toBe(true)
    wrapper.unmount()
    vi.unstubAllGlobals()
  }
})

test('a Select that starts open has its chevron turned from the first render', async () => {
  await render(() => h(Select, { open: true }, () => h(Select.Trigger, () => h(Select.Indicator))))
  expect(slot('select-default-indicator')!.dataset.open).toBe('true')
})

test('Autocomplete.Indicator sits in its indicator-button; a class goes to the chevron', async () => {
  await render(() => h(Autocomplete, () => h(Autocomplete.Trigger, () => h(Autocomplete.Indicator, { class: 'mine' }))))
  const button = slot('autocomplete-indicator-button')!
  const chevron = slot('autocomplete-default-indicator')!
  expect(button.className).toBe('autocomplete__indicator-button')
  expect(chevron.parentElement).toBe(button)
  expect(chevron.classList.contains('mine')).toBe(true)
})

test('a list in a popover is no taller than the room next to its trigger', async () => {
  const wrapper = await render(() => [
    h(Select, { open: true }, () => [h(Select.Trigger), h(Select.Popover, () => h(ListBox))]),
    h(Dropdown, { open: true }, () => [h(Dropdown.Trigger, () => 'Open'), h(Dropdown.Popover, () => h(Dropdown.Menu))]),
  ])
  expect(slot('select-popover')!.style.maxHeight).toBe('var(--reka-select-content-available-height)')
  expect(slot('dropdown-popover')!.style.maxHeight).toBe('var(--reka-dropdown-menu-content-available-height)')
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
