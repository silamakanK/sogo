class ConversationSerializer
  include Alba::Resource

  attributes :id, :last_message_at

  one :client do
    attributes :id, :name, :phone, :client_type
  end

  attribute :last_message do |conversation|
    message = conversation.messages.last
    message && { body: message.body.present? ? message.body.truncate(80) : "Message vocal", voice: message.audio_duration.present?, sender_id: message.sender_id, created_at: message.created_at }
  end

  attribute :unread_count do |conversation|
    params[:viewer] ? conversation.messages.where(read_at: nil).where.not(sender_id: params[:viewer].id).count : 0
  end
end
