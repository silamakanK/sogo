class SettlementSerializer
  include Alba::Resource

  attributes :id, :week_start, :amount_cents, :status, :paid_at

  attribute :orders_count do |settlement|
    settlement.orders.size
  end

  one :user, key: :customer do
    attributes :id, :name, :phone
  end
end
