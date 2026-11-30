module Api
  module V1
    module Butcher
      class ProductsController < BaseController
        # GET /api/v1/butcher/products — whole catalogue with exact stock.
        def index
          products = Product.includes(:bag_formats).order(:sale_type, :category, :name)
          render json: { products: ButcherProductSerializer.new(products).to_h }
        end

        # POST /api/v1/butcher/products
        def create
          render_result Products::Save.call(params: product_params), :created
        end

        # PATCH /api/v1/butcher/products/:id
        def update
          render_result Products::Save.call(product: Product.find(params[:id]), params: product_params), :ok
        end

        private

        def product_params
          params.require(:product).permit(:name, :description, :category, :sale_type, :unit_price_cents, :active,
                                          :alert_threshold, formats: %i[weight_kg price_cents])
        end

        def render_result(result, status)
          return render_error(:unprocessable_content, result.error) unless result.success?

          render json: { product: ButcherProductSerializer.new(result.product).to_h }, status: status
        end
      end
    end
  end
end
