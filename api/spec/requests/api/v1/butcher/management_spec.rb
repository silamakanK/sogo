require "rails_helper"

RSpec.describe "Butcher management API" do
  let(:butcher) { create(:user, :butcher, address: "12 rue des Halles") }
  let(:headers) { auth_headers(butcher) }

  describe "settlements" do
    it "lists what restaurants owe and cashes a balance" do
      zinc = create(:user, :restaurant, name: "Le Petit Zinc")
      settlement = create(:settlement, user: zinc, amount_cents: 30_000)
      create(:settlement, amount_cents: 0)

      get "/api/v1/butcher/settlements", headers: headers
      expect(json).to include("total_cents" => 30_000, "restaurants_count" => 1)
      expect(json["open"].sole["customer"]["name"]).to eq("Le Petit Zinc")

      patch "/api/v1/butcher/settlements/#{settlement.id}/pay", headers: headers
      expect(json.dig("settlement", "status")).to eq("paid")
      patch "/api/v1/butcher/settlements/#{settlement.id}/pay", headers: headers
      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe "delivery route" do
    it "returns the numbered deliveries and the maps link" do
      order = stock_order(status: "ready", fulfillment: :delivery)
      get "/api/v1/butcher/delivery_route", headers: headers
      expect(json["orders"].sole["id"]).to eq(order.id)
      expect(json["maps_url"]).to start_with("https://www.google.com/maps/dir/?")
    end
  end

  describe "products" do
    it "creates and updates a product" do
      post "/api/v1/butcher/products", params: { product: { name: "Merguez", alert_threshold: 2,
                                                            formats: [ { weight_kg: 5, price_cents: 4_000 } ] } },
                                       headers: headers, as: :json
      expect(response).to have_http_status(:created)
      id = json.dig("product", "id")

      patch "/api/v1/butcher/products/#{id}", params: { product: { formats: [ { weight_kg: 5, price_cents: 4_200 } ] } },
                                              headers: headers, as: :json
      expect(json.dig("product", "bag_formats", 0, "price_cents")).to eq(4_200)
    end

    it "explains a refused change" do
      post "/api/v1/butcher/products", params: { product: { name: "" } }, headers: headers, as: :json
      expect(response).to have_http_status(:unprocessable_content)
    end
  end

  describe "customers" do
    it "searches, creates and deactivates clients" do
      create(:user, :restaurant, name: "Chez Fatou")
      create(:user, name: "Awa Traoré")

      get "/api/v1/butcher/customers", params: { q: "fatou" }, headers: headers
      expect(json["customers"].pluck("name")).to eq([ "Chez Fatou" ])

      post "/api/v1/butcher/customers", params: { customer: { name: "Le Bistrot", phone: "0677777777", password: "motdepasse",
                                                              client_type: "restaurant", address: "1 rue X" } },
                                        headers: headers, as: :json
      expect(response).to have_http_status(:created)
      id = json.dig("customer", "id")

      patch "/api/v1/butcher/customers/#{id}", params: { customer: { active: false } }, headers: headers, as: :json
      expect(json.dig("customer", "active")).to be(false)
    end

    it "never turns a client into a butcher" do
      client = create(:user)
      patch "/api/v1/butcher/customers/#{client.id}", params: { customer: { role: "butcher" } }, headers: headers, as: :json
      expect(client.reload).to be_client
    end
  end

  it "counts unread client messages on the Today screen" do
    conversation = create(:conversation, butcher: butcher)
    create(:message, conversation: conversation)
    get "/api/v1/butcher/today", headers: headers
    expect(json["unread_messages"]).to eq(1)
  end
end
