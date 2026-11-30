require "rails_helper"

RSpec.describe "Chat API" do
  let!(:butcher) { create(:user, :butcher) }
  let(:client) { create(:user, name: "Le Petit Zinc") }

  it "gives the client one thread with the butcher" do
    get "/api/v1/conversations", headers: auth_headers(client)
    get "/api/v1/conversations", headers: auth_headers(client)
    expect(json["conversations"].sole["client"]["name"]).to eq("Le Petit Zinc")
    expect(Conversation.count).to eq(1)
  end

  it "sends a message, pushes it live and notifies the butcher" do
    conversation = create(:conversation, client: client, butcher: butcher)
    expect do
      post "/api/v1/conversations/#{conversation.id}/messages", params: { body: "Des côtes jeudi ?" },
                                                               headers: auth_headers(client), as: :json
    end.to have_broadcasted_to(conversation).from_channel(ConversationChannel)
      .and have_broadcasted_to("butcher").with(hash_including(type: "new_message", client_name: "Le Petit Zinc"))
    expect(response).to have_http_status(:created)
  end

  it "rejects an empty message" do
    conversation = create(:conversation, client: client, butcher: butcher)
    post "/api/v1/conversations/#{conversation.id}/messages", params: { body: "  " }, headers: auth_headers(client), as: :json
    expect(response).to have_http_status(:unprocessable_content)
  end

  it "marks messages as read when the other side opens the thread" do
    conversation = create(:conversation, client: client, butcher: butcher)
    create(:message, conversation: conversation, sender: client)

    get "/api/v1/conversations", headers: auth_headers(butcher)
    expect(json["conversations"].sole["unread_count"]).to eq(1)

    get "/api/v1/conversations/#{conversation.id}/messages", headers: auth_headers(butcher)
    expect(json["messages"].sole["body"]).to eq("Bonjour")
    get "/api/v1/conversations", headers: auth_headers(butcher)
    expect(json["conversations"].sole["unread_count"]).to eq(0)
  end

  it "keeps other clients out of a conversation" do
    conversation = create(:conversation, client: client, butcher: butcher)
    get "/api/v1/conversations/#{conversation.id}/messages", headers: auth_headers(create(:user))
    expect(response).to have_http_status(:not_found)
  end

  it "lets the butcher open a thread with a client, not the other way round" do
    post "/api/v1/conversations", params: { client_id: client.id }, headers: auth_headers(butcher), as: :json
    expect(json.dig("conversation", "client", "id")).to eq(client.id)
    post "/api/v1/conversations", params: { client_id: client.id }, headers: auth_headers(client), as: :json
    expect(response).to have_http_status(:forbidden)
  end
end
