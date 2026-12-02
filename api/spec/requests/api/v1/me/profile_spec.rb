require "rails_helper"

RSpec.describe "Profile API" do
  it "lets a user opt in to WhatsApp notifications" do
    user = create(:user)
    patch "/api/v1/me", params: { user: { whatsapp_opt_in: true, role: "butcher" } }, headers: auth_headers(user), as: :json
    expect(json.dig("user", "whatsapp_opt_in")).to be(true)
    expect(user.reload).to be_client
  end
end

RSpec.describe "PATCH /api/v1/me (details)" do
  it "lets a customer correct their name, email, phone and address" do
    user = create(:user)
    patch "/api/v1/me", params: { user: { name: "Awa T.", email: "awa@exemple.fr", phone: "0698765432", address: "1 rue de Paris" } },
                        headers: auth_headers(user), as: :json
    expect(response).to have_http_status(:ok)
    expect(user.reload).to have_attributes(name: "Awa T.", email: "awa@exemple.fr", phone: "0698765432", address: "1 rue de Paris")
  end

  it "refuses a phone number already used" do
    create(:user, phone: "0698765432")
    patch "/api/v1/me", params: { user: { phone: "0698765432" } }, headers: auth_headers(create(:user)), as: :json
    expect(response).to have_http_status(:unprocessable_content)
  end

  it "does not let a customer change their role" do
    user = create(:user)
    patch "/api/v1/me", params: { user: { role: "butcher" } }, headers: auth_headers(user), as: :json
    expect(user.reload.role).to eq("client")
  end
end
