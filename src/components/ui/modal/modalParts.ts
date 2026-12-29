/* Marks Modal's parts: a marker survives memo(), which comparing types does not. */
export type ModalPart = 'header' | 'body' | 'footer' | 'closeButton';

// Symbol.for is the same symbol in every copy of the library in one bundle.
const MODAL_PART = Symbol.for('vaneui.modal.part');

/** Tags a component as a Modal structural part. */
export function markModalPart(component: object, part: ModalPart): void {
  (component as Record<symbol, unknown>)[MODAL_PART] = part;
}

function readPart(type: unknown): ModalPart | undefined {
  if (typeof type !== 'function' && (typeof type !== 'object' || type === null)) return undefined;
  return (type as Record<symbol, unknown>)[MODAL_PART] as ModalPart | undefined;
}

/** Resolves the Modal part kind of a React element type, if any. */
export function getModalPart(type: unknown): ModalPart | undefined {
  return readPart(type) ?? readPart((type as { type?: unknown } | null | undefined)?.type);
}
