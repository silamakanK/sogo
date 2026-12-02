require "rails_helper"

RSpec.describe Voice::Interpreter, :gemini do
  before { create(:bag_format, product: create(:product, name: "Côtes d'agneau"), weight_kg: 10) }

  it "asks Gemini for a schema-constrained action with the shop's context" do
    stub_gemini(action: "add_stock", bag_format_id: 1, quantity: 10)

    result = described_class.call(text: "ajoute dix sacs de côtes de dix kilos")

    expect(result["actions"].sole).to include("action" => "add_stock", "quantity" => 10)
    expect(WebMock).to(have_requested(:post, %r{models/gemini-3\.5-flash-lite:generateContent}).with do |request|
      body = JSON.parse(request.body)
      text = body.dig("contents", 0, "parts").pluck("text").join("\n")
      request.headers["X-Goog-Api-Key"] == "test-key" &&
        body.dig("generationConfig", "responseMimeType") == "application/json" &&
        body.dig("generationConfig", "responseSchema", "properties", "actions", "items", "properties", "action", "enum").include?("order_transition") &&
        text.include?("Côtes d'agneau, sac de 10 kg") && text.include?("ajoute dix sacs")
    end)
  end

  it "sends a recording inline so Gemini transcribes and interprets it in one call" do
    stub_gemini(action: "unknown", transcript: "bonjour")
    audio = Rack::Test::UploadedFile.new(StringIO.new("OggS-audio"), "audio/webm;codecs=opus", original_filename: "a.webm")

    expect(described_class.call(audio: audio)["transcript"]).to eq("bonjour")
    expect(WebMock).to(have_requested(:post, ExternalApis::GEMINI_URL).with do |request|
      inline = JSON.parse(request.body).dig("contents", 0, "parts").filter_map { |part| part["inline_data"] }.first
      inline == { "mime_type" => "audio/webm", "data" => Base64.strict_encode64("OggS-audio") }
    end)
  end

  it "uses the model set in GEMINI_MODEL" do
    stub_gemini(action: "unknown")
    with_env("GEMINI_MODEL" => "gemini-3-flash") { described_class.call(text: "x") }
    expect(WebMock).to have_requested(:post, %r{models/gemini-3-flash:generateContent})
  end

  it "treats a safety block as not understood" do
    stub_gemini({ action: "add_stock" }, finish_reason: "SAFETY")
    expect(described_class.call(text: "…")["actions"].sole["action"]).to eq("unknown")
  end

  it "falls back on the next model when Google retired or saturated the first one" do
    stub_request(:post, %r{models/gemini-3\.5-flash-lite:}).to_return(status: 404, body: { error: { message: "no longer available" } }.to_json)
    stub_request(:post, %r{models/gemini-flash-lite-latest:}).to_return(status: 503, body: "{}")
    stub_request(:post, %r{models/gemini-flash-latest:}).to_return(
      status: 200, headers: { "Content-Type" => "application/json" },
      body: { candidates: [ { content: { parts: [ { text: { actions: [ { action: "unknown" } ], explanation: "?" }.to_json } ] }, finishReason: "STOP" } ] }.to_json
    )

    expect(described_class.call(text: "x")["actions"].sole["action"]).to eq("unknown")
  end

  it "says it is busy when every model is over quota" do
    stub_request(:post, ExternalApis::GEMINI_URL).to_return(status: 429, body: "{}")
    expect { described_class.call(text: "ajoute") }.to raise_error(described_class::Error, "Sogo est occupé, réessayez dans un instant")
  end

  it "reports other API errors in French" do
    stub_request(:post, ExternalApis::GEMINI_URL).to_return(status: 500, body: "{}")
    expect { described_class.call(text: "ajoute") }.to raise_error(described_class::Error, "Sogo ne répond pas, réessayez")
  end

  it "explains a missing key" do
    expect { with_env("GEMINI_API_KEY" => nil) { described_class.call(text: "x") } }.to raise_error(described_class::Error, /GEMINI_API_KEY/)
  end
end
