module Api
  module V1
    module Butcher
      class DeliveryRoutesController < BaseController
        # GET /api/v1/butcher/delivery_route
        def show
          route = ::Butcher::DeliveryRoute.call
          render json: { maps_url: route[:maps_url], orders: ButcherOrderSerializer.new(route[:orders]).to_h }
        end
      end
    end
  end
end
