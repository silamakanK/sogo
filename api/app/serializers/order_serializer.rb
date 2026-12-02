class OrderSerializer
  include Alba::Resource

  attributes :id, :status, :sale_type, :fulfillment, :delivery_address, :requested_for,
             :total_cents, :paid_at, :note, :created_at, :invoice_number

  attribute :bags_count, &:bags_count

  many :order_items, key: :items do
    attributes :id, :product_id, :bag_format_id, :quantity, :unit_price_cents

    attribute :product_name do |item|
      item.product.name
    end

    attribute :weight_kg do |item|
      item.bag_format&.weight_kg
    end

    attribute :subtotal_cents, &:subtotal_cents
  end
end
