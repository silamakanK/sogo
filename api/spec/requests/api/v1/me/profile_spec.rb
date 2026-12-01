require "rails_helper"

RSpec.describe "Profile API" do
  it "lets a user opt in to WhatsApp notifications" do
    user = create(:user)
    patch "/api/v1/me", params: { user: { whatsapp_opt_in: true, role: "butcher" } }, headers: auth_headers(user), as: :json
    expect(json.dig("user", "whatsapp_opt_in")).to be(true)
    expect(user.reload).to be_client
  end
end
