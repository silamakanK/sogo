class UserSerializer
  include Alba::Resource

  attributes :id, :name, :email, :phone, :role, :client_type, :address, :active
end
