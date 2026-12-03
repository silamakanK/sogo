module Api
  module V1
    # The shop's public details, without signing in: legal notice, terms of sale and "forgot password".
    class ShopsController < ApplicationController
      skip_before_action :authenticate_user!
      skip_after_action :verify_authorized

      # GET /api/v1/shop
      def show
        shop = ShopSetting.current
        render json: { shop: { name: shop.name_or_default, address: shop.address_or_default, phone: shop.phone_or_default,
                               siret: shop.siret_or_default, vat_number: shop.vat_number_or_default } }
      end
    end
  end
end
