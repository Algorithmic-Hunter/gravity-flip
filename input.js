/**
 * input.js
 * Unified low-latency input handler for keyboard, mouse, touch, and pointer events.
 */

export class InputHandler {
  constructor(canvas, onFlipAction) {
    this.canvas = canvas;
    this.onFlipAction = onFlipAction;
    this.spaceDown = false;

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    this.canvas.addEventListener('pointerdown', this._onPointerDown, { passive: false });
  }

  _handleKeyDown(e) {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      if (!this.spaceDown && !e.repeat) {
        this.spaceDown = true;
        this.onFlipAction();
      }
    }
  }

  _handleKeyUp(e) {
    if (e.code === 'Space' || e.key === ' ') {
      this.spaceDown = false;
    }
  }

  _handlePointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    this.onFlipAction();
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
  }
}
