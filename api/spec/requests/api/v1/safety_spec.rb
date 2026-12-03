require "rails_helper"

RSpec.describe "Forgotten password" do
  let(:butcher) { create(:user, :butcher) }
  let(:client) { create(:user, phone: "0611223344") }

  it "lets the butcher give a client a new password and signs out his other devices" do # rubocop:disable RSpec/MultipleExpectations
    old_token = Auth::Token.for(client)
    travel 1.second

    post "/api/v1/butcher/customers/#{client.id}/reset_password", headers: auth_headers(butcher)
    expect(response).to have_http_status(:ok)
    password = json["password"]
    expect(password).to match(/\A[a-z2-9]{8}\z/)

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{old_token}" }
    expect(response).to have_http_status(:unauthorized)

    post "/api/v1/auth/login", params: { login: "0611223344", password: password }, as: :json
    expect(response).to have_http_status(:ok)
  end

  it "is for the butcher only, and only for clients" do
    post "/api/v1/butcher/customers/#{client.id}/reset_password", headers: auth_headers(create(:user))
    expect(response).to have_http_status(:forbidden)
    post "/api/v1/butcher/customers/#{butcher.id}/reset_password", headers: auth_headers(butcher)
    expect(response).to have_http_status(:not_found)
  end
end

RSpec.describe "GET /api/v1/shop" do
  it "gives the shop's public details without signing in" do
    ShopSetting.create!(name: "Boucherie Diallo", phone: "0145000000", siret: "12345678900012")
    get "/api/v1/shop"
    expect(json["shop"]).to include("name" => "Boucherie Diallo", "phone" => "0145000000", "siret" => "12345678900012")
  end
end

RSpec.describe "Rate limits" do
  let!(:butcher) { create(:user, :butcher) }

  it "slows down password guessing on the login" do
    20.times { post "/api/v1/auth/login", params: { login: "0600000000", password: "nope" }, as: :json }
    expect(response).to have_http_status(:unauthorized)
    post "/api/v1/auth/login", params: { login: "0600000000", password: "nope" }, as: :json
    expect(response).to have_http_status(:too_many_requests)
    expect(json["error"]).to include("Trop d'essais")
  end

  it "limits accounts created from one device" do
    6.times do |n|
      post "/api/v1/auth/signup", params: { user: { name: "Client #{n}", phone: format("07%08d", n), password: "password123",
                                                    client_type: "individual" } }, as: :json
    end
    expect(response).to have_http_status(:too_many_requests)
    expect(User.client.count).to eq(5)
  end

  it "limits messages per person, not per network" do # rubocop:disable RSpec/MultipleExpectations
    client = create(:user)
    conversation = create(:conversation, client: client, butcher: butcher)
    send_message = ->(user) { post "/api/v1/conversations/#{conversation.id}/messages", params: { body: "Bonjour" }, headers: auth_headers(user), as: :json }

    30.times { send_message.call(client) }
    expect(response).to have_http_status(:created)
    send_message.call(client)
    expect(response).to have_http_status(:too_many_requests)

    send_message.call(butcher)
    expect(response).to have_http_status(:created)
  end

  it "keeps the voice assistant inside the free Gemini quota" do
    with_env("GEMINI_API_KEY" => nil) do
      10.times { post "/api/v1/butcher/voice_commands", params: { text: "ajoute un sac" }, headers: auth_headers(butcher), as: :json }
      expect(response).to have_http_status(:service_unavailable)
      post "/api/v1/butcher/voice_commands", params: { text: "ajoute un sac" }, headers: auth_headers(butcher), as: :json
    end
    expect(json["error"]).to include("attendez une minute")
  end
end
