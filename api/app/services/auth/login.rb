module Auth
  # Authenticates a user by phone or email and returns a token.
  class Login
    Result = Struct.new(:user, :token, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(...) = new(...).call

    def initialize(login:, password:)
      @login = login
      @password = password
    end

    def call
      user = User.find_by_login(@login)
      return Result.new(error: :invalid_credentials) unless user&.authenticate(@password.to_s)
      return Result.new(error: :inactive) unless user.active?

      Result.new(user: user, token: Auth::Token.for(user))
    end
  end
end
