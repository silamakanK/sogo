module OrderProposals
  # The butcher prepares an order in the chat. It is checked exactly like a client's
  # order (formats, stock, slot, address), then posted as a card the client confirms.
  class Create
    Result = Struct.new(:proposal, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(conversation:, butcher:, items:, fulfillment:, delivery_address: nil, requested_for: nil)
      client = conversation.client
      items = Array(items).map { |item| item.to_h.symbolize_keys.slice(:bag_format_id, :product_id, :quantity) }
      address = delivery_address.presence || client.address
      error = Orders::Create.check(user: client, items: items, fulfillment: fulfillment, delivery_address: address, requested_for: requested_for)
      return Result.new(error: error.sub("Votre panier est vide", "Ajoutez au moins un produit")) if error

      message = conversation.messages.new(sender: butcher)
      proposal = message.build_order_proposal(
        items: items.map { |item| item.transform_values { |v| v.is_a?(String) ? v.to_i : v }.compact.stringify_keys },
        fulfillment: fulfillment, delivery_address: (address if fulfillment.to_s == "delivery"),
        requested_for: requested_for.presence && Time.zone.parse(requested_for.to_s)
      )
      message.save!
      Messages::Broadcast.call(proposal.message, sender: butcher)
      Result.new(proposal: proposal)
    end
  end
end
