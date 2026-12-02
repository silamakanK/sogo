# An order the butcher prepares in the chat ("Commande créée par le boucher").
# Nothing is ordered until the client taps "Confirmer"; the order then goes through
# Orders::Create like any other, at that day's prices.
class OrderProposal < ApplicationRecord
  enum :status, { pending: "pending", confirmed: "confirmed", declined: "declined", withdrawn: "withdrawn" }, validate: true
  enum :fulfillment, { delivery: "delivery", pickup: "pickup" }, validate: true

  belongs_to :message

  delegate :conversation, to: :message

  # The proposal as the chat card shows it, priced with the current catalogue.
  def lines
    formats = BagFormat.includes(:product).where(id: items.filter_map { |i| i["bag_format_id"] }).index_by(&:id)
    products = Product.where(id: items.filter_map { |i| i["product_id"] }).index_by(&:id)
    items.filter_map do |item|
      if (format = formats[item["bag_format_id"]])
        { label: "#{format.product.name} #{format.weight_kg} kg", quantity: item["quantity"], unit_price_cents: format.price_cents }
      elsif (product = products[item["product_id"]])
        { label: product.name, quantity: item["quantity"], unit_price_cents: product.unit_price_cents.to_i }
      end
    end
  end

  def total_cents = lines.sum { |line| line[:quantity].to_i * line[:unit_price_cents] }
end
