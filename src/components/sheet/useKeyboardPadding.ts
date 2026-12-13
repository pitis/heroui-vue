import type { Ref } from 'vue'
import { shallowRef, watchPostEffect } from 'vue'

/**
 * The height of the on-screen keyboard while `active`, as the CSS length @heroui/styles reads from
 * `--sheet-scroll-padding-y`: the keyboard shrinks the visual viewport and leaves 100dvh as it was.
 */
export function useKeyboardPadding(active: Ref<boolean>) {
  const padding = shallowRef<string>()
  watchPostEffect((onCleanup) => {
    const viewport = window.visualViewport
    if (!active.value || !viewport)
      return
    // a pinch zoom shrinks the visual viewport too
    const measure = () => viewport.scale <= 1 && (padding.value = `calc(100dvh - ${viewport.height}px)`)
    measure()
    viewport.addEventListener('resize', measure)
    onCleanup(() => viewport.removeEventListener('resize', measure))
  })
  return padding
}
