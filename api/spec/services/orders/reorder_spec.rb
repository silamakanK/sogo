require "rails_helper"

RSpec.describe Orders::Reorder do
  it "places the same lines again at today's prices" do
    format = create(:bag_format, price_cents: 10_000, stock_quantity: 10)
    previous = stock_order(format: format, quantity: 2, status: "delivered", fulfillment: :delivery)
    format.update!(price_cents: 11_000)

    order = described_class.call(order: previous).orders.sole

    expect(order).to have_attributes(status: "pending", fulfillment: "delivery", total_cents: 22_000,
                                     delivery_address: previous.delivery_address)
    expect(order.id).not_to eq(previous.id)
  end

  it "fails cleanly when a format is out of stock" do
    format = create(:bag_format, stock_quantity: 1)
    previous = stock_order(format: format, quantity: 2, status: "picked_up")
    expect(described_class.call(order: previous).error).to include("Plus que 1 sac(s)")
  end
end
