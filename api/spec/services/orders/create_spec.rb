require "rails_helper"

RSpec.describe Orders::Create do
  let(:user) { create(:user, :restaurant, address: "8 rue Oberkampf") }
  let(:format) { create(:bag_format, price_cents: 12_500, stock_quantity: 5) }
  let(:lamb) { create(:product, :on_order, unit_price_cents: 22_000) }

  def call(**overrides)
    described_class.call(user: user, items: [ { bag_format_id: format.id, quantity: 2 } ],
                         fulfillment: "pickup", **overrides)
  end

  it "creates a pending stock order with copied prices" do
    result = call
    order = result.orders.sole
    expect(order).to have_attributes(status: "pending", sale_type: "stock", total_cents: 25_000)
    expect(order.order_items.sole).to have_attributes(quantity: 2, unit_price_cents: 12_500)
  end

  it "does not touch the stock before validation" do
    expect { call }.not_to(change { format.reload.stock_quantity })
  end

  it "keeps the historical price when the catalogue changes" do
    order = call.orders.sole
    format.update!(price_cents: 20_000)
    expect(order.reload.total_cents).to eq(25_000)
  end

  it "splits a cart with bags and a whole animal into two workflows" do
    result = call(items: [ { bag_format_id: format.id, quantity: 1 }, { product_id: lamb.id, quantity: 1 } ])
    expect(result.orders.map { |o| [ o.sale_type, o.status ] })
      .to contain_exactly(%w[stock pending], %w[on_order requested])
  end

  it "merges duplicate lines" do
    order = call(items: [ { bag_format_id: format.id, quantity: 1 }, { bag_format_id: format.id, quantity: 2 } ]).orders.sole
    expect(order.order_items.sole.quantity).to eq(3)
  end

  it "uses the client's address for a delivery by default" do
    expect(call(fulfillment: "delivery").orders.sole.delivery_address).to eq("8 rue Oberkampf")
  end

  it "requires an address for a delivery" do
    user.update!(address: nil)
    expect(call(fulfillment: "delivery").error).to eq("Adresse de livraison obligatoire")
  end

  it "rejects more bags than in stock" do
    result = call(items: [ { bag_format_id: format.id, quantity: 6 } ])
    expect(result).not_to be_success
    expect(result.error).to include("Plus que 5 sac(s)")
    expect(Order.count).to eq(0)
  end

  it "rejects an out-of-stock format" do
    format.update!(stock_quantity: 0)
    expect(call.error).to include("indisponible")
  end

  it "rejects inactive products" do
    format.product.update!(active: false)
    expect(call.error).to eq("Ce format n'existe plus")
  end

  it "rejects an empty cart, bad quantities and past dates" do
    expect(call(items: []).error).to eq("Votre panier est vide")
    expect(call(items: [ { bag_format_id: format.id, quantity: 0 } ]).error).to eq("Quantité invalide")
    expect(call(requested_for: 1.hour.ago.iso8601).error).to eq("La date souhaitée est déjà passée")
  end

  it "refuses orders from the butcher" do
    expect(described_class.call(user: create(:user, :butcher), items: [], fulfillment: "pickup").error)
      .to eq("Seuls les clients peuvent commander")
  end

  it "creates nothing when one of the lines is invalid" do
    result = call(items: [ { product_id: lamb.id, quantity: 1 }, { bag_format_id: format.id, quantity: 99 } ])
    expect(result).not_to be_success
    expect(Order.count).to eq(0)
  end
end
