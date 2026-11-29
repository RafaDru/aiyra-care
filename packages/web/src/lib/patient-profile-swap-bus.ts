const EVENT = 'ananeri:patient-profile-swap-open'

export function requestPatientProfileSwap(): void {
  window.dispatchEvent(new CustomEvent(EVENT))
}

export function subscribePatientProfileSwapOpen(handler: () => void): () => void {
  const listener = () => handler()
  window.addEventListener(EVENT, listener)
  return () => window.removeEventListener(EVENT, listener)
}