FactoryBot.define do
  factory :user do
    name { Faker::Name.name }
    sequence(:phone) { |n| format("06%08d", n) }
    sequence(:email) { |n| "user#{n}@sogo.test" }
    password { "password123" }
    role { :client }
    client_type { :individual }
    address { "1 rue de Paris, 75001 Paris" }

    trait :restaurant do
      client_type { :restaurant }
      name { Faker::Restaurant.name }
    end

    trait :butcher do
      role { :butcher }
      client_type { nil }
    end

    trait :inactive do
      active { false }
    end
  end
end
