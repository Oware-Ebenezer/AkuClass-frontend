import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => { cleanup(); localStorage.clear(); });

// jsdom does not implement modal dialogs. This keeps the parts the app relies on:
// the open state, focus returning to the opener, and an asynchronous close event.
const openers = new WeakMap<HTMLDialogElement, Element | null>();
HTMLDialogElement.prototype.showModal = function () {
  if (this.open) throw new DOMException('Already open', 'InvalidStateError');
  openers.set(this, document.activeElement);
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close = function () {
  if (!this.open) return;
  this.removeAttribute('open');
  (openers.get(this) as HTMLElement | null)?.focus();
  setTimeout(() => this.dispatchEvent(new Event('close')));
};
