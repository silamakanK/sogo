# Realistic demo data for Sogo. Idempotent: safe to run several times.
# All demo accounts use the password below (development only).
DEMO_PASSWORD = "sogo1234".freeze

# db:prepare runs this file on a fresh database: skip quietly in production.
if Rails.env.production?
  puts "Demo seeds skipped in production"
  return
end

ActiveRecord::Base.transaction do
  def upsert_user(phone:, **attrs)
    User.find_or_initialize_by(phone: phone).tap do |user|
      user.assign_attributes(attrs.merge(password: DEMO_PASSWORD))
      user.save!
    end
  end

  butcher = upsert_user(phone: "0600000000", name: "Moussa Diallo", email: "boucher@sogo.test",
                        role: :butcher, address: "12 rue des Halles, 75001 Paris")

  restaurants = [
    { phone: "0611111111", name: "Le Petit Zinc", email: "zinc@sogo.test", address: "8 rue Oberkampf, 75011 Paris" },
    { phone: "0622222222", name: "Chez Fatou", email: "fatou@sogo.test", address: "41 boulevard de Belleville, 75020 Paris" },
    { phone: "0633333333", name: "La Grillade d'Or", email: "grillade@sogo.test", address: "3 rue de Clignancourt, 75018 Paris" }
  ].map { |attrs| upsert_user(**attrs, role: :client, client_type: :restaurant) }

  individuals = [
    { phone: "0644444444", name: "Awa Traoré", email: "awa@sogo.test", address: "15 rue de la Roquette, 75011 Paris" },
    { phone: "0655555555", name: "Karim Benali", email: nil, address: "27 avenue Jean Jaurès, 75019 Paris" }
  ].map { |attrs| upsert_user(**attrs, role: :client, client_type: :individual) }

  stock_products = {
    "Côtes d'agneau" => { category: "Agneau", description: "Côtes premières, parées.",
                          formats: { 5 => [ 6_500, 8, 3 ], 10 => [ 12_500, 5, 2 ], 20 => [ 24_000, 1, 2 ] } },
    "Gigot d'agneau" => { category: "Agneau", description: "Gigots entiers avec os.",
                          formats: { 5 => [ 7_000, 6, 2 ], 10 => [ 13_500, 3, 2 ], 20 => [ 26_000, 0, 1 ] } },
    "Viande hachée de bœuf" => { category: "Bœuf", description: "Haché frais 15 % MG.",
                                 formats: { 5 => [ 4_500, 12, 4 ], 10 => [ 8_500, 7, 3 ], 20 => [ 16_000, 2, 2 ] } },
    "Épaule d'agneau" => { category: "Agneau", description: "Épaules désossées.",
                           formats: { 5 => [ 6_000, 4, 2 ], 10 => [ 11_500, 2, 2 ] } },
    "Poulet fermier découpé" => { category: "Volaille", description: "Cuisses et hauts de cuisse.",
                                  formats: { 5 => [ 3_500, 10, 3 ], 10 => [ 6_500, 6, 2 ], 20 => [ 12_000, 3, 1 ] } }
  }

  stock_products.each do |name, data|
    product = Product.find_or_initialize_by(name: name)
    product.update!(category: data[:category], description: data[:description], sale_type: :stock, active: true)
    data[:formats].each do |weight, (price, stock, threshold)|
      format = product.bag_formats.find_or_initialize_by(weight_kg: weight)
      format.update!(price_cents: price, stock_quantity: stock, alert_threshold: threshold)
    end
  end

  {
    "Agneau entier" => [ 22_000, "Agneau entier, environ 18 kg, découpe à la demande." ],
    "Mouton entier" => [ 30_000, "Mouton entier, environ 25 kg, découpe à la demande." ]
  }.each do |name, (price, description)|
    Product.find_or_initialize_by(name: name)
           .update!(category: "Bête entière", description: description, sale_type: :on_order,
                    unit_price_cents: price, active: true)
  end

  # Demo orders: only created once.
  if Order.none?
    fmt = ->(product, kg) { Product.find_by!(name: product).bag_formats.find_by!(weight_kg: kg) }
    today = Time.zone.today

    build_order = lambda do |user, status:, lines:, fulfillment: :delivery, day: today, sale_type: :stock, paid: false|
      order = user.orders.new(status: status, sale_type: sale_type, fulfillment: fulfillment,
                              delivery_address: (user.address if fulfillment == :delivery),
                              requested_for: day.in_time_zone.change(hour: 10))
      lines.each do |line, qty|
        if line.is_a?(BagFormat)
          order.order_items.build(product: line.product, bag_format: line, quantity: qty, unit_price_cents: line.price_cents)
        else
          order.order_items.build(product: line, quantity: qty, unit_price_cents: line.unit_price_cents)
        end
      end
      order.total_cents = order.compute_total

      if %w[delivered picked_up].include?(status)
        if user.restaurant?
          week = Settlement.week_start_for(day)
          settlement = Settlement.find_or_create_by!(user: user, week_start: week)
          order.settlement = settlement
          settlement.update!(amount_cents: settlement.amount_cents + order.total_cents)
        else
          order.paid_at = day.in_time_zone.change(hour: 11)
        end
      end
      order.paid_at ||= Time.current if paid
      order.save!

      if order.stock? && %w[validated ready delivered picked_up].include?(status)
        order.order_items.each do |item|
          StockMovement.create!(bag_format: item.bag_format, order: order, kind: :sale, quantity: -item.quantity)
        end
      end
      order
    end

    zinc, fatou, grillade = restaurants
    awa, karim = individuals

    build_order.call(zinc, status: "pending", lines: [ [ fmt.call("Côtes d'agneau", 10), 2 ], [ fmt.call("Viande hachée de bœuf", 5), 1 ] ])
    build_order.call(awa, status: "pending", fulfillment: :pickup, lines: [ [ fmt.call("Poulet fermier découpé", 5), 1 ] ])
    build_order.call(fatou, status: "validated", lines: [ [ fmt.call("Gigot d'agneau", 10), 1 ] ])
    build_order.call(grillade, status: "ready", lines: [ [ fmt.call("Viande hachée de bœuf", 20), 1 ], [ fmt.call("Côtes d'agneau", 5), 2 ] ])
    build_order.call(karim, status: "ready", fulfillment: :pickup, lines: [ [ fmt.call("Épaule d'agneau", 5), 1 ] ])
    build_order.call(zinc, status: "delivered", day: today - 2, lines: [ [ fmt.call("Côtes d'agneau", 10), 1 ] ])
    build_order.call(fatou, status: "delivered", day: today - 1, lines: [ [ fmt.call("Viande hachée de bœuf", 10), 2 ] ])
    build_order.call(awa, status: "picked_up", fulfillment: :pickup, day: today - 3, lines: [ [ fmt.call("Gigot d'agneau", 5), 1 ] ])
    build_order.call(karim, status: "refused", fulfillment: :pickup, lines: [ [ fmt.call("Gigot d'agneau", 20), 1 ] ])
    build_order.call(grillade, status: "requested", sale_type: :on_order, lines: [ [ Product.find_by!(name: "Mouton entier"), 1 ] ])
    build_order.call(awa, status: "ordered_from_supplier", sale_type: :on_order, fulfillment: :pickup,
                          day: today + 3, lines: [ [ Product.find_by!(name: "Agneau entier"), 1 ] ])

    # Initial arrivals so every format has a traceable history.
    BagFormat.find_each do |format|
      sold = -format.stock_movements.sale.sum(:quantity)
      StockMovement.create!(bag_format: format, kind: :arrival, quantity: format.stock_quantity + sold,
                            note: "Stock initial") if (format.stock_quantity + sold).positive?
    end

    Conversation.find_or_create_by!(client: zinc, butcher: butcher).tap do |conv|
      conv.messages.create!(sender: zinc, body: "Bonjour, vous aurez des côtes jeudi ?")
      conv.messages.create!(sender: butcher, body: "Oui, arrivage mercredi soir. Je vous en garde 2 sacs de 10 kg.")
    end
  end
end

puts "Seeds OK: #{User.count} utilisateurs, #{Product.count} produits, #{BagFormat.count} formats, #{Order.count} commandes"
