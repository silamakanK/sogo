require "rails_helper"

RSpec.describe "WhatsApp webhook", :whatsapp do
  def signed_post(payload, secret: "app-secret")
    body = payload.to_json
    signature = "sha256=#{OpenSSL::HMAC.hexdigest('SHA256', secret, body)}"
    post "/webhooks/whatsapp", params: body, headers: { "Content-Type" => "application/json", "X-Hub-Signature-256" => signature }
  end

  def incoming(from, text)
    { entry: [ { changes: [ { value: { messages: [ { from: from, type: "text", text: { body: text } } ] } } ] } ] }
  end

  it "answers Meta's verification challenge" do
    get "/webhooks/whatsapp", params: { "hub.mode" => "subscribe", "hub.verify_token" => "verify-me", "hub.challenge" => "42" }
    expect(response.body).to eq("42")
    get "/webhooks/whatsapp", params: { "hub.mode" => "subscribe", "hub.verify_token" => "wrong", "hub.challenge" => "42" }
    expect(response).to have_http_status(:forbidden)
  end

  it "copies a client's WhatsApp message into their chat with the butcher" do
    create(:user, :butcher)
    client = create(:user, name: "Chez Fatou", phone: "0622222222")

    expect { signed_post(incoming("33622222222", "Vous livrez demain ?")) }.to have_broadcasted_to("butcher")
    expect(response).to have_http_status(:ok)
    expect(Message.sole).to have_attributes(sender: client, body: "Vous livrez demain ?")
  end

  it "ignores unknown numbers" do
    create(:user, :butcher)
    signed_post(incoming("33699999999", "Bonjour"))
    expect(response).to have_http_status(:ok)
    expect(Message.count).to eq(0)
  end

  it "rejects unsigned or wrongly signed calls" do
    signed_post(incoming("33622222222", "x"), secret: "nope")
    expect(response).to have_http_status(:unauthorized)
  end
end
