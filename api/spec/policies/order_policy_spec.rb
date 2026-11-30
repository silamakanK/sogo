require "rails_helper"

RSpec.describe OrderPolicy do
  let(:client) { create(:user) }
  let(:other_client) { create(:user) }
  let(:butcher) { create(:user, :butcher) }
  let(:order) { stock_order(user: client) }

  it "lets clients see and reorder only their own orders" do
    expect(described_class.new(client, order)).to be_show
    expect(described_class.new(client, order)).to be_reorder
    expect(described_class.new(other_client, order)).not_to be_show
    expect(described_class.new(other_client, order)).not_to be_reorder
  end

  it "lets the butcher see every order and move it, but not order" do
    expect(described_class.new(butcher, order)).to be_show
    expect(described_class.new(butcher, order)).to be_transition
    expect(described_class.new(butcher, Order)).not_to be_create
  end

  it "forbids clients from moving orders" do
    expect(described_class.new(client, order)).not_to be_transition
  end

  it "scopes orders per user" do
    order
    stock_order(user: other_client)
    expect(described_class::Scope.new(client, Order).resolve).to contain_exactly(order)
    expect(described_class::Scope.new(butcher, Order).resolve.count).to eq(2)
  end
end
