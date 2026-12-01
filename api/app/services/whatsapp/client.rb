require "net/http"

module Whatsapp
  # Minimal WhatsApp Cloud API client (Meta Graph API).
  class Client
    class Error < StandardError; end

    def self.configured? = ENV["WHATSAPP_TOKEN"].present? && ENV["WHATSAPP_PHONE_NUMBER_ID"].present?

    # Business-initiated messages must use a template approved in Meta Business Manager.
    def send_template(to:, template:, params: [])
      deliver(
        messaging_product: "whatsapp",
        to: Phone.to_whatsapp(to),
        type: "template",
        template: {
          name: template,
          language: { code: ENV.fetch("WHATSAPP_TEMPLATE_LANG", "fr") },
          components: [ { type: "body", parameters: params.map { |p| { type: "text", text: p.to_s } } } ]
        }
      )
    end

    private

    def deliver(payload)
      uri = URI("https://graph.facebook.com/#{ENV.fetch('WHATSAPP_API_VERSION', 'v21.0')}/#{ENV.fetch('WHATSAPP_PHONE_NUMBER_ID')}/messages")
      request = Net::HTTP::Post.new(uri, "Content-Type" => "application/json", "Authorization" => "Bearer #{ENV.fetch('WHATSAPP_TOKEN')}")
      request.body = payload.to_json
      response = Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 5, read_timeout: 15) { |http| http.request(request) }
      raise Error, "WhatsApp #{response.code}: #{response.body.to_s.truncate(300)}" unless response.is_a?(Net::HTTPSuccess)

      JSON.parse(response.body)
    end
  end
end
