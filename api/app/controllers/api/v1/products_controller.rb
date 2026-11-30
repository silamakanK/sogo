module Api
  module V1
    class ProductsController < ApplicationController
      # GET /api/v1/products
      def index
        authorize Product
        products = policy_scope(Product).includes(:bag_formats).order(:sale_type, :category, :name)
        render json: { products: ProductSerializer.new(products).to_h }
      end
    end
  end
end
