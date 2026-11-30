module Api
  module V1
    module Butcher
      class StockMovementsController < BaseController
        wrap_parameters false
        # POST /api/v1/butcher/stock_movements
        #   arrival:    { kind: "arrival", items: [{ bag_format_id, quantity }], note? }
        #   correction: { kind: "adjustment", bag_format_id, counted, note? }
        def create
          case params.require(:kind)
          when "arrival" then create_arrival
          when "adjustment" then create_adjustment
          else render_error(:unprocessable_content, "Type de mouvement inconnu")
          end
        end

        private

        def create_arrival
          items = params.permit(:kind, :note, items: %i[bag_format_id quantity])[:items] || []
          result = Stock::AddArrival.call(items: items, note: params[:note])
          return render_error(:unprocessable_content, result.error) unless result.success?

          render json: { bags: result.movements.sum(&:quantity), movements: result.movements.size }, status: :created
        end

        def create_adjustment
          result = Stock::Adjust.call(bag_format_id: params.require(:bag_format_id), counted: params[:counted], note: params[:note])
          return render_error(:unprocessable_content, result.error) unless result.success?

          render json: { bag_format_id: result.bag_format.id, stock_quantity: result.bag_format.stock_quantity,
                         delta: result.movement.quantity }, status: :created
        end
      end
    end
  end
end
