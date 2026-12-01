import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/client'
import type { VoiceCommand } from '../../api/types'

export function useVoiceCommand() {
  return useMutation({
    mutationFn: async (input: { audio: Blob } | { text: string }) => {
      let body: FormData | { text: string }
      if ('audio' in input) {
        body = new FormData()
        const ext = input.audio.type.includes('mp4') ? 'mp4' : input.audio.type.includes('ogg') ? 'ogg' : 'webm'
        body.append('audio', input.audio, `sogo.${ext}`)
      } else {
        body = { text: input.text }
      }
      return (await api<{ voice_command: VoiceCommand }>('/butcher/voice_commands', { method: 'POST', body })).voice_command
    },
  })
}

export function useVoiceDecision() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, decision }: { id: number; decision: 'confirm' | 'cancel' }) =>
      (await api<{ voice_command: VoiceCommand }>(`/butcher/voice_commands/${id}/${decision}`, { method: 'POST' })).voice_command,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['butcher'] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}
