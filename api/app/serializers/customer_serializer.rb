class CustomerSerializer
  include Alba::Resource

  attributes :id, :name, :email, :phone, :client_type, :address, :active, :created_at

  attribute :orders_count do |user|
    user.orders.size
  end
end
