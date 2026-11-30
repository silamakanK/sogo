class StockAlertSerializer
  include Alba::Resource

  attributes :stock_quantity, :alert_threshold, :weight_kg

  attribute :bag_format_id, &:id

  attribute :product_name do |format|
    format.product.name
  end

  attribute :message do |format|
    count = format.stock_quantity
    detail = count.zero? ? "rupture" : "plus que #{count} sac#{'s' if count > 1}"
    "#{format.product.name} #{format.weight_kg} kg : #{detail}"
  end
end
