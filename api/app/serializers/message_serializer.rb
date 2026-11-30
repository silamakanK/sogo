class MessageSerializer
  include Alba::Resource

  attributes :id, :conversation_id, :sender_id, :body, :read_at, :created_at
end
