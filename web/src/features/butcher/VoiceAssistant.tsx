import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { FormError } from '../../components/FormError'
import { MicIcon } from '../../components/icons/Mic'
import { canRecord, preferredAudioFormat } from '../../lib/recorder'
import { useVoiceCommand, useVoiceDecision } from './voice'

const MAX_RECORDING_MS = 30_000

/**
 * "Parler à Sogo": the butcher speaks (or types), Sogo shows what it understood,
 * and nothing happens until he taps "Confirmer".
 */
export function VoiceAssistant() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 flex h-[76px] items-center justify-center gap-3.5 rounded-[22px] bg-ink text-lg font-bold text-white"
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-brand">
          <MicIcon />
        </span>
        Parler à Sogo
      </button>
      <p className="text-center text-lg text-muted">Ex. : « j'ai reçu 10 sacs de côtes de 10 kilos et 4 sacs de haché de 5 »</p>
      {open && <VoiceSheet onClose={() => setOpen(false)} />}
    </>
  )
}

function VoiceSheet({ onClose }: { onClose: () => void }) {
  const command = useVoiceCommand()
  const decision = useVoiceDecision()
  const [recording, setRecording] = useState(false)
  const [typing, setTyping] = useState(!canRecord())
  const [text, setText] = useState('')
  const [micError, setMicError] = useState<string | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(
    () => () => {
      window.clearTimeout(timer.current)
      recorder.current?.stream.getTracks().forEach((t) => t.stop())
    },
    [],
  )

  async function startRecording() {
    setMicError(null)
    command.reset()
    decision.reset()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const chunks: Blob[] = []
      const rec = new MediaRecorder(stream, preferredAudioFormat())
      rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data)
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        setRecording(false)
        const audio = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
        if (audio.size > 0) command.mutate({ audio })
      }
      recorder.current = rec
      rec.start()
      setRecording(true)
      timer.current = window.setTimeout(() => rec.state === 'recording' && rec.stop(), MAX_RECORDING_MS)
    } catch {
      setMicError("Le micro n'est pas accessible. Autorisez-le, ou écrivez votre demande.")
      setTyping(true)
    }
  }

  function stopRecording() {
    window.clearTimeout(timer.current)
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }

  function submitText(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return
    decision.reset()
    command.mutate({ text: text.trim() })
  }

  const proposal = command.data
  const done = decision.data

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/50 md:items-center md:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Parler à Sogo"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-[480px] flex-col gap-4 overflow-y-auto rounded-t-3xl bg-sand p-6 pb-10 text-lg md:max-w-[560px] md:rounded-3xl md:pb-6"
      >
        <h2 className="font-display text-2xl font-bold">Parler à Sogo</h2>

        {done ? (
          <>
            <p role="status" className="rounded-2xl bg-[#DCEBE2] p-4 font-semibold text-success">
              {done.status === 'executed' ? "C'est fait." : 'Annulé, rien n’a été changé.'}
            </p>
            {done.status === 'executed' && done.result && (
              <ul className="flex flex-col gap-1.5 rounded-2xl bg-white p-4">
                {done.result.split('\n').map((line) => (
                  <li key={line} className="flex gap-2">
                    <span className="text-success" aria-hidden="true">✓</span>
                    {line}
                  </li>
                ))}
              </ul>
            )}
            <Button onClick={onClose} className="h-16 text-lg">Fermer</Button>
          </>
        ) : proposal?.status === 'proposed' ? (
          <>
            <p className="text-muted">Vous avez dit : « {proposal.transcript} »</p>
            <div className="rounded-2xl border-2 border-brand bg-white p-4">
              <div className="text-base font-semibold tracking-wide text-brand">JE VAIS FAIRE :</div>
              {(proposal.steps?.length ?? 0) > 1 ? (
                <ol className="mt-1 flex flex-col gap-2" aria-label="Actions proposées">
                  {proposal.steps!.map((step, index) => (
                    <li key={step} className="flex gap-3 text-xl font-bold">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-base text-white">{index + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="text-xl font-bold">{proposal.summary}</div>
              )}
            </div>
            <FormError message={decision.error?.message} />
            <button
              type="button"
              disabled={decision.isPending}
              onClick={() => decision.mutate({ id: proposal.id, decision: 'confirm' })}
              className="h-16 rounded-2xl bg-success text-xl font-bold text-white disabled:opacity-50"
            >
              {(proposal.steps?.length ?? 0) > 1 ? `Tout confirmer (${proposal.steps!.length})` : 'Confirmer'}
            </button>
            <button
              type="button"
              disabled={decision.isPending}
              onClick={() => decision.mutate({ id: proposal.id, decision: 'cancel' })}
              className="h-14 rounded-2xl border-2 border-line bg-white text-lg font-semibold"
            >
              Annuler
            </button>
          </>
        ) : (
          <>
            {proposal?.status === 'not_understood' && (
              <div role="alert" className="rounded-2xl bg-[#FBEFD6] p-4 text-[#7A4E0B]">
                <div className="text-muted">Vous avez dit : « {proposal.transcript} »</div>
                <div className="font-semibold whitespace-pre-line">{proposal.result}</div>
              </div>
            )}
            <FormError message={micError ?? command.error?.message} />

            {!typing && (
              <button
                type="button"
                disabled={command.isPending}
                onClick={recording ? stopRecording : startRecording}
                aria-pressed={recording}
                className={`flex h-28 flex-col items-center justify-center gap-1 rounded-3xl text-xl font-bold text-white disabled:opacity-60 ${
                  recording ? 'animate-pulse bg-brand' : 'bg-ink'
                }`}
              >
                <MicIcon />
                {command.isPending ? 'Sogo réfléchit…' : recording ? 'J’écoute… touchez pour finir' : 'Touchez et parlez'}
              </button>
            )}

            {typing ? (
              <form onSubmit={submitText} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1">
                  Votre demande
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="ajoute 10 sacs de côtes de 10 kilos"
                    className="h-14 rounded-xl border-2 border-line bg-white px-3 text-lg outline-none focus:border-brand"
                  />
                </label>
                <Button type="submit" disabled={command.isPending || !text.trim()} className="h-14 text-lg">
                  {command.isPending ? 'Sogo réfléchit…' : 'Envoyer'}
                </Button>
                {canRecord() && (
                  <button type="button" onClick={() => setTyping(false)} className="h-12 text-lg font-semibold text-brand">
                    Parler plutôt
                  </button>
                )}
              </form>
            ) : (
              <button type="button" onClick={() => setTyping(true)} className="h-12 text-lg font-semibold text-brand">
                Écrire plutôt
              </button>
            )}
            <button type="button" onClick={onClose} className="h-12 text-lg text-muted">
              Fermer
            </button>
          </>
        )}
      </div>
    </div>
  )
}
