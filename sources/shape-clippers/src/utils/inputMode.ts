// Was the last interaction a pointer (mouse, touch, pen) or the keyboard?
// Buttons clicked with a pointer should not keep focus: Space would then press that button again instead of
// cutting, and a closed window would hand focus back to the button that opened it.
let pointer = false;
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => (pointer = true), true);
  window.addEventListener('keydown', () => (pointer = false), true);
  // A button activated by a pointer (click with detail > 0) gives its focus up right away.
  window.addEventListener(
    'click',
    (e) => {
      if (e.detail > 0 && e.target instanceof Element && e.target.closest('button') && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    true,
  );
}

export function lastInputWasPointer(): boolean {
  return pointer;
}
