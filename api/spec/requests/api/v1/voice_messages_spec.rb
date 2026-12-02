require "rails_helper"

RSpec.describe "Voice messages" do
  let(:client) { create(:user) }
  let(:butcher) { create(:user, :butcher) }
  let(:conversation) { create(:conversation, client: client, butcher: butcher) }

  def recording(content = "OggS-voice", type: "audio/webm;codecs=opus")
    Rack::Test::UploadedFile.new(StringIO.new(content), type, original_filename: "vocal.webm")
  end

  def post_voice(user: client, audio: recording, duration: 7)
    post "/api/v1/conversations/#{conversation.id}/messages", params: { audio: audio, duration: duration }, headers: auth_headers(user)
  end

  it "stores the recording, sends it live and plays it back to the other side" do # rubocop:disable RSpec/MultipleExpectations
    expect { post_voice }.to have_broadcasted_to(conversation).from_channel(ConversationChannel)
      .with(hash_including(type: "message"))

    expect(response).to have_http_status(:created)
    message = json["message"]
    expect(message).to include("body" => nil, "audio_duration" => 7)
    expect(VoiceClip.sole).to have_attributes(content_type: "audio/webm", byte_size: 10)

    get "/api/v1/conversations/#{conversation.id}/messages/#{message['id']}/audio", headers: auth_headers(butcher)
    expect(response).to have_http_status(:ok)
    expect(response.media_type).to eq("audio/webm")
    expect(response.body).to eq("OggS-voice")
  end

  it "lists voice messages without their audio" do
    post_voice
    get "/api/v1/conversations/#{conversation.id}/messages", headers: auth_headers(butcher)
    expect(json["messages"].sole).to include("audio_duration" => 7, "body" => nil)
    expect(json["messages"].sole).not_to have_key("data")
  end

  it "refuses a recording longer than 3 minutes" do
    post_voice(duration: 200)
    expect(response).to have_http_status(:unprocessable_content)
    expect(json["error"]).to eq("Message vocal trop long (3 minutes maximum)")
  end

  it "refuses a file that is not audio" do
    post_voice(audio: recording("<html>", type: "text/html"))
    expect(json["error"]).to eq("Format audio non pris en charge")
  end

  it "keeps the recording private to the conversation" do
    post_voice
    id = json.dig("message", "id")
    other = create(:conversation, client: create(:user), butcher: butcher)
    get "/api/v1/conversations/#{other.id}/messages/#{id}/audio", headers: auth_headers(butcher)
    expect(response).to have_http_status(:not_found)
    get "/api/v1/conversations/#{conversation.id}/messages/#{id}/audio", headers: auth_headers(create(:user))
    expect(response).to have_http_status(:not_found)
  end

  it "still refuses an empty text message" do
    post "/api/v1/conversations/#{conversation.id}/messages", params: { body: "  " }, headers: auth_headers(client), as: :json
    expect(json["error"]).to eq("Écrivez un message")
  end
end
