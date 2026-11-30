require "rails_helper"

RSpec.describe Products::Save do
  it "creates a bag product with its formats and one alert threshold" do
    result = described_class.call(params: {
      name: "Merguez", category: "Agneau", sale_type: "stock", alert_threshold: 3,
      formats: [ { weight_kg: 5, price_cents: 4_000 }, { weight_kg: 10, price_cents: 7_500 }, { weight_kg: 20, price_cents: "" } ]
    })

    expect(result).to be_success
    formats = result.product.bag_formats
    expect(formats.map { |f| [ f.weight_kg, f.price_cents, f.alert_threshold ] }).to eq([ [ 5, 4_000, 3 ], [ 10, 7_500, 3 ] ])
  end

  it "creates a whole animal sold on order" do
    result = described_class.call(params: { name: "Chevreau entier", sale_type: "on_order", unit_price_cents: 18_000 })
    expect(result.product).to have_attributes(sale_type: "on_order", unit_price_cents: 18_000)
    expect(result.product.bag_formats).to be_empty
  end

  it "requires at least one priced format" do
    expect(described_class.call(params: { name: "Vide", formats: [ { weight_kg: 5, price_cents: "" } ] }).error)
      .to eq("Indiquez le prix d'au moins un format de sac")
  end

  describe "updating" do
    let(:product) { create(:product) }
    let!(:ten) { create(:bag_format, product: product, weight_kg: 10, price_cents: 11_000, stock_quantity: 4) }

    before { create(:bag_format, product: product, weight_kg: 5, price_cents: 6_000, stock_quantity: 0) }

    it "changes prices, adds a format and applies the threshold to all formats" do
      described_class.call(product: product, params: {
        alert_threshold: 1,
        formats: [ { weight_kg: 5, price_cents: 6_500 }, { weight_kg: 10, price_cents: 11_000 }, { weight_kg: 20, price_cents: 20_000 } ]
      })
      expect(product.bag_formats.reload.map { |f| [ f.weight_kg, f.price_cents, f.alert_threshold ] })
        .to eq([ [ 5, 6_500, 1 ], [ 10, 11_000, 1 ], [ 20, 20_000, 1 ] ])
    end

    it "keeps old orders at their price" do
      order = stock_order(format: ten, quantity: 1)
      described_class.call(product: product, params: { formats: [ { weight_kg: 10, price_cents: 99_000 } ] })
      expect(order.order_items.sole.unit_price_cents).to eq(11_000)
    end

    it "removes an unused empty format but protects formats with stock or orders" do
      expect(described_class.call(product: product, params: { formats: [ { weight_kg: 5, price_cents: "" } ] })).to be_success
      expect(product.bag_formats.reload.map(&:weight_kg)).to eq([ 10 ])
      expect(described_class.call(product: product, params: { formats: [ { weight_kg: 10, price_cents: "" } ] }).error)
        .to eq("Il reste 4 sac(s) de 10 kg en stock")
    end

    it "hides a product from the catalogue" do
      described_class.call(product: product, params: { active: false })
      expect(product.reload.active).to be(false)
    end

    it "refuses to turn a bag product into a whole animal" do
      expect(described_class.call(product: product, params: { sale_type: "on_order" }).error).to include("On ne peut pas changer")
    end
  end
end
