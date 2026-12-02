require "rails_helper"

RSpec.describe "Orders created by the butcher in the chat" do
  let(:butcher) { create(:user, :butcher) }
  let(:client) { create(:user, :restaurant, address: "8 rue Oberkampf, 75011 Paris") }
  let(:conversation) { create(:conversation, client: client, butcher: butcher) }
  let(:chops) { create(:bag_format, product: create(:product, name: "Côtes d'agneau"), weight_kg: 20, price_cents: 24_000, stock_quantity: 5) }
  let(:friday) { 2.days.from_now.change(hour: 9).iso8601 }

  def propose(user: butcher, **params)
    body = { items: [ { bag_format_id: chops.id, quantity: 2 } ], fulfillment: "delivery", requested_for: friday }.merge(params)
    post "/api/v1/conversations/#{conversation.id}/order_proposals", params: body, headers: auth_headers(user), as: :json
  end

  def answer(id, decision, user: client)
    post "/api/v1/order_proposals/#{id}/answer", params: { decision: decision }, headers: auth_headers(user), as: :json
  end

  it "posts a card the client confirms into a real order" do # rubocop:disable RSpec/MultipleExpectations, RSpec/ExampleLength
    expect { propose }.to have_broadcasted_to(conversation).from_channel(ConversationChannel).with(hash_including(type: "message"))
    expect(response).to have_http_status(:created)
    card = json.dig("message", "order_proposal")
    expect(card).to include("status" => "pending", "fulfillment" => "delivery", "delivery_address" => "8 rue Oberkampf, 75011 Paris",
                            "total_cents" => 48_000)
    expect(card["lines"]).to eq([ { "label" => "Côtes d'agneau 20 kg", "quantity" => 2, "unit_price_cents" => 24_000 } ])
    expect(Order.count).to eq(0)

    expect { answer(card["id"], "confirm") }.to have_broadcasted_to(conversation).from_channel(ConversationChannel)
      .with(hash_including(type: "message_updated"))
    order = Order.sole
    expect(order).to have_attributes(user_id: client.id, status: "pending", fulfillment: "delivery", total_cents: 48_000,
                                     note: "Commande proposée par le boucher dans le chat")
    expect(json.dig("message", "order_proposal")).to include("status" => "confirmed", "order_ids" => [ order.id ])
  end

  it "cannot be confirmed twice" do
    propose
    id = json.dig("message", "order_proposal", "id")
    answer(id, "confirm")
    answer(id, "confirm")
    expect(json["error"]).to eq("Cette commande a déjà été confirmée")
    expect(Order.count).to eq(1)
  end

  it "lets the client decline and the butcher withdraw" do
    propose
    first = json.dig("message", "order_proposal", "id")
    answer(first, "decline")
    expect(json.dig("message", "order_proposal", "status")).to eq("declined")

    propose
    second = json.dig("message", "order_proposal", "id")
    answer(second, "withdraw", user: butcher)
    expect(json.dig("message", "order_proposal", "status")).to eq("withdrawn")
    expect(Order.count).to eq(0)
  end

  it "keeps each side to its own buttons" do
    propose
    id = json.dig("message", "order_proposal", "id")
    answer(id, "confirm", user: butcher)
    expect(json["error"]).to eq("Seul le client peut confirmer")
    answer(id, "withdraw", user: client)
    expect(json["error"]).to eq("Seul le boucher peut retirer sa proposition")
  end

  it "checks the proposal like a real order" do
    propose(items: [ { bag_format_id: chops.id, quantity: 9 } ])
    expect(json["error"]).to eq("Plus que 5 sac(s) de Côtes d'agneau 20 kg")
    propose(items: [])
    expect(json["error"]).to eq("Ajoutez au moins un produit")
  end

  it "only lets the butcher propose, and only in his conversations" do
    propose(user: client)
    expect(response).to have_http_status(:forbidden)
    other = create(:conversation, client: create(:user), butcher: create(:user, :butcher))
    post "/api/v1/conversations/#{other.id}/order_proposals", params: { items: [], fulfillment: "pickup" }, headers: auth_headers(butcher), as: :json
    expect(response).to have_http_status(:not_found)
  end

  it "hides the card from strangers" do
    propose
    answer(json.dig("message", "order_proposal", "id"), "confirm", user: create(:user))
    expect(response).to have_http_status(:forbidden)
  end
end
