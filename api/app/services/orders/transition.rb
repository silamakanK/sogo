module Orders
  # Moves an order through its workflow and applies the business side effects:
  # - validate: takes the bags out of stock (row locks, no overselling)
  # - cancel: puts reserved bags back in stock
  # - deliver / pick_up: individuals pay cash on the spot, restaurants add the
  #   amount to their weekly settlement
  class Transition
    # Labels for the butcher's buttons.
    EVENT_LABELS = {
      "validate" => "Valider",
      "refuse" => "Refuser",
      "order_from_supplier" => "Commandée au fournisseur",
      "receive" => "Reçue du fournisseur",
      "mark_ready" => "Prête",
      "deliver" => "Livrée",
      "pick_up" => "Retirée",
      "cancel" => "Annuler"
    }.freeze

    # API event name => AASM event ("validate" is reserved by ActiveRecord).
    EVENTS = {
      "validate" => :accept,
      "refuse" => :refuse,
      "order_from_supplier" => :order_from_supplier,
      "receive" => :receive,
      "mark_ready" => :mark_ready,
      "deliver" => :deliver,
      "pick_up" => :pick_up,
      "cancel" => :cancel
    }.freeze

    class Error < StandardError; end

    Result = Struct.new(:order, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(...) = new(...).call

    # API names of the events the butcher can fire now, in workflow order.
    def self.available_events(order)
      permitted = order.aasm.events(permitted: true).map(&:name)
      EVENTS.select { |_name, aasm_event| permitted.include?(aasm_event) }.keys
    end

    def initialize(order:, event:)
      @order = order
      @event_name = event.to_s
      @event = EVENTS[@event_name]
    end

    def call
      raise Error, "Action inconnue : #{@event_name}" unless @event

      Order.transaction do
        @order.lock!
        raise Error, "Action impossible : la commande est #{@order.status_label}" unless @order.aasm.may_fire_event?(@event)

        apply_side_effects!
        @order.aasm.fire!(@event)
        Invoices::Number.assign!(@order) if @order.invoiceable?
      end
      ButcherChannel.notify("order_updated", order_id: @order.id, status: @order.status)
      OrdersChannel.notify(@order.user, "order_updated", order_id: @order.id, status: @order.status,
                                                         message: "Commande n° #{@order.id} : #{@order.status_label}")
      Whatsapp::Notify.order_status(@order)
      Result.new(order: @order)
    rescue Error => e
      @order.reload
      Result.new(order: @order, error: e.message)
    end

    private

    def apply_side_effects!
      case @event
      when :accept then take_from_stock!
      when :cancel then put_back_in_stock! if @order.stock_reserved?
      when :deliver, :pick_up then collect_payment!
      end
    end

    def take_from_stock!
      quantities = @order.order_items.group(:bag_format_id).sum(:quantity)
      # Lock in a stable order to avoid deadlocks between concurrent validations.
      BagFormat.lock.includes(:product).where(id: quantities.keys).order(:id).each do |format|
        wanted = quantities[format.id]
        if format.stock_quantity < wanted
          raise Error, "Stock insuffisant : #{format.product.name} #{format.weight_kg} kg " \
                       "(#{format.stock_quantity} en stock, #{wanted} demandé(s))"
        end

        previous = format.stock_quantity
        format.update!(stock_quantity: previous - wanted)
        format.stock_movements.create!(kind: :sale, quantity: -wanted, order: @order)
        Stock::Alerts.crossed!(format, previous)
      end
    end

    def put_back_in_stock!
      quantities = @order.order_items.group(:bag_format_id).sum(:quantity)
      BagFormat.lock.where(id: quantities.keys).order(:id).each do |format|
        format.update!(stock_quantity: format.stock_quantity + quantities[format.id])
        format.stock_movements.create!(kind: :cancel, quantity: quantities[format.id], order: @order,
                                       note: "Annulation commande n° #{@order.id}")
      end
    end

    def collect_payment!
      if @order.user.restaurant?
        Settlements::AddOrder.call(@order)
      else
        @order.paid_at = Time.current
      end
    end
  end
end
