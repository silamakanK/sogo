require "rails_helper"

RSpec.describe "Sign in with Google" do
  let(:key) { OpenSSL::PKey::RSA.generate(2048) }
  let(:jwk) { JWT::JWK.new(key, kid: "test-key") }

  def credential(**claims)
    payload = { iss: "https://accounts.google.com", aud: "google-client-id", sub: "google-123", email: "awa@gmail.com",
                email_verified: true, name: "Awa Traoré", exp: 1.hour.from_now.to_i, iat: Time.current.to_i }.merge(claims)
    JWT.encode(payload, key, "RS256", kid: jwk[:kid])
  end

  around { |example| with_env("GOOGLE_CLIENT_ID" => "google-client-id") { example.run } }

  before do
    Rails.cache.delete("auth/google_certs")
    stub_request(:get, Auth::GoogleToken::CERTS_URL.to_s).to_return(status: 200, body: { keys: [ jwk.export ] }.to_json)
  end

  it "signs up a new person in two steps: Google, then phone and account type" do # rubocop:disable RSpec/MultipleExpectations
    post "/api/v1/auth/google", params: { credential: credential }, as: :json
    expect(json).to include("needs_signup" => true, "profile" => { "name" => "Awa Traoré", "email" => "awa@gmail.com" })

    post "/api/v1/auth/google/signup", params: { signup_token: json["signup_token"], user: { phone: "0612345678", client_type: "individual", address: "Paris" } }, as: :json

    expect(response).to have_http_status(:created)
    expect(json["token"]).to be_present
    expect(User.find_by!(phone: "0612345678")).to have_attributes(name: "Awa Traoré", email: "awa@gmail.com", google_uid: "google-123", role: "client")
  end

  it "signs in an existing account with the same email and links it" do
    user = create(:user, email: "awa@gmail.com")
    post "/api/v1/auth/google", params: { credential: credential }, as: :json
    expect(json.dig("user", "id")).to eq(user.id)
    expect(user.reload.google_uid).to eq("google-123")
  end

  it "refuses a token made for another application" do
    post "/api/v1/auth/google", params: { credential: credential(aud: "someone-else") }, as: :json
    expect(response).to have_http_status(:unauthorized)
    expect(json["error"]).to start_with("Connexion Google refusée")
  end

  it "refuses an unverified Google email" do
    post "/api/v1/auth/google", params: { credential: credential(email_verified: false) }, as: :json
    expect(json["error"]).to eq("Adresse Google non vérifiée")
  end

  it "refuses a deactivated account" do
    create(:user, email: "awa@gmail.com", active: false)
    post "/api/v1/auth/google", params: { credential: credential }, as: :json
    expect(json["error"]).to eq("Compte désactivé, contactez votre boucher")
  end

  it "refuses a signup token that is not one" do
    post "/api/v1/auth/google/signup", params: { signup_token: Auth::Token.for(create(:user)), user: { phone: "0612345678", client_type: "individual" } }, as: :json
    expect(response).to have_http_status(:unprocessable_content)
    expect(json["error"]).to eq("Inscription Google expirée, recommencez")
  end

  it "explains when Google sign-in is not configured" do
    with_env("GOOGLE_CLIENT_ID" => nil) { post "/api/v1/auth/google", params: { credential: "x" }, as: :json }
    expect(json["error"]).to eq("Connexion Google non configurée")
  end
end
