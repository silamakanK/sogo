module Api
  module V1
    class AuthController < ApplicationController
      skip_before_action :authenticate_user!, only: %i[signup login]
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
