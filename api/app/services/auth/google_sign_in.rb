module Auth
  # "Se connecter avec Google". A known Google account, or a user with the same
  # verified email, is signed in (and linked). Otherwise the person has to finish
  # signing up (phone and account type are required by Sogo): we hand back a
  # short-lived signup token instead of creating an incomplete account.
  class GoogleSignIn
    SIGNUP_PURPOSE = "google_signup".freeze

    Result = Struct.new(:user, :token, :signup_token, :profile, :error, keyword_init: true) do
      def success? = error.nil?
      def needs_signup? = signup_token.present?
    end

    def self.call(...) = new(...).call

    def initialize(credential:)
      @credential = credential
    end

    def call
      google = GoogleToken.verify(@credential)
      user = User.find_by(google_uid: google["sub"]) || User.where("LOWER(email) = ?", google["email"].to_s.downcase).first

      if user
        return Result.new(error: "Compte désactivé, contactez votre boucher") unless user.active?

        user.update!(google_uid: google["sub"]) if user.google_uid.blank?
        return Result.new(user: user, token: Token.for(user))
      end

      profile = { name: google["name"].presence || google["email"], email: google["email"] }
      signup_token = JsonWebToken.encode(profile.merge(sub: google["sub"], purpose: SIGNUP_PURPOSE), expires_in: 15.minutes)
      Result.new(signup_token: signup_token, profile: profile)
    rescue GoogleToken::Invalid => e
      Result.new(error: e.message)
    end
  end
end
