module Voice
  # The shop's current state, written for the assistant (Gemini): what it may refer to by id.
  module Context
    module_function

    def build
      [ catalogue, open_orders, balances ].join("\n\n")
    end

    def catalogue
      lines = Product.active.includes(:bag_formats).order(:name).flat_map do |product|
        if product.on_order?
          [ "- product_id #{product.id} : #{product.name} (bête entière sur commande), #{euros(product.unit_price_cents)}" ]
        else
          product.bag_formats.map do |f|
            "- bag_format_id #{f.id} : #{product.name}, sac de #{f.weight_kg} kg, #{euros(f.price_cents)}, #{f.stock_quantity} sacs en stock"
          end
        end
      end
      "Catalogue :\n#{lines.join("\n")}"
    end

    def open_orders
      orders = Order.open_orders.includes(:user, order_items: %i[product bag_format]).order(:id).limit(60)
      lines = orders.map do |order|
        items = order.order_items.map { |i| "#{i.quantity} × #{i.product.name}#{" #{i.bag_format.weight_kg} kg" if i.bag_format}" }.join(", ")
        "- order_id #{order.id} : #{order.user.name}, #{order.status_label}, #{order.delivery? ? 'livraison' : 'retrait'}, #{items}"
      end
      "Commandes en cours :\n#{lines.presence&.join("\n") || '(aucune)'}"
    end

    def balances
      rows = Settlement.open.where("amount_cents > 0").includes(:user).group_by(&:user)
      lines = rows.map { |user, settlements| "- customer_id #{user.id} : #{user.name} doit #{euros(settlements.sum(&:amount_cents))}" }
      "Restaurants à encaisser :\n#{lines.presence&.join("\n") || '(aucun)'}"
    end

    def euros(cents)
      ActiveSupport::NumberHelper.number_to_currency(cents.to_i / 100.0, unit: "€", separator: ",", delimiter: " ", format: "%n %u")
    end
  end
end
