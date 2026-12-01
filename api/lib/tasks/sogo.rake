namespace :sogo do
  desc "Create the butcher account from BUTCHER_NAME, BUTCHER_PHONE and BUTCHER_PASSWORD if there is none yet"
  task bootstrap: :environment do
    if User.butcher.exists?
      puts "[sogo:bootstrap] Butcher account already exists"
      next
    end

    phone, password = ENV["BUTCHER_PHONE"].presence, ENV["BUTCHER_PASSWORD"].presence
    unless phone && password
      puts "[sogo:bootstrap] No butcher account yet: set BUTCHER_PHONE and BUTCHER_PASSWORD to create it"
      next
    end

    User.create!(role: :butcher, name: ENV.fetch("BUTCHER_NAME", "Boucher"), phone: phone, password: password)
    puts "[sogo:bootstrap] Butcher account created for #{phone}"
  end
end

namespace :sogo do
  desc "Import the starting catalogue (db/catalogue.yml): products and prices only, stock 0. Existing products are left untouched."
  task catalogue: :environment do
    catalogue = YAML.load_file(Rails.root.join("db/catalogue.yml"))
    created = []

    ActiveRecord::Base.transaction do
      catalogue.fetch("stock").each do |item|
        next if Product.exists?(name: item["name"])

        product = Product.create!(name: item["name"], category: item["category"], description: item["description"], sale_type: :stock)
        item["formats"].each do |weight, format|
          product.bag_formats.create!(weight_kg: weight, price_cents: format["price"], alert_threshold: format["threshold"], stock_quantity: 0)
        end
        created << product.name
      end

      catalogue.fetch("on_order").each do |item|
        next if Product.exists?(name: item["name"])

        Product.create!(name: item["name"], category: "Bête entière", description: item["description"],
                        sale_type: :on_order, unit_price_cents: item["price"])
        created << item["name"]
      end
    end

    puts created.any? ? "[sogo:catalogue] Créés : #{created.join(', ')}" : "[sogo:catalogue] Rien à faire : tous les produits existent déjà"
  end
end
