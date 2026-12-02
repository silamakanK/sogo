class MessageSerializer
  include Alba::Resource

  attributes :id, :conversation_id, :sender_id, :body, :read_at, :created_at

  # Voice message: its length in seconds; the audio itself is fetched on play (messages/:id/audio).
  attribute :audio_duration, &:audio_duration
end
