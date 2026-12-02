module Auth
  # Second step of a Google sign-up: the signup token from GoogleSignIn plus the
  # phone, account type and address Sogo needs. The account has a random
  # password: the person signs in with Google (or resets it later).
  class GoogleSignup
    Result = Struct.new(:user, :token, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(...) = new(...).call

    def initialize(signup_token:, attributes:)
      @signup_token = signup_token
      @attributes = attributes
    end

    def call
      profile = JsonWebToken.decode(@signup_token.to_s)
      return Result.new(error: "Inscription Google expirée, recommencez") unless profile[:purpose] == GoogleSignIn::SIGNUP_PURPOSE

      user = User.new(@attributes.merge(name: @attributes[:name].presence || profile[:name], email: profile[:email],
                                        google_uid: profile[:sub], role: :client, password: SecureRandom.base58(32)))
      return Result.new(user: user, error: user.errors.full_messages.to_sentence) unless user.save

      Result.new(user: user, token: Token.for(user))
    rescue JsonWebToken::InvalidToken
      Result.new(error: "Inscription Google expirée, recommencez")
    end
  end
end
