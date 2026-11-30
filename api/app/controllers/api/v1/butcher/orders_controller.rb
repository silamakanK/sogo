module Api
  module V1
    module Butcher
      class OrdersController < BaseController
        VIEWS = {
          "a_preparer" => ::Butcher::Today::TO_PREPARE,
          "pretes" => %w[ready],
          "terminees" => Order::FINAL_STATUSES
        }.freeze

        # GET /api/v1/butcher/orders?view=a_preparer|pretes|terminees
        def index
          view = VIEWS.key?(params[:view]) ? params[:view] : "a_preparer"
          orders = Order.where(status: VIEWS[view]).includes(:user, order_items: %i[product bag_format])
          orders = view == "terminees" ? orders.order(updated_at: :desc).limit(50) : orders.order(Arel.sql("requested_for ASC NULLS LAST"), :created_at)
          render json: { view: view, orders: ButcherOrderSerializer.new(orders).to_h }
        end

        # GET /api/v1/butcher/orders/:id
        def show
          render json: { order: ButcherOrderSerializer.new(order).to_h }
        end

        # PATCH /api/v1/butcher/orders/:id/transition { event: "validate" }
        def transition
          result = Orders::Transition.call(order: order, event: params.require(:event))
          return render_error(:unprocessable_content, result.error) unless result.success?

          render json: { order: ButcherOrderSerializer.new(result.order).to_h }
        end

        private

        def order
          @order ||= Order.find(params[:id])
        end
      end
    end
  end
end
