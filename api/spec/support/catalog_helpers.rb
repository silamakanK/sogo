module CatalogHelpers
  # A stock order with one line, built without going through Orders::Create.
  def stock_order(user: create(:user), format: create(:bag_format, stock_quantity: 5), quantity: 2,
                  status: "pending", fulfillment: :pickup)
    order = build(:order, user: user, status: status, fulfillment: fulfillment,
                          delivery_address: (fulfillment == :delivery ? "1 rue X" : nil))
    order.order_items.build(product: format.product, bag_format: format, quantity: quantity,
                            unit_price_cents: format.price_cents)
    order.total_cents = order.compute_total
    order.save!
    order
  end

  def animal_order(user: create(:user), product: create(:product, :on_order), status: "requested")
    order = build(:order, user: user, sale_type: :on_order, status: status)
    order.order_items.build(product: product, quantity: 1, unit_price_cents: product.unit_price_cents)
    order.total_cents = order.compute_total
    order.save!
    order
  end
end

RSpec.configure do |config|
  config.include CatalogHelpers
end
