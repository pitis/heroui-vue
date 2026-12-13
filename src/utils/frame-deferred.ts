import { shallowRef, watch } from 'vue'

/**
 * `value`, with changes applied two animation frames later; the first render has it as is.
 * Opening a select locks page scroll and hides the rest of the page in the same update, and on iOS Safari
 * an indicator turned in that update can lose its transition.
 */
export function useFrameDeferred(value: () => boolean) {
  const deferred = shallowRef(value())
  watch(value, (next, _previous, onCleanup) => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => (deferred.value = next))
    })
    onCleanup(() => cancelAnimationFrame(frame))
  })
  return deferred
}
