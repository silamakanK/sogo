module Api
  module V1
    class OrdersController < ApplicationController
      limit_rate to: 20, within: 10.minutes, only: %i[create reorder], message: "Beaucoup de commandes d'un coup, patientez quelques minutes"

      # GET /api/v1/orders
      def index
        authorize Order
        orders = policy_scope(Order).includes(order_items: %i[product bag_format]).recent.limit(100)
        render json: { orders: OrderSerializer.new(orders).to_h }
      end

      # GET /api/v1/orders/:id
      def show
        order = policy_scope(Order).find(params[:id])
        authorize order
        render json: { order: OrderSerializer.new(order).to_h }
      end

      # POST /api/v1/orders
      def create
        authorize Order
        result = Orders::Create.call(user: current_user, **order_params)
        render_result(result)
      end

      # POST /api/v1/orders/:id/reorder
      def reorder
        order = policy_scope(Order).find(params[:id])
        authorize order
        render_result(Orders::Reorder.call(order: order, requested_for: params[:requested_for]))
      end

      # GET /api/v1/orders/:id/invoice — PDF, for the customer and the butcher, once delivered or picked up.
      def invoice
        order = policy_scope(Order).find(params[:id])
        authorize order
        Invoices::Number.assign!(order)
        pdf = Invoices::OrderPdf.new(order.reload)
        send_data pdf.render, filename: pdf.filename, type: "application/pdf", disposition: "inline"
      end

      private

      def order_params
        permitted = params.require(:order).permit(:fulfillment, :delivery_address, :requested_for, :note,
                                                  items: %i[bag_format_id product_id quantity])
        {
          items: permitted[:items] || [],
          fulfillment: permitted[:fulfillment],
          delivery_address: permitted[:delivery_address],
          requested_for: permitted[:requested_for],
          note: permitted[:note]
        }
      end

      def render_result(result)
        return render_error(:unprocessable_content, result.error) unless result.success?

        render json: { orders: OrderSerializer.new(result.orders).to_h }, status: :created
      end
    end
  end
end
