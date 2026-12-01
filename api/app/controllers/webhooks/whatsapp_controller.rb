module Webhooks
  # WhatsApp Cloud API webhook: Meta's verification handshake, then incoming
  # client messages, which land in that client's chat with the butcher.
  class WhatsappController < ActionController::API
    # GET /webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=...&hub.challenge=...
    def verify
      token = ENV["WHATSAPP_VERIFY_TOKEN"].to_s
      if params["hub.mode"] == "subscribe" && token.present? &&
         ActiveSupport::SecurityUtils.secure_compare(params["hub.verify_token"].to_s, token)
        render plain: params["hub.challenge"]
      else
        head :forbidden
      end
    end

    # POST /webhooks/whatsapp — signed with X-Hub-Signature-256 (HMAC-SHA256 of the raw body).
    def receive
      body = request.raw_post
      return head(:unauthorized) unless valid_signature?(body)

      Whatsapp::Inbound.call(JSON.parse(body))
      head :ok
    rescue JSON::ParserError
      head :bad_request
    end

    private

    def valid_signature?(body)
      secret = ENV["WHATSAPP_APP_SECRET"].to_s
      return false if secret.blank?

      expected = "sha256=#{OpenSSL::HMAC.hexdigest('SHA256', secret, body)}"
      ActiveSupport::SecurityUtils.secure_compare(request.headers["X-Hub-Signature-256"].to_s, expected)
    end
  end
end
