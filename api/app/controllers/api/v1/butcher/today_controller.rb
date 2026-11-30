module Api
  module V1
    module Butcher
      class TodayController < BaseController
        # GET /api/v1/butcher/today
        def show
          render json: ::Butcher::Today.call
        end
      end
    end
  end
end
