require "rails_helper"

RSpec.describe Order do
  it { is_expected.to belong_to(:user) }
  it { is_expected.to belong_to(:settlement).optional }
  it { is_expected.to have_many(:order_items).dependent(:destroy) }

  it "requires an address for a delivery" do
    order = build(:order, fulfillment: :delivery, delivery_address: nil)
    expect(order).not_to be_valid
    expect(order.errors[:delivery_address]).to be_present
  end

  it "accepts a pickup without address" do
    expect(build(:order, fulfillment: :pickup)).to be_valid
  end

  it "only accepts statuses matching its sale type" do
    expect(build(:order, sale_type: :stock, status: "requested")).not_to be_valid
    expect(build(:order, sale_type: :on_order, status: "requested")).to be_valid
    expect(build(:order, sale_type: :on_order, status: "pending")).not_to be_valid
  end

  it "computes its total from the copied unit prices" do
    order = create(:order)
    format = create(:bag_format, price_cents: 10_000)
    create(:order_item, order: order, bag_format: format, quantity: 3)
    format.update!(price_cents: 99_999)
    expect(order.reload.compute_total).to eq(30_000)
  end
end

RSpec.describe OrderItem do
  it "requires a bag format for stock products" do
    item = build(:order_item, bag_format: nil, product: create(:product))
    expect(item).not_to be_valid
  end

  it "rejects a bag format from another product" do
    item = build(:order_item, product: create(:product))
    expect(item).not_to be_valid
  end
end

RSpec.describe Settlement do
  it "is restricted to restaurants" do
    expect(build(:settlement, user: build(:user, client_type: :individual))).not_to be_valid
    expect(build(:settlement)).to be_valid
  end

  it "computes the monday of the week" do
    expect(described_class.week_start_for(Date.new(2026, 12, 3))).to eq(Date.new(2026, 11, 30))
  end
end

RSpec.describe Message do
  it "updates the conversation timestamp" do
    message = create(:message)
    expect(message.conversation.reload.last_message_at).to be_within(1.second).of(message.created_at)
  end

  it "rejects a sender outside the conversation" do
    expect(build(:message, sender: create(:user))).not_to be_valid
  end
end
