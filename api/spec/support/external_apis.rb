module ExternalApis
  GEMINI_URL = %r{\Ahttps://generativelanguage\.googleapis\.com/v1beta/models/[\w.-]+:generateContent\z}

  # Stubs Gemini generateContent: it "answers" with the given action as structured JSON.
  def stub_gemini(action = {}, finish_reason: "STOP", **fields)
    action = action.merge(fields)
    defaults = { "transcript" => "", "bag_format_id" => nil, "product_id" => nil, "quantity" => nil, "price_euros" => nil,
                 "order_id" => nil, "event" => nil, "customer_id" => nil, "explanation" => "Compris" }
    stub_request(:post, GEMINI_URL).to_return(
      status: 200,
      headers: { "Content-Type" => "application/json" },
      body: {
        candidates: [ { content: { role: "model", parts: [ { text: defaults.merge(action.stringify_keys).to_json } ] },
                        finishReason: finish_reason } ]
      }.to_json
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
