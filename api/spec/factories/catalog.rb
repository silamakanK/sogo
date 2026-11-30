FactoryBot.define do
  factory :product do
    sequence(:name) { |n| "Produit #{n}" }
    category { "Agneau" }
    sale_type { :stock }

    trait :on_order do
      sale_type { :on_order }
      unit_price_cents { 22_000 }
    end
  end

  factory :bag_format do
    product
    weight_kg { 10 }
    price_cents { 12_500 }
    stock_quantity { 5 }
    alert_threshold { 2 }
  end

  factory :stock_movement do
    bag_format
    kind { :arrival }
    quantity { 3 }
  end
end
