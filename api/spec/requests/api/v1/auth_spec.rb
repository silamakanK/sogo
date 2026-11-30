require "rails_helper"

RSpec.describe "Auth API" do
  describe "POST /api/v1/auth/signup" do
    let(:params) do
      { user: { name: "Le Petit Zinc", phone: "06 11 22 33 44", email: "zinc@sogo.test",
                password: "motdepasse", client_type: "restaurant", address: "8 rue Oberkampf" } }
    end

    it "creates a client account and returns a token" do
      expect { post "/api/v1/auth/signup", params: params, as: :json }.to change(User, :count).by(1)
      expect(response).to have_http_status(:created)
      expect(json["token"]).to be_present
      expect(json["user"]).to include("role" => "client", "client_type" => "restaurant", "phone" => "0611223344")
      expect(json["user"]).not_to have_key("password_digest")
    end

    it "never lets someone sign up as the butcher" do
      post "/api/v1/auth/signup", params: params.deep_merge(user: { role: "butcher" }), as: :json
      expect(User.last).to be_client
    end

    it "returns validation errors" do
      post "/api/v1/auth/signup", params: { user: { name: "", phone: "12", password: "x" } }, as: :json
      expect(response).to have_http_status(:unprocessable_content)
      expect(json["details"].keys).to include("name", "phone", "password", "client_type")
    end
  end

  describe "POST /api/v1/auth/login" do
    let!(:user) { create(:user, phone: "0611223344", email: "zinc@sogo.test", password: "motdepasse") }

    it "logs in with the phone number" do
      post "/api/v1/auth/login", params: { login: "06 11 22 33 44", password: "motdepasse" }, as: :json
      expect(response).to have_http_status(:ok)
      expect(Auth::Token.user_from(json["token"])).to eq(user)
    end

    it "logs in with the email" do
      post "/api/v1/auth/login", params: { login: "zinc@sogo.test", password: "motdepasse" }, as: :json
      expect(response).to have_http_status(:ok)
    end

    it "rejects a wrong password" do
      post "/api/v1/auth/login", params: { login: "0611223344", password: "nope" }, as: :json
      expect(response).to have_http_status(:unauthorized)
      expect(json["token"]).to be_nil
    end

    it "rejects a deactivated account" do
      user.update!(active: false)
      post "/api/v1/auth/login", params: { login: "0611223344", password: "motdepasse" }, as: :json
      expect(response).to have_http_status(:unauthorized)
      expect(json["error"]).to include("désactivé")
    end
  end

  describe "GET /api/v1/auth/me" do
    let(:user) { create(:user) }

    it "returns the current user" do
      get "/api/v1/auth/me", headers: auth_headers(user)
      expect(json.dig("user", "id")).to eq(user.id)
    end

    it "requires a token" do
      get "/api/v1/auth/me"
      expect(response).to have_http_status(:unauthorized)
    end

    it "rejects a token of a deactivated user" do
      headers = auth_headers(user)
      user.update!(active: false)
      get "/api/v1/auth/me", headers: headers
      expect(response).to have_http_status(:unauthorized)
    end
  end
end
