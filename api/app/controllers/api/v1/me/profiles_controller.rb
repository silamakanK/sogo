module Api
  module V1
    module Me
      class ProfilesController < ApplicationController
        # PATCH /api/v1/me — the signed-in user's own details and settings.
        def update
          authorize current_user, :update_self?, policy_class: UserPolicy
          return render_validation_errors(current_user) unless current_user.update(params.require(:user).permit(:whatsapp_opt_in, :address, :name, :email, :phone))

          render json: { user: UserSerializer.new(current_user).to_h }
        end
      end
    end
  end
end
