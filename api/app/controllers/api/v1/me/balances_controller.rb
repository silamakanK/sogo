module Api
  module V1
    module Me
      class BalancesController < ApplicationController
        # GET /api/v1/me/balance — a restaurant's unpaid deliveries, settled in cash at the weekend.
        def show
          authorize :balance, :show?
          open = current_user.settlements.open.includes(orders: { order_items: %i[product bag_format] }).order(:week_start)
          render json: {
            amount_cents: open.sum(&:amount_cents),
            week_start: Settlement.week_start_for(Time.current),
            settlements: open.map do |settlement|
              { id: settlement.id, week_start: settlement.week_start, amount_cents: settlement.amount_cents,
                orders: OrderSerializer.new(settlement.orders.sort_by(&:updated_at)).to_h }
            end
          }
        end
      end
    end
  end
end
