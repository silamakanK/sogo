module Api
  module V1
    module Butcher
      class SettlementsController < BaseController
        # GET /api/v1/butcher/settlements — what restaurants owe, and what was cashed recently.
        def index
          open = Settlement.open.where("amount_cents > 0").includes(:user, :orders).order(:week_start, :id)
          paid = Settlement.paid.includes(:user, :orders).order(paid_at: :desc).limit(params[:history] ? 100 : 10)
          render json: {
            total_cents: open.sum(&:amount_cents),
            restaurants_count: open.map(&:user_id).uniq.size,
            open: SettlementSerializer.new(open).to_h,
            paid: SettlementSerializer.new(paid).to_h
          }
        end

        # PATCH /api/v1/butcher/settlements/:id/pay — "Encaissé"
        def pay
          result = Settlements::Pay.call(Settlement.find(params[:id]))
          return render_error(:unprocessable_content, result.error) unless result.success?

          render json: { settlement: SettlementSerializer.new(result.settlement).to_h }
        end
      end
    end
  end
end
