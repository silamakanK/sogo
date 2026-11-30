module Messages
  # Posts a chat message and pushes it live to both sides.
  class Create
    Result = Struct.new(:message, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(conversation:, sender:, body:)
      message = conversation.messages.create(sender: sender, body: body.to_s.strip)
      return Result.new(message: message, error: message.errors.full_messages.to_sentence) unless message.persisted?

      broadcast(conversation, message, sender)
      Result.new(message: message)
    end

    def self.broadcast(conversation, message, sender)
      ConversationChannel.broadcast_to(conversation, { type: "message", message: MessageSerializer.new(message).to_h })
      if sender.client?
        ButcherChannel.notify("new_message", conversation_id: conversation.id, client_name: sender.name)
      else
        OrdersChannel.notify(conversation.client, "new_message", conversation_id: conversation.id)
      end
    rescue StandardError => e
      Rails.logger.warn("[Messages::Create] broadcast failed: #{e.class}: #{e.message}")
    end
    private_class_method :broadcast
  end
end
