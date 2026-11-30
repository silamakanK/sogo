require "rails_helper"

RSpec.describe "Orders API" do
  let(:client) { create(:user, :restaurant) }
  let(:format) { create(:bag_format, price_cents: 12_500, stock_quantity: 5) }

  describe "POST /api/v1/orders" do
    let(:params) do
      { order: { fulfillment: "delivery", delivery_address: "8 rue Oberkampf",
                 requested_for: 1.day.from_now.iso8601, items: [ { bag_format_id: format.id, quantity: 2 } ] } }
    end

    it "creates the order" do
      post "/api/v1/orders", params: params, headers: auth_headers(client), as: :json

      expect(response).to have_http_status(:created)
      order = json["orders"].sole
      expect(order).to include("status" => "pending", "total_cents" => 25_000, "bags_count" => 2,
                               "delivery_address" => "8 rue Oberkampf")
      expect(order["items"].sole).to include("product_name" => format.product.name, "weight_kg" => 10)
    end

    it "explains why an order is rejected" do
      params[:order][:items].first[:quantity] = 9
      post "/api/v1/orders", params: params, headers: auth_headers(client), as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(json["error"]).to include("Plus que 5 sac(s)")
    end

    it "is forbidden to the butcher" do
      post "/api/v1/orders", params: params, headers: auth_headers(create(:user, :butcher)), as: :json
      expect(response).to have_http_status(:forbidden)
    end

    it "ignores a price sent by the client" do
      params[:order][:items].first[:unit_price_cents] = 1
      post "/api/v1/orders", params: params, headers: auth_headers(client), as: :json
      expect(json["orders"].sole["total_cents"]).to eq(25_000)
    end
  end

  describe "GET /api/v1/orders" do
    it "only returns the client's own orders, newest first" do
      older = stock_order(user: client)
      newer = stock_order(user: client)
      stock_order(user: create(:user))

      get "/api/v1/orders", headers: auth_headers(client)

      expect(json["orders"].pluck("id")).to eq([ newer.id, older.id ])
    end
  end

  describe "GET /api/v1/orders/:id" do
    it "returns 404 for another client's order" do
      get "/api/v1/orders/#{stock_order(user: create(:user)).id}", headers: auth_headers(client)
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "POST /api/v1/orders/:id/reorder" do
    it "creates a new order from a previous one" do
      previous = stock_order(user: client, format: format, status: "delivered", fulfillment: :delivery)

      expect { post "/api/v1/orders/#{previous.id}/reorder", headers: auth_headers(client) }
        .to change(Order, :count).by(1)
      expect(response).to have_http_status(:created)
    end

    it "cannot reorder someone else's order" do
      previous = stock_order(user: create(:user), format: format)
      post "/api/v1/orders/#{previous.id}/reorder", headers: auth_headers(client)
      expect(response).to have_http_status(:not_found)
    end
  end
end

RSpec.describe "Orders API notifications" do
  it "tells the butcher about a new order" do
    format = create(:bag_format, stock_quantity: 5)
    params = { order: { fulfillment: "pickup", items: [ { bag_format_id: format.id, quantity: 1 } ] } }
    expect { post "/api/v1/orders", params: params, headers: auth_headers(create(:user)), as: :json }
      .to have_broadcasted_to("butcher").with(hash_including(type: "new_order"))
  end
end
