module Api
  module V1
    class SettlementsController < ApplicationController
      # GET /api/v1/settlements/:id/statement — weekly statement PDF of a restaurant.
      def statement
        settlement = Settlement.includes(:user, orders: :order_items).find(params[:id])
        authorize settlement
        pdf = Invoices::StatementPdf.new(settlement)
        send_data pdf.render, filename: pdf.filename, type: "application/pdf", disposition: "inline"
      end
    end
  end
end
