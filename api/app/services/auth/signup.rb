module Auth
  # Creates a client account (restaurant or individual) and returns a token.
  class Signup
    Result = Struct.new(:user, :token, :errors, keyword_init: true) do
      def success? = errors.blank?
    end

    PERMITTED = %i[name email phone password client_type address whatsapp_opt_in].freeze

    def self.call(...) = new(...).call

    def initialize(params)
      @params = params.to_h.symbolize_keys.slice(*PERMITTED)
    end

    def call
      user = User.new(@params.merge(role: :client))
      return Result.new(user: user, errors: user.errors) unless user.save

      Result.new(user: user, token: Auth::Token.for(user))
    end
  end
end
