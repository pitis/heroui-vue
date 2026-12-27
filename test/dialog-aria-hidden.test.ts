import { flushPromises, mount } from '@vue/test-utils'
import { AlertDialog, Drawer, Modal, Sheet } from '@pitis/heroui-vue'
import { afterEach, expect, test } from 'vitest'
import { h, nextTick, ref } from 'vue'

// While a modal dialog is open, the rest of the page is hidden from assistive technology
// (`aria-hidden` on everything beside it), and shown again when it closes. With Reka UI 2.11 that
// was undone twice on each close: once when the dialog stopped being present, and again when the
// backdrop finished its exit animation and took the dialog away. The counting behind `aria-hidden`
// survives that twice: from the third dialog on, the page stayed hidden until a reload. Nothing
// looked wrong; a screen reader read nothing. Fixed in Reka UI 2.12, which this package asks for.

afterEach(() => document.body.replaceChildren())

/** The rest of the page: what a dialog hides while it is open. */
function page() {
  const main = document.createElement('main')
  main.textContent = 'The page behind the dialog'
  // The backdrops animate in and out, as @heroui/styles has them: an exit animation is what keeps
  // a closed dialog mounted for a moment, and the double undo needs that moment.
  const style = document.createElement('style')
  style.textContent = '[data-slot$="-backdrop"] { animation-name: backdrop-in; animation-duration: 1s }'
    + '[data-slot$="-backdrop"][data-exiting] { animation-name: backdrop-out; animation-duration: 1s }'
  document.body.append(style, main)
  return main
}

/** Past Reka's wait before it hides the page (it lets the dialog take focus first). */
async function settle() {
  for (let i = 0; i < 4; i++) {
    await flushPromises()
    await nextTick()
  }
  await new Promise(resolve => setTimeout(resolve, 20))
  await flushPromises()
}

/**
 * The backdrop's exit animation ends, as the browser would say it. Modal and AlertDialog wait for
 * it (Reka's presence); Drawer and Sheet hold their own exit, which is over by now.
 */
async function exitEnds(waitsForAnimation: boolean) {
  const backdrop = document.querySelector('[data-slot$="-backdrop"]')
  if (waitsForAnimation)
    expect(backdrop, 'the backdrop stays until its exit animation ends').not.toBeNull()
  const event = new Event('animationend', { bubbles: true })
  Object.assign(event, { animationName: 'backdrop-out' })
  backdrop?.dispatchEvent(event)
  await settle()
  expect(document.querySelector('[role="dialog"], [role="alertdialog"]')).toBeNull()
}

const dialogs = {
  Modal: (open: boolean) => h(Modal, { open }, () => h(Modal.Backdrop, () => h(Modal.Container, () =>
    h(Modal.Dialog, () => h(Modal.Header, () => h(Modal.Heading, () => 'Delete the file?')))))),
  AlertDialog: (open: boolean) => h(AlertDialog, { open }, () => h(AlertDialog.Backdrop, () => h(AlertDialog.Container, () =>
    h(AlertDialog.Dialog, () => h(AlertDialog.Header, () => h(AlertDialog.Heading, () => 'Delete the file?')))))),
  Drawer: (open: boolean) => h(Drawer, { open }, () => h(Drawer.Backdrop, () => h(Drawer.Content, () =>
    h(Drawer.Dialog, () => h(Drawer.Header, () => h(Drawer.Heading, () => 'Filters')))))),
  Sheet: (open: boolean) => h(Sheet, { open }, () => h(Sheet.Backdrop, () => h(Sheet.Content, () =>
    h(Sheet.Dialog, () => h(Sheet.Header, () => h(Sheet.Heading, () => 'Filters')))))),
}

test.each(Object.keys(dialogs) as (keyof typeof dialogs)[])('the page is readable again after every %s, the fifth like the first', async (name) => {
  const behind = page()
  const open = ref(false)
  const wrapper = mount({ render: () => dialogs[name](open.value) }, { attachTo: document.body })
  for (let n = 1; n <= 5; n++) {
    open.value = true
    await settle()
    // Hidden while the dialog is open: without this, the check below would pass with nothing hidden at all.
    expect(behind.getAttribute('aria-hidden'), `${name} ${n}, open`).toBe('true')
    open.value = false
    await settle()
    await exitEnds(name === 'Modal' || name === 'AlertDialog')
    expect(behind.getAttribute('aria-hidden'), `${name} ${n}, closed`).toBeNull()
  }
  wrapper.unmount()
})
