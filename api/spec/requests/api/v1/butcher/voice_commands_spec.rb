require "rails_helper"

RSpec.describe "Voice commands API" do
  let(:butcher) { create(:user, :butcher) }
  let(:headers) { auth_headers(butcher) }
  let(:chops) { create(:bag_format, product: create(:product, name: "Côtes d'agneau"), weight_kg: 10, stock_quantity: 3) }

  context "when the assistant is configured", :gemini do
    it "proposes an action, then runs it only after confirmation" do # rubocop:disable RSpec/MultipleExpectations
      stub_gemini(action: "add_stock", bag_format_id: chops.id, quantity: 10)

      post "/api/v1/butcher/voice_commands", params: { text: "ajoute dix sacs de côtes de dix kilos" }, headers: headers, as: :json

      expect(response).to have_http_status(:created)
      command = json["voice_command"]
      expect(command).to include("status" => "proposed", "summary" => "Ajouter 10 sacs de Côtes d'agneau 10 kg au stock (3 → 13)")
      expect(chops.reload.stock_quantity).to eq(3)

      post "/api/v1/butcher/voice_commands/#{command['id']}/confirm", headers: headers
      expect(json.dig("voice_command", "status")).to eq("executed")
      expect(chops.reload.stock_quantity).to eq(13)

      post "/api/v1/butcher/voice_commands/#{command['id']}/confirm", headers: headers
      expect(response).to have_http_status(:not_found)
      expect(chops.reload.stock_quantity).to eq(13)
    end

    it "accepts an audio recording" do
      stub_gemini(action: "add_stock", bag_format_id: chops.id, quantity: 2, transcript: " ajoute deux sacs ")
      audio = Rack::Test::UploadedFile.new(StringIO.new("webm"), "audio/webm", original_filename: "voice.webm")

      post "/api/v1/butcher/voice_commands", params: { audio: audio }, headers: headers

      expect(json["voice_command"]).to include("transcript" => "ajoute deux sacs", "status" => "proposed")
      expect(VoiceCommand.last.action).not_to have_key("transcript")
    end

    it "lets the butcher cancel" do
      stub_gemini(action: "add_stock", bag_format_id: chops.id, quantity: 10)
      post "/api/v1/butcher/voice_commands", params: { text: "ajoute dix sacs" }, headers: headers, as: :json
      post "/api/v1/butcher/voice_commands/#{json.dig('voice_command', 'id')}/cancel", headers: headers
      expect(json.dig("voice_command", "status")).to eq("cancelled")
      expect(chops.reload.stock_quantity).to eq(3)
    end

    it "says when it did not understand, without proposing anything" do
      stub_gemini(action: "unknown", explanation: "Quel format : 5, 10 ou 20 kg ?")
      post "/api/v1/butcher/voice_commands", params: { text: "ajoute des côtes" }, headers: headers, as: :json
      expect(json["voice_command"]).to include("status" => "not_understood", "result" => "Quel format : 5, 10 ou 20 kg ?")
    end

    it "rejects an action that points to something that does not exist" do
      stub_gemini(action: "order_transition", order_id: 9999, event: "validate")
      post "/api/v1/butcher/voice_commands", params: { text: "valide la commande 9999" }, headers: headers, as: :json
      expect(json["voice_command"]).to include("status" => "not_understood", "result" => "Je n'ai pas trouvé la commande n° 9999")
    end

    it "is forbidden to clients" do
      post "/api/v1/butcher/voice_commands", params: { text: "ajoute" }, headers: auth_headers(create(:user)), as: :json
      expect(response).to have_http_status(:forbidden)
    end
  end

  it "explains when the assistant is not configured" do
    with_env("GEMINI_API_KEY" => nil) do
      post "/api/v1/butcher/voice_commands", params: { text: "ajoute" }, headers: headers, as: :json
    end
    expect(response).to have_http_status(:service_unavailable)
    expect(json["error"]).to eq("L'assistant vocal n'est pas encore configuré")
  end
end

RSpec.describe "Voice commands API (several requests)", :gemini do
  let(:butcher) { create(:user, :butcher) }
  let(:chops) { create(:bag_format, product: create(:product, name: "Côtes d'agneau"), weight_kg: 10, stock_quantity: 3) }
  let(:mince) { create(:bag_format, product: create(:product, name: "Viande hachée"), weight_kg: 5, stock_quantity: 1) }

  it "proposes one numbered step per request and runs them all on confirmation" do
    stub_gemini(actions: [ { action: "add_stock", bag_format_id: chops.id, quantity: 5 },
                           { action: "add_stock", bag_format_id: mince.id, quantity: 3 } ])

    post "/api/v1/butcher/voice_commands", params: { text: "j'ai reçu 5 sacs de côtes de 10 et 3 de haché de 5" },
                                           headers: auth_headers(butcher), as: :json

    command = json["voice_command"]
    expect(command["steps"]).to eq([ "Ajouter 5 sacs de Côtes d'agneau 10 kg au stock (3 → 8)",
                                     "Ajouter 3 sacs de Viande hachée 5 kg au stock (1 → 4)" ])
    post "/api/v1/butcher/voice_commands/#{command['id']}/confirm", headers: auth_headers(butcher)
    expect(json.dig("voice_command", "status")).to eq("executed")
    expect([ chops.reload.stock_quantity, mince.reload.stock_quantity ]).to eq([ 8, 4 ])
  end
end
