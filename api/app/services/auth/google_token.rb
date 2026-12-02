require "net/http"

module Auth
  # Verifies a Google Identity Services ID token (the "credential" the Google
  # button returns): RS256 signature against Google's published keys, issuer,
  # audience (our GOOGLE_CLIENT_ID) and expiry.
  module GoogleToken
    CERTS_URL = URI("https://www.googleapis.com/oauth2/v3/certs")
    ISSUERS = %w[accounts.google.com https://accounts.google.com].freeze

    class Invalid < StandardError; end

    module_function

    def configured? = ENV["GOOGLE_CLIENT_ID"].present?

    def verify(credential)
      raise Invalid, "Connexion Google non configurée" unless configured?

      payload, = JWT.decode(credential.to_s, nil, true,
                            algorithms: [ "RS256" ], jwks: method(:jwks),
                            iss: ISSUERS, verify_iss: true,
                            aud: ENV.fetch("GOOGLE_CLIENT_ID"), verify_aud: true)
      raise Invalid, "Adresse Google non vérifiée" unless payload["email_verified"]

      payload
    rescue JWT::DecodeError => e
      raise Invalid, "Connexion Google refusée (#{e.class.name.demodulize})"
    end

    # Google rotates its keys: cached one hour, reloaded when a token uses an unknown key.
    def jwks(options = {})
      Rails.cache.delete("auth/google_certs") if options[:kid_not_found]
      keys = Rails.cache.fetch("auth/google_certs", expires_in: 1.hour) do
        response = Net::HTTP.get_response(CERTS_URL)
        raise Invalid, "Google ne répond pas, réessayez" unless response.is_a?(Net::HTTPSuccess)

        JSON.parse(response.body)
      end
      JWT::JWK::Set.new(keys)
    rescue SocketError, Timeout::Error, Errno::ECONNREFUSED, OpenSSL::SSL::SSLError
      raise Invalid, "Google ne répond pas, réessayez"
    end
  end
end
