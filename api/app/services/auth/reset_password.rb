module Auth
  # The butcher gives a client who forgot his password a new one, read out on the phone or sent by SMS.
  # The client's other devices are signed out (Auth::Token refuses tokens older than password_changed_at).
  class ResetPassword
    # No 0/O, 1/l/I: easy to read aloud and to type on a phone.
    ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789".chars.freeze
    LENGTH = 8

    def self.call(user) = new(user).call

    def initialize(user)
      @user = user
    end

    # Returns the new password, in clear, for the butcher to pass on. It is never stored that way.
    def call
      password = Array.new(LENGTH) { ALPHABET[SecureRandom.random_number(ALPHABET.size)] }.join
      @user.update!(password: password, password_confirmation: password, password_changed_at: Time.current)
      password
    end
  end
end
