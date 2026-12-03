module Api
  module V1
    module Me
      class PasswordsController < ApplicationController
        limit_rate to: 10, within: 15.minutes, only: :update

        # PATCH /api/v1/me/password { current_password, password, password_confirmation }
        def update
          authorize current_user, :update_self?, policy_class: UserPolicy
          result = Auth::ChangePassword.call(user: current_user, current_password: params[:current_password],
                                             password: params[:password], password_confirmation: params[:password_confirmation])
          return render_error(:unprocessable_content, result.error) unless result.success?

          render json: { token: result.token, user: UserSerializer.new(result.user).to_h }
        end
      end
    end
  end
end
