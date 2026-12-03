require "rails_helper"

RSpec.describe "Shop details" do
  let(:butcher) { create(:user, :butcher) }

  it "lets the butcher fill the shop details printed on invoices" do # rubocop:disable RSpec/MultipleExpectations
    patch "/api/v1/butcher/shop", params: { shop: { name: "Boucherie Diallo", address: "12 rue de Belleville", siret: "123 456 789 00012", vat_rate: "0" } },
                                  headers: auth_headers(butcher), as: :json
    expect(response).to have_http_status(:ok)
    expect(json["shop"]).to include("name" => "Boucherie Diallo", "vat_rate" => "0.0", "effective_vat_rate" => "0.0")

    expect(Invoices::Document.shop).to include(name: "Boucherie Diallo", siret: "123 456 789 00012")
    expect(Invoices::Document.vat_rate).to eq(0)
  end

  it "falls back on the environment when a field is blank" do
    with_env("SHOP_NAME" => "Sogo env", "VAT_RATE" => nil) do
      expect(Invoices::Document.shop[:name]).to eq("Sogo env")
      expect(Invoices::Document.vat_rate).to eq(BigDecimal("5.5"))
    end
  end

  it "refuses a wrong SIRET or VAT rate" do
    patch "/api/v1/butcher/shop", params: { shop: { siret: "12" } }, headers: auth_headers(butcher), as: :json
    expect(response).to have_http_status(:unprocessable_content)
    patch "/api/v1/butcher/shop", params: { shop: { vat_rate: "20" } }, headers: auth_headers(butcher), as: :json
    expect(json["error"]).to include("5,5 % ou 0 %")
  end

  it "is for the butcher only" do
    get "/api/v1/butcher/shop", headers: auth_headers(create(:user))
    expect(response).to have_http_status(:forbidden)
  end
end

RSpec.describe "GET /api/v1/features" do
  it "says which features are switched on" do
    with_env("WHATSAPP_TOKEN" => nil, "GEMINI_API_KEY" => "k", "GOOGLE_CLIENT_ID" => nil) do
      get "/api/v1/features", headers: auth_headers(create(:user))
    end
    expect(json).to eq("whatsapp" => false, "voice" => true, "google" => false)
  end
end
