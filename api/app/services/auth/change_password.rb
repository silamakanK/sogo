module Auth
  # Changes the signed-in user's password after checking the current one.
  # Other devices are signed out (Auth::Token refuses older tokens); the caller
  # gets a fresh token so this device stays signed in.
  class ChangePassword
    Result = Struct.new(:user, :token, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(...) = new(...).call

    def initialize(user:, current_password:, password:, password_confirmation:)
      @user = user
      @current_password = current_password.to_s
      @password = password.to_s
      @password_confirmation = password_confirmation.to_s
    end

    def call
      return failure("Mot de passe actuel incorrect") unless @user.authenticate(@current_password)
      return failure("Le nouveau mot de passe doit être différent de l'actuel") if @password == @current_password

      @user.assign_attributes(password: @password, password_confirmation: @password_confirmation,
                              password_changed_at: Time.current)
      return failure(@user.errors.full_messages.to_sentence) unless @user.save

      Result.new(user: @user, token: Auth::Token.for(@user))
    end

    private

    def failure(message) = Result.new(error: message)
  end
end
