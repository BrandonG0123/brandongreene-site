// The one Pause motion choice, remembered across pages and visits under the same
// localStorage key the site uses (src/scripts/motion-pref.ts), so pausing on the
// mat still holds on the case study and back.

const KEY = 'motion';

export function motionPaused() {
  try {
    return localStorage.getItem(KEY) === 'paused';
  } catch {
    return false;
  }
}

export function setMotionPaused(paused) {
  try {
    localStorage.setItem(KEY, paused ? 'paused' : 'playing');
  } catch {
    // storage blocked: this page view only
  }
}

/** Wires a Pause motion button: its label, its pressed state and the stored choice. */
export function pauseButton(button, onChange) {
  const show = (p) => {
    button.setAttribute('aria-pressed', String(p));
    button.textContent = p ? 'Play motion' : 'Pause motion';
  };
  show(motionPaused());
  button.addEventListener('click', () => {
    const p = button.getAttribute('aria-pressed') !== 'true';
    setMotionPaused(p);
    show(p);
    onChange(p);
  });
  return motionPaused();
}
