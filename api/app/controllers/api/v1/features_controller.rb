module Api
  module V1
    # What is switched on in this installation, so the app never offers a feature that cannot work.
    class FeaturesController < ApplicationController
      skip_after_action :verify_authorized

      # GET /api/v1/features
      def show
        render json: { whatsapp: Whatsapp::Client.configured?, voice: Voice::Interpreter.configured?,
                       google: Auth::GoogleToken.configured? }
      end
    end
  end
end
