module Api
  module V1
    module Butcher
      class StatsController < BaseController
        # GET /api/v1/butcher/stats?period=week|month|year
        def show
          render json: ::Butcher::Stats.call(period: params[:period])
        end
      end
    end
  end
end
