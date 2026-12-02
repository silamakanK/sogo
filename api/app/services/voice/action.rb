module Voice
  # Checks an action proposed by the assistant against the database, describes it in plain
  # French for the butcher, and runs it once he confirms. Every check runs again at
  # confirmation time, because the shop may have changed in between.
  class Action
    class Invalid < StandardError; end

    attr_reader :data

    def initialize(data)
      @data = data.to_h.stringify_keys
    end

    KNOWN = %w[add_stock set_stock update_price order_transition pay_settlement].freeze

    def type = data["action"]
    def unknown? = !KNOWN.include?(type)
    def arrival? = type == "add_stock"

    # For Voice::Plan: all arrivals of one sentence are recorded as a single stock movement.
    def arrival_item = { bag_format_id: bag_format!.id, quantity: quantity!(1..500) }
    def arrival_result = "Stock mis à jour : #{label(bag_format!.reload)} = #{bags(bag_format!.stock_quantity)}"

    # Two requests of one sentence must not touch the same thing (two prices for one bag…).
    def conflict
      case type
      when "add_stock", "set_stock" then [ "stock:#{data['bag_format_id']}", "Deux demandes pour le stock du même format" ]
      when "update_price" then [ "price:#{data['bag_format_id'] || "p#{data['product_id']}"}", "Deux prix pour le même produit" ]
      when "order_transition" then [ "order:#{data['order_id']}", "Deux demandes pour la commande n° #{data['order_id']}" ]
      when "pay_settlement" then [ "pay:#{data['customer_id']}", "Le même restaurant est encaissé deux fois" ]
      end
    end

    # French sentence shown on the confirmation screen. Raises Invalid.
    def summary
      case type
      when "add_stock"
        format = bag_format!
        n = quantity!(1..500)
        "Ajouter #{bags(n)} de #{label(format)} au stock (#{format.stock_quantity} → #{format.stock_quantity + n})"
      when "set_stock"
        format = bag_format!
        n = quantity!(0..10_000)
        raise Invalid, "Le stock de #{label(format)} est déjà de #{bags(n)}" if n == format.stock_quantity

        "Corriger le stock de #{label(format)} à #{bags(n)} (actuellement #{format.stock_quantity})"
      when "update_price"
        target, old_cents = price_target!
        "Passer le prix de #{target} de #{Context.euros(old_cents)} à #{Context.euros(price_cents!)}"
      when "order_transition"
        order = order!
        "Commande n° #{order.id} (#{order.user.name}) : #{Orders::Transition::EVENT_LABELS.fetch(event!(order))}"
      when "pay_settlement"
        customer, amount = settlement_customer!
        "Marquer #{customer.name} comme encaissé : #{Context.euros(amount)}"
      else
        raise Invalid, data["explanation"].presence || "Je n'ai pas compris"
      end
    end

    # Runs the action with the regular services; returns a French result. Raises Invalid.
    def execute!
      summary # re-validate against the current state
      case type
      when "add_stock"
        check!(Stock::AddArrival.call(items: [ arrival_item ], note: "Arrivage (vocal)").error)
        arrival_result
      when "set_stock"
        result = Stock::Adjust.call(bag_format_id: bag_format!.id, counted: quantity!(0..10_000), note: "Correction (vocal)")
        check!(result.error)
        "Stock corrigé : #{label(result.bag_format)} = #{bags(result.bag_format.stock_quantity)}"
      when "update_price"
        update_price!
      when "order_transition"
        order = order!
        result = Orders::Transition.call(order: order, event: event!(order))
        check!(result.error)
        "Commande n° #{order.id} : #{order.status_label}"
      when "pay_settlement"
        customer, amount = settlement_customer!
        Settlement.open.where(user: customer).where("amount_cents > 0").find_each { |s| check!(Settlements::Pay.call(s).error) }
        "#{customer.name} : #{Context.euros(amount)} encaissés"
      end
    end

    private

    def check!(error)
      raise Invalid, error if error
    end

    def bag_format!
      @bag_format ||= BagFormat.includes(:product).find_by(id: data["bag_format_id"]).tap do |format|
        raise Invalid, "Je n'ai pas trouvé ce format de sac" unless format&.product&.active?
      end
    end

    def quantity!(range)
      n = data["quantity"]
      raise Invalid, "Nombre de sacs manquant ou invalide" unless n.is_a?(Integer) && range.cover?(n)

      n
    end

    def price_cents!
      euros = data["price_euros"]
      raise Invalid, "Prix manquant ou invalide" unless euros.is_a?(Numeric) && euros.positive? && euros < 100_000

      (euros * 100).round
    end

    def price_target!
      if data["bag_format_id"]
        format = bag_format!
        [ "#{label(format)}", format.price_cents ]
      else
        product = Product.on_order.active.find_by(id: data["product_id"])
        raise Invalid, "Je n'ai pas trouvé ce produit" unless product

        [ "#{product.name}", product.unit_price_cents ]
      end
    end

    def update_price!
      cents = price_cents!
      if data["bag_format_id"]
        format = bag_format!
        format.update!(price_cents: cents)
        "Nouveau prix : #{label(format)} à #{Context.euros(cents)}"
      else
        product = Product.on_order.active.find(data["product_id"])
        product.update!(unit_price_cents: cents)
        "Nouveau prix : #{product.name} à #{Context.euros(cents)}"
      end
    end

    def order!
      @order ||= Order.includes(:user).find_by(id: data["order_id"]).tap do |order|
        raise Invalid, "Je n'ai pas trouvé la commande n° #{data['order_id']}" unless order
      end
    end

    def event!(order)
      event = data["event"].to_s
      unless Orders::Transition.available_events(order).include?(event)
        raise Invalid, "Impossible : la commande n° #{order.id} est #{order.status_label}"
      end

      event
    end

    def settlement_customer!
      customer = User.restaurant.find_by(id: data["customer_id"])
      raise Invalid, "Je n'ai pas trouvé ce restaurant" unless customer

      amount = Settlement.open.where(user: customer).sum(:amount_cents)
      raise Invalid, "#{customer.name} ne doit rien" unless amount.positive?

      [ customer, amount ]
    end

    def label(format) = "#{format.product.name} #{format.weight_kg} kg"

    def bags(n) = "#{n} sac#{'s' if n > 1}"
  end
end
