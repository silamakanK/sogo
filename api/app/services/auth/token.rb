module Auth
  module Token
    module_function

    def for(user)
      JsonWebToken.encode({ sub: user.id, role: user.role })
    end

    # Returns the active user referenced by the token, or nil (also when the
    # token was issued before the user's last password change).
    def user_from(token)
      return if token.blank?

      payload = JsonWebToken.decode(token)
      user = User.active.find_by(id: payload[:sub])
      user unless user&.password_changed_at && payload[:iat].to_i < user.password_changed_at.to_i
    rescue JsonWebToken::InvalidToken
      nil
    end
  end
end
