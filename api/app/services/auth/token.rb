module Auth
  module Token
    module_function

    def for(user)
      JsonWebToken.encode({ sub: user.id, role: user.role })
    end

    # Returns the active user referenced by the token, or nil.
    def user_from(token)
      return if token.blank?

      payload = JsonWebToken.decode(token)
      User.active.find_by(id: payload[:sub])
    rescue JsonWebToken::InvalidToken
      nil
    end
  end
end
