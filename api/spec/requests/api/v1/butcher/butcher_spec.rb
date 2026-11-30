require "rails_helper"

RSpec.describe "Butcher API" do
  let(:butcher) { create(:user, :butcher) }
  let(:headers) { auth_headers(butcher) }
  let(:format) { create(:bag_format, stock_quantity: 5, alert_threshold: 2) }

  describe "access" do
    it "is forbidden to clients on every butcher route" do
      client_headers = auth_headers(create(:user))
      get "/api/v1/butcher/today", headers: client_headers
      expect(response).to have_http_status(:forbidden)
      patch "/api/v1/butcher/orders/#{stock_order.id}/transition", params: { event: "validate" }, headers: client_headers
      expect(response).to have_http_status(:forbidden)
      post "/api/v1/butcher/stock_movements", params: { kind: "arrival" }, headers: client_headers
      expect(response).to have_http_status(:forbidden)
    end
  end

  describe "GET /api/v1/butcher/today" do
    it "counts what to prepare, deliver and collect, and lists stock alerts" do
      stock_order(format: format)
      animal_order
      stock_order(format: format, status: "validated")
      stock_order(format: format, status: "ready", fulfillment: :delivery)
      stock_order(format: format, status: "ready")
      create(:settlement, amount_cents: 30_000)
      create(:bag_format, stock_quantity: 1, alert_threshold: 3, product: create(:product, name: "Viande hachée"))

      get "/api/v1/butcher/today", headers: headers

      expect(json["to_prepare"]).to eq("count" => 3, "new_count" => 2)
      expect(json["to_deliver"]).to eq("count" => 1, "pickup_count" => 1)
      expect(json["to_collect"]).to eq("count" => 1, "amount_cents" => 30_000)
      expect(json["alerts"].sole["message"]).to eq("Viande hachée 10 kg : plus que 1 sac")
    end
  end

  describe "GET /api/v1/butcher/orders" do
    it "lists orders to prepare with the customer and the possible actions" do
      customer = create(:user, :restaurant, name: "Chez Fatou", phone: "0622222222")
      order = stock_order(user: customer, format: format)
      stock_order(format: format, status: "delivered", fulfillment: :delivery)

      get "/api/v1/butcher/orders", headers: headers

      expect(json["orders"].pluck("id")).to eq([ order.id ])
      entry = json["orders"].sole
      expect(entry["customer"]).to include("name" => "Chez Fatou", "phone" => "0622222222")
      expect(entry["available_events"].pluck("name")).to eq(%w[validate refuse cancel])
      expect(entry["available_events"].first["label"]).to eq("Valider")
    end
  end

  describe "PATCH /api/v1/butcher/orders/:id/transition" do
    it "validates an order and takes the bags out of stock" do
      order = stock_order(format: format, quantity: 2)
      patch "/api/v1/butcher/orders/#{order.id}/transition", params: { event: "validate" }, headers: headers, as: :json

      expect(response).to have_http_status(:ok)
      expect(json.dig("order", "status")).to eq("validated")
      expect(json.dig("order", "available_events").pluck("name")).to eq(%w[mark_ready cancel])
      expect(format.reload.stock_quantity).to eq(3)
    end

    it "explains a refused transition" do
      order = stock_order(format: format, quantity: 9)
      patch "/api/v1/butcher/orders/#{order.id}/transition", params: { event: "validate" }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(json["error"]).to include("Stock insuffisant")
    end

    it "notifies the butcher screens" do
      order = stock_order(format: format)
      expect { patch "/api/v1/butcher/orders/#{order.id}/transition", params: { event: "refuse" }, headers: headers, as: :json }
        .to have_broadcasted_to("butcher").with(type: "order_updated", order_id: order.id, status: "refused")
    end
  end

  describe "POST /api/v1/butcher/stock_movements" do
    it "records an arrival" do
      post "/api/v1/butcher/stock_movements", params: { kind: "arrival", items: [ { bag_format_id: format.id, quantity: 4 } ] },
                                               headers: headers, as: :json
      expect(response).to have_http_status(:created)
      expect(json).to eq("bags" => 4, "movements" => 1)
      expect(format.reload.stock_quantity).to eq(9)
    end

    it "records a correction" do
      post "/api/v1/butcher/stock_movements", params: { kind: "adjustment", bag_format_id: format.id, counted: 3 },
                                               headers: headers, as: :json
      expect(json).to include("stock_quantity" => 3, "delta" => -2)
    end
  end

  describe "GET /api/v1/butcher/products" do
    it "shows exact stock and low-stock flags" do
      format.update!(stock_quantity: 1)
      get "/api/v1/butcher/products", headers: headers
      expect(json["products"].sole["bag_formats"].sole).to include("stock_quantity" => 1, "below_threshold" => true)
    end
  end
end
