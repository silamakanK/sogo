module Whatsapp
  # Text messages sent by clients to the shop's WhatsApp number are copied into
  # their Sogo chat, so the butcher reads everything in one place.
  module Inbound
    module_function

    def call(payload)
      messages(payload).each do |message|
        next unless message["type"] == "text"

        client = User.client.active.find_by(phone: Phone.local_variants(message["from"]))
        butcher = User.butcher.active.first
        next Rails.logger.info("[Whatsapp::Inbound] unknown number #{message['from'].to_s.last(4)}") unless client && butcher

        conversation = Conversation.find_or_create_by!(client: client, butcher: butcher)
        Messages::Create.call(conversation: conversation, sender: client, body: message.dig("text", "body"))
      end
    end

    def messages(payload)
      Array(payload["entry"]).flat_map { |entry| Array(entry["changes"]) }
                             .flat_map { |change| Array(change.dig("value", "messages")) }
    end
  end
end
