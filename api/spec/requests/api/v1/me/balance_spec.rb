require "rails_helper"

RSpec.describe "Balance API" do
  let(:restaurant) { create(:user, :restaurant) }

  it "shows the restaurant's unpaid deliveries" do
    settlement = create(:settlement, user: restaurant, amount_cents: 25_000)
    stock_order(user: restaurant, status: "delivered", fulfillment: :delivery).update!(settlement: settlement)
    create(:settlement, user: restaurant, week_start: 2.weeks.ago.to_date.beginning_of_week, status: :paid, amount_cents: 9_000)

    get "/api/v1/me/balance", headers: auth_headers(restaurant)

    expect(json["amount_cents"]).to eq(25_000)
    expect(json["settlements"].sole["orders"].size).to eq(1)
  end

  it "is only for restaurants" do
    get "/api/v1/me/balance", headers: auth_headers(create(:user, client_type: :individual))
    expect(response).to have_http_status(:forbidden)
  end
end
