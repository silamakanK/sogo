module Api
  module V1
    module Butcher
      class CustomersController < BaseController
        limit_rate to: 20, within: 15.minutes, only: :reset_password
        PERMITTED = %i[name phone email address client_type active].freeze

        # GET /api/v1/butcher/customers?q=zinc
        def index
          customers = User.client.includes(:orders).order(:name)
          if params[:q].present?
            term = "%#{User.sanitize_sql_like(params[:q].strip)}%"
            customers = customers.where("name ILIKE :t OR phone ILIKE :t OR email ILIKE :t", t: term)
          end
          render json: { customers: CustomerSerializer.new(customers).to_h }
        end

        # POST /api/v1/butcher/customers — account created for a client who called the shop.
        def create
          customer = User.new(params.require(:customer).permit(*PERMITTED, :password).merge(role: :client))
          return render_validation_errors(customer) unless customer.save

          render json: { customer: CustomerSerializer.new(customer).to_h }, status: :created
        end

        # PATCH /api/v1/butcher/customers/:id
        def update
          customer = User.client.find(params[:id])
          return render_validation_errors(customer) unless customer.update(params.require(:customer).permit(*PERMITTED))

          render json: { customer: CustomerSerializer.new(customer).to_h }
        end

        # POST /api/v1/butcher/customers/:id/reset_password — for a client who forgot his password.
        # Answers the new password once; the butcher passes it on.
        def reset_password
          customer = User.client.find(params[:id])
          render json: { password: Auth::ResetPassword.call(customer) }
        end
      end
    end
  end
end
