// Browser audio recording, shared by "Parler à Sogo" and the chat voice messages.

// OGG/Opus first (Firefox), then MP4/AAC (Safari), then WebM/Opus (Chrome).
const AUDIO_FORMATS = ['audio/ogg;codecs=opus', 'audio/mp4', 'audio/webm;codecs=opus']

export function canRecord() {
  return typeof window !== 'undefined' && 'MediaRecorder' in window && Boolean(navigator.mediaDevices?.getUserMedia)
}

export function preferredAudioFormat(): MediaRecorderOptions | undefined {
  const mimeType = AUDIO_FORMATS.find((type) => MediaRecorder.isTypeSupported?.(type))
  return mimeType ? { mimeType } : undefined
}

export function audioExtension(type: string) {
  return type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'
}

/** A readable message when the microphone cannot be used. */
export function microphoneError(error: unknown) {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'Autorisez le micro dans les réglages du navigateur.'
  if (name === 'NotFoundError') return 'Aucun micro trouvé sur cet appareil.'
  return "Le micro n'a pas pu démarrer."
}

/** 75 → "1:15" */
export function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}
