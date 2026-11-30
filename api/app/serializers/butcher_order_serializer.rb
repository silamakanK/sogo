# An order as the butcher sees it: who ordered, how to reach them, what can be done next.
class ButcherOrderSerializer < OrderSerializer
  one :user, key: :customer do
    attributes :id, :name, :phone, :client_type, :address
  end

  attribute :available_events do |order|
    Orders::Transition.available_events(order).map { |name| { name: name, label: Orders::Transition::EVENT_LABELS[name] } }
  end
end
