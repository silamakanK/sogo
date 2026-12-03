module Api
  module V1
    module Butcher
      # The shop's details, printed on invoices.
      class ShopsController < BaseController
        # GET /api/v1/butcher/shop
        def show
          render json: { shop: payload(ShopSetting.current) }
        end

        # PATCH /api/v1/butcher/shop { shop: { name, address, phone, siret, vat_number, vat_rate } }
        def update
          shop = ShopSetting.current
          attributes = params.require(:shop).permit(:name, :address, :phone, :siret, :vat_number, :vat_rate)
          attributes[:vat_rate] = attributes[:vat_rate].presence && BigDecimal(attributes[:vat_rate].to_s.tr(",", ".")) if attributes.key?(:vat_rate)
          return render_validation_errors(shop) unless shop.update(attributes)

          render json: { shop: payload(shop) }
        rescue ArgumentError
          render_error(:unprocessable_content, "Taux de TVA invalide")
        end

        private

        def payload(shop)
          { name: shop.name, address: shop.address, phone: shop.phone, siret: shop.siret, vat_number: shop.vat_number,
            vat_rate: shop.vat_rate&.to_s("F"), effective_vat_rate: shop.vat_rate_or_default.to_s("F") }
        end
      end
    end
  end
end
