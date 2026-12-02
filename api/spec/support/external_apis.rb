module ExternalApis
  GEMINI_URL = %r{\Ahttps://generativelanguage\.googleapis\.com/v1beta/models/[\w.-]+:generateContent\z}

  # Stubs Gemini generateContent. stub_gemini(action: "add_stock", quantity: 2) answers one action;
  # stub_gemini(actions: [{...}, {...}]) several. transcript/explanation go at the top level.
  def stub_gemini(action = {}, finish_reason: "STOP", **fields)
    fields = action.merge(fields).stringify_keys
    top = fields.extract!("transcript", "explanation")
    empty = { "bag_format_id" => nil, "product_id" => nil, "quantity" => nil, "price_euros" => nil,
              "order_id" => nil, "event" => nil, "customer_id" => nil }
    list = fields.key?("actions") ? fields["actions"] : [ fields ]
    answer = { "transcript" => top["transcript"] || "", "explanation" => top["explanation"] || "Compris",
               "actions" => list.map { |a| empty.merge(a.stringify_keys) } }
    stub_request(:post, GEMINI_URL).to_return(
      status: 200,
      headers: { "Content-Type" => "application/json" },
      body: { candidates: [ { content: { role: "model", parts: [ { text: answer.to_json } ] }, finishReason: finish_reason } ] }.to_json
    )
  end

  def with_env(vars)
    original = vars.keys.index_with { |key| ENV[key] }
    vars.each { |key, value| ENV[key] = value }
    yield
  ensure
    original.each { |key, value| ENV[key] = value }
  end
end

RSpec.configure do |config|
  config.include ExternalApis
  config.around(:each, :gemini) { |example| with_env("GEMINI_API_KEY" => "test-key", "GEMINI_MODEL" => nil) { example.run } }
  config.around(:each, :whatsapp) do |example|
    with_env("WHATSAPP_TOKEN" => "wa-token", "WHATSAPP_PHONE_NUMBER_ID" => "123456",
             "WHATSAPP_APP_SECRET" => "app-secret", "WHATSAPP_VERIFY_TOKEN" => "verify-me") { example.run }
  end
end
