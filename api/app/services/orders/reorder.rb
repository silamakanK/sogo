module Orders
  # Places the same lines again, at today's prices.
  class Reorder
    def self.call(order:, requested_for: nil)
      items = order.order_items.map do |item|
        item.bag_format_id ? { bag_format_id: item.bag_format_id, quantity: item.quantity } : { product_id: item.product_id, quantity: item.quantity }
      end

      Orders::Create.call(
        user: order.user,
        items: items,
        fulfillment: order.fulfillment,
        delivery_address: order.delivery_address,
        requested_for: requested_for
      )
    end
  end
end
