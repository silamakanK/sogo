module Orders
  # Turns a client's cart into one order per sale type (bags from stock and whole
  # animals follow different workflows). Prices are copied onto each line so the
  # history never changes when the butcher updates the catalogue.
  class Create
    MAX_QUANTITY = 50

    Result = Struct.new(:orders, :error, keyword_init: true) do
      def success? = error.nil?
    end

    class Invalid < StandardError; end

    def self.call(...) = new(...).call

    # Same checks as a real order, nothing saved: returns the French error or nil.
    def self.check(...) = new(...).check

    def check
      check_user!
      build_lines
      parse_requested_for
      nil
    rescue Invalid => e
      e.message
    end

    # items: [{ bag_format_id:, quantity: }] for bags, [{ product_id:, quantity: }] for whole animals.
    def initialize(user:, items:, fulfillment:, delivery_address: nil, requested_for: nil, note: nil)
      @user = user
      @items = Array(items).map { |item| item.to_h.symbolize_keys }
      @fulfillment = fulfillment.to_s
      @delivery_address = delivery_address.presence || user.address
      @requested_for = requested_for
      @note = note.presence
    end

    def call
      check_user!
      lines = build_lines
      requested_for = parse_requested_for

      orders = Order.transaction do
        lines.group_by { |line| line[:product].sale_type }.map do |sale_type, group|
          create_order(sale_type, group, requested_for)
        end
      end
      orders.each do |order|
        ButcherChannel.notify("new_order", order_id: order.id)
        Whatsapp::Notify.new_order(order)
      end
      Result.new(orders: orders)
    rescue Invalid, ActiveRecord::RecordInvalid => e
      Result.new(orders: [], error: e.is_a?(ActiveRecord::RecordInvalid) ? e.record.errors.full_messages.to_sentence : e.message)
    end

    private

    def check_user!
      raise Invalid, "Seuls les clients peuvent commander" unless @user&.client? && @user.active?
      raise Invalid, "Choisissez livraison ou retrait" unless Order.fulfillments.key?(@fulfillment)
      raise Invalid, "Adresse de livraison obligatoire" if @fulfillment == "delivery" && @delivery_address.blank?
    end

    def build_lines
      raise Invalid, "Votre panier est vide" if @items.empty?

      merged = @items.each_with_object(Hash.new(0)) do |item, acc|
        quantity = Integer(item[:quantity], exception: false)
        raise Invalid, "Quantité invalide" unless quantity&.between?(1, MAX_QUANTITY)

        key = item[:bag_format_id].present? ? [ :bag_format, item[:bag_format_id].to_i ] : [ :product, item[:product_id].to_i ]
        acc[key] += quantity
      end

      merged.map { |(kind, id), quantity| kind == :bag_format ? bag_line(id, quantity) : animal_line(id, quantity) }
    end

    def bag_line(id, quantity)
      format = BagFormat.includes(:product).find_by(id: id)
      raise Invalid, "Ce format n'existe plus" unless format&.product&.active? && format.product.stock?

      label = "#{format.product.name} #{format.weight_kg} kg"
      raise Invalid, "#{label} est indisponible" if format.stock_quantity.zero?
      if quantity > format.stock_quantity
        raise Invalid, "Plus que #{format.stock_quantity} sac(s) de #{label}"
      end

      { product: format.product, bag_format: format, quantity: quantity, unit_price_cents: format.price_cents }
    end

    def animal_line(id, quantity)
      product = Product.find_by(id: id)
      raise Invalid, "Ce produit n'existe plus" unless product&.active? && product.on_order?

      { product: product, bag_format: nil, quantity: quantity, unit_price_cents: product.unit_price_cents }
    end

    def parse_requested_for
      return if @requested_for.blank?

      time = Time.zone.parse(@requested_for.to_s)
      raise Invalid, "Date souhaitée invalide" unless time
      raise Invalid, "La date souhaitée est déjà passée" if time < Time.current

      time
    rescue ArgumentError
      raise Invalid, "Date souhaitée invalide"
    end

    def create_order(sale_type, lines, requested_for)
      order = @user.orders.new(
        sale_type: sale_type,
        status: sale_type == "on_order" ? "requested" : "pending",
        fulfillment: @fulfillment,
        delivery_address: (@delivery_address if @fulfillment == "delivery"),
        requested_for: requested_for,
        note: @note
      )
      lines.each { |line| order.order_items.build(line) }
      order.total_cents = order.compute_total
      order.save!
      order
    end
  end
end
