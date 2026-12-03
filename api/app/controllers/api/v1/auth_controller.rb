module Api
  module V1
    class AuthController < ApplicationController
      skip_before_action :authenticate_user!, only: %i[signup login google google_signup]
      limit_rate to: 20, within: 5.minutes, only: %i[login google google_signup], name: "login"
      limit_rate to: 5, within: 1.hour, only: :signup, name: "signup",
                 message: "Trop de comptes créés depuis cet appareil, réessayez plus tard"
      skip_after_action :verify_authorized

      # POST /api/v1/auth/signup
      def signup
        result = Auth::Signup.call(signup_params)
        return render_validation_errors(result.user) unless result.success?

        render json: session_payload(result), status: :created
      end

      # POST /api/v1/auth/login
      def login
        result = Auth::Login.call(login: params.require(:login), password: params[:password])
        return render_error(:unauthorized, login_error_message(result.error)) unless result.success?

        render json: session_payload(result)
      end

      # POST /api/v1/auth/google { credential } — the ID token from the Google button.
      # Signs in, or answers needs_signup with a token for the second step.
      def google
        result = Auth::GoogleSignIn.call(credential: params.require(:credential))
        return render_error(:unauthorized, result.error) unless result.success?
        return render json: { needs_signup: true, signup_token: result.signup_token, profile: result.profile } if result.needs_signup?

        render json: session_payload(result)
      end

      # POST /api/v1/auth/google/signup { signup_token, user: { phone, client_type, address, name } }
      def google_signup
        attributes = params.require(:user).permit(:name, :phone, :client_type, :address, :whatsapp_opt_in).to_h.symbolize_keys
        result = Auth::GoogleSignup.call(signup_token: params.require(:signup_token), attributes: attributes)
        return render_error(:unprocessable_content, result.error) unless result.success?

        render json: session_payload(result), status: :created
      end

      # GET /api/v1/auth/me
      def me
        render json: { user: UserSerializer.new(current_user).to_h }
      end

      private

      def signup_params
        params.require(:user).permit(:name, :email, :phone, :password, :client_type, :address, :whatsapp_opt_in)
      end

      def session_payload(result)
        { token: result.token, user: UserSerializer.new(result.user).to_h }
      end

      def login_error_message(error)
        error == :inactive ? "Compte désactivé, contactez votre boucher" : "Téléphone ou mot de passe incorrect"
      end
    end
  end
end
