module Api
  module V1
    module Butcher
      # Fine-grained edits of one format (the Products screen uses /butcher/products).
      class BagFormatsController < BaseController
        # PATCH /api/v1/butcher/bag_formats/:id
        def update
          format = BagFormat.find(params[:id])
          if format.update(params.require(:bag_format).permit(:price_cents, :alert_threshold))
            render json: { bag_format: format.as_json(only: %i[id product_id weight_kg price_cents stock_quantity alert_threshold]) }
          else
            render_validation_errors(format)
          end
        end
      end
    end
  end
end
