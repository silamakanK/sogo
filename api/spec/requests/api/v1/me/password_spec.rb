require "rails_helper"

RSpec.describe "PATCH /api/v1/me/password" do
  let(:user) { create(:user, password: "ancien-mot-de-passe") }
  let!(:old_token) { Auth::Token.for(user) }

  def change(token, **body)
    patch "/api/v1/me/password", params: body, headers: { "Authorization" => "Bearer #{token}" }, as: :json
  end

  it "changes the password, keeps this device signed in and signs out the others" do # rubocop:disable RSpec/MultipleExpectations
    travel 1.second
    change(old_token, current_password: "ancien-mot-de-passe", password: "nouveau-mot-de-passe", password_confirmation: "nouveau-mot-de-passe")

    expect(response).to have_http_status(:ok)
    expect(user.reload.authenticate("nouveau-mot-de-passe")).to be_truthy
    expect(user.authenticate("ancien-mot-de-passe")).to be(false)

    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{json['token']}" }
    expect(response).to have_http_status(:ok)
    get "/api/v1/auth/me", headers: { "Authorization" => "Bearer #{old_token}" }
    expect(response).to have_http_status(:unauthorized)
  end

  it "refuses a wrong current password" do
    change(old_token, current_password: "faux", password: "nouveau-mot-de-passe", password_confirmation: "nouveau-mot-de-passe")
    expect(response).to have_http_status(:unprocessable_content)
    expect(json["error"]).to eq("Mot de passe actuel incorrect")
    expect(user.reload.authenticate("ancien-mot-de-passe")).to be_truthy
  end

  it "refuses a short password" do
    change(old_token, current_password: "ancien-mot-de-passe", password: "court", password_confirmation: "court")
    expect(response).to have_http_status(:unprocessable_content)
    expect(json["error"]).to eq("Mot de passe est trop court (au moins 8 caractères)")
  end

  it "refuses a confirmation that does not match" do
    change(old_token, current_password: "ancien-mot-de-passe", password: "nouveau-mot-de-passe", password_confirmation: "autre-chose-1")
    expect(json["error"]).to eq("La confirmation ne concorde pas avec Mot de passe")
    expect(user.reload.authenticate("ancien-mot-de-passe")).to be_truthy
  end

  it "refuses the same password" do
    change(old_token, current_password: "ancien-mot-de-passe", password: "ancien-mot-de-passe", password_confirmation: "ancien-mot-de-passe")
    expect(json["error"]).to eq("Le nouveau mot de passe doit être différent de l'actuel")
  end

  it "requires being signed in" do
    patch "/api/v1/me/password", params: { current_password: "x" }, as: :json
    expect(response).to have_http_status(:unauthorized)
  end
end
