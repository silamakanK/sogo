module Messages
  # Pushes a chat message live to both sides of the conversation.
  module Broadcast
    module_function

    def call(message, sender:)
      conversation = message.conversation
      ConversationChannel.broadcast_to(conversation, { type: "message", message: MessageSerializer.new(message).to_h })
      if sender.client?
        ButcherChannel.notify("new_message", conversation_id: conversation.id, client_name: sender.name, voice: message.voice?)
      else
        OrdersChannel.notify(conversation.client, "new_message", conversation_id: conversation.id)
      end
    rescue StandardError => e
      Rails.logger.warn("[Messages::Broadcast] #{e.class}: #{e.message}")
    end

    # A message changed (an order card was confirmed, declined or withdrawn).
    def updated(message)
      message.reload
      ConversationChannel.broadcast_to(message.conversation, { type: "message_updated", message: MessageSerializer.new(message).to_h })
    rescue StandardError => e
      Rails.logger.warn("[Messages::Broadcast] #{e.class}: #{e.message}")
    end
  end
end
