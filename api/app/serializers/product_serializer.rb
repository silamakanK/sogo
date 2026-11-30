# Catalogue as seen by clients: availability, never the exact stock unless it is low.
class ProductSerializer
  include Alba::Resource

  attributes :id, :name, :description, :category, :sale_type, :unit_price_cents

  many :bag_formats do
    attributes :id, :weight_kg, :price_cents

    attribute :available, &:available?

    # Shown as "Plus que N sacs" when the format runs low.
    attribute :remaining do |format|
      format.stock_quantity if format.available? && format.stock_quantity <= format.alert_threshold
    end
  end
end
