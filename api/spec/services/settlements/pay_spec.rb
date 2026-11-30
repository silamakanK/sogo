require "rails_helper"

RSpec.describe Settlements::Pay do
  let(:restaurant) { create(:user, :restaurant) }
  let(:settlement) { create(:settlement, user: restaurant, amount_cents: 30_000) }

  it "marks the settlement and its orders as paid" do
    order = stock_order(user: restaurant, status: "delivered", fulfillment: :delivery)
    order.update!(settlement: settlement)

    result = described_class.call(settlement)

    expect(result).to be_success
    expect(settlement.reload).to have_attributes(status: "paid", paid_at: be_present)
    expect(order.reload.paid_at).to be_present
  end

  it "refuses to cash twice" do
    described_class.call(settlement)
    expect(described_class.call(settlement).error).to eq("Ce solde est déjà encaissé")
  end

  it "sends later deliveries of the same week to next week's settlement" do
    described_class.call(settlement)
    order = stock_order(user: restaurant, status: "ready", fulfillment: :delivery)
    Orders::Transition.call(order: order, event: "deliver")
    expect(order.reload.settlement.week_start).to eq(settlement.week_start + 1.week)
  end
end
