require "rails_helper"

RSpec.describe "Products API" do
  let(:client) { create(:user) }

  it "lists active products with availability, hiding the exact stock" do # rubocop:disable RSpec/ExampleLength
    product = create(:product, name: "Côtes d'agneau")
    create(:bag_format, product: product, weight_kg: 5, stock_quantity: 8, alert_threshold: 3)
    create(:bag_format, product: product, weight_kg: 10, stock_quantity: 2, alert_threshold: 3)
    create(:bag_format, product: product, weight_kg: 20, stock_quantity: 0)
    create(:product, :on_order, name: "Agneau entier")
    create(:product, name: "Ancien produit", active: false)

    get "/api/v1/products", headers: auth_headers(client)

    expect(response).to have_http_status(:ok)
    expect(json["products"].pluck("name")).to contain_exactly("Côtes d'agneau", "Agneau entier")
    formats = json["products"].find { |p| p["name"] == "Côtes d'agneau" }["bag_formats"]
    expect(formats.map { |f| f.values_at("weight_kg", "available", "remaining") })
      .to eq([ [ 5, true, nil ], [ 10, true, 2 ], [ 20, false, nil ] ])
    expect(formats.first).not_to have_key("stock_quantity")
  end

  it "requires authentication" do
    get "/api/v1/products"
    expect(response).to have_http_status(:unauthorized)
  end
end
