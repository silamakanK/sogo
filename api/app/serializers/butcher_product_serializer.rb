class ButcherProductSerializer
  include Alba::Resource

  attributes :id, :name, :description, :category, :sale_type, :unit_price_cents, :active

  many :bag_formats do
    attributes :id, :weight_kg, :price_cents, :stock_quantity, :alert_threshold
    attribute :below_threshold, &:below_threshold?
  end
end
