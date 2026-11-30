# Encodes and decodes the JWT used to authenticate API calls.
module JsonWebToken
  ALGORITHM = "HS256".freeze

  class InvalidToken < StandardError; end

  module_function

  def encode(payload, expires_in: ttl)
    now = Time.current.to_i
    JWT.encode(payload.merge(iat: now, exp: now + expires_in.to_i), secret, ALGORITHM)
  end

  def decode(token)
    JWT.decode(token, secret, true, algorithm: ALGORITHM).first.with_indifferent_access
  rescue JWT::DecodeError => e
    raise InvalidToken, e.message
  end

  def ttl
    ENV.fetch("JWT_TTL_HOURS", 720).to_i.hours
  end

  def secret
    ENV["JWT_SECRET"].presence || Rails.application.secret_key_base
  end
end
