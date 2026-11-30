module Products
  # Creates or updates a product with its bag formats, from the butcher's simple form:
  # one price per format (blank = no such format) and one alert threshold for all formats.
  class Save
    Result = Struct.new(:product, :error, keyword_init: true) do
      def success? = error.nil?
    end

    class Invalid < StandardError; end

    ATTRIBUTES = %i[name description category active].freeze

    def self.call(...) = new(...).call

    def initialize(params:, product: nil)
      @product = product || Product.new
      @params = params.to_h.deep_symbolize_keys
    end

    def call
      Product.transaction do
        assign_attributes
        @product.save!
        save_formats! if @product.stock?
      end
      Result.new(product: @product.reload)
    rescue Invalid => e
      Result.new(product: @product, error: e.message)
    rescue ActiveRecord::RecordInvalid => e
      Result.new(product: @product, error: e.record.errors.full_messages.to_sentence)
    end

    private

    def assign_attributes
      @product.assign_attributes(@params.slice(*ATTRIBUTES))
      if @product.new_record?
        @product.sale_type = @params[:sale_type].presence || "stock"
      elsif @params.key?(:sale_type) && @params[:sale_type].to_s != @product.sale_type
        raise Invalid, "On ne peut pas changer un produit au sac en produit sur commande (créez-en un nouveau)"
      end
      @product.unit_price_cents = @params[:unit_price_cents] if @params.key?(:unit_price_cents)
    end

    def save_formats!
      formats = Array(@params[:formats])
      threshold = @params[:alert_threshold]

      formats.each do |entry|
        weight = entry[:weight_kg].to_i
        format = @product.bag_formats.find_or_initialize_by(weight_kg: weight)
        if entry[:price_cents].blank?
          remove_format!(format) if format.persisted?
          next
        end
        format.price_cents = entry[:price_cents]
        format.save!
      end

      raise Invalid, "Indiquez le prix d'au moins un format de sac" if @product.bag_formats.reload.none?

      @product.bag_formats.update_all(alert_threshold: Integer(threshold), updated_at: Time.current) if threshold.present?
    rescue ArgumentError, TypeError
      raise Invalid, "Seuil d'alerte invalide"
    end

    def remove_format!(format)
      raise Invalid, "Le sac de #{format.weight_kg} kg a déjà été commandé : gardez un prix" if format.order_items.exists?
      raise Invalid, "Il reste #{format.stock_quantity} sac(s) de #{format.weight_kg} kg en stock" if format.stock_quantity.positive?

      format.stock_movements.delete_all
      format.destroy!
    end
  end
end
