FactoryBot.define do
  factory :order do
    user
    sale_type { :stock }
    status { "pending" }
    fulfillment { :pickup }

    trait :delivery do
      fulfillment { :delivery }
      delivery_address { "10 rue Oberkampf, 75011 Paris" }
    end
  end

  factory :order_item do
    order
    bag_format
    product { bag_format&.product }
    quantity { 1 }
    unit_price_cents { bag_format&.price_cents || 1_000 }
  end

  factory :settlement do
    user factory: %i[user restaurant]
    week_start { Date.current.beginning_of_week }
  end

  factory :conversation do
    client factory: :user
    butcher factory: %i[user butcher]
  end

  factory :message do
    conversation
    sender { conversation.client }
    body { "Bonjour" }
  end
end
