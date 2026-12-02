class MessageSerializer
  include Alba::Resource

  attributes :id, :conversation_id, :sender_id, :body, :read_at, :created_at

  # Voice message: its length in seconds; the audio itself is fetched on play (messages/:id/audio).
  attribute :audio_duration, &:audio_duration

  # "Commande créée par le boucher" card, priced with the current catalogue.
  attribute :order_proposal do |message|
    proposal = message.order_proposal
    next nil unless proposal

    { id: proposal.id, status: proposal.status, fulfillment: proposal.fulfillment, delivery_address: proposal.delivery_address,
      requested_for: proposal.requested_for, lines: proposal.lines, total_cents: proposal.total_cents, order_ids: proposal.order_ids }
  end
end
