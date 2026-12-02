require "rails_helper"

RSpec.describe "GET /api/v1/butcher/stats" do
  it "returns the figures to the butcher" do
    get "/api/v1/butcher/stats", params: { period: "week" }, headers: auth_headers(create(:user, :butcher))
    expect(response).to have_http_status(:ok)
    expect(json).to include("period" => "week", "revenue_cents" => 0)
    expect(json["series"].size).to eq(7)
  end

  it "is forbidden to clients" do
    get "/api/v1/butcher/stats", headers: auth_headers(create(:user))
    expect(response).to have_http_status(:forbidden)
  end
end
