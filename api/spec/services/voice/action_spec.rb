require "rails_helper"

RSpec.describe Voice::Action do
  let(:chops) { create(:bag_format, product: create(:product, name: "Côtes d'agneau"), weight_kg: 10, stock_quantity: 3, price_cents: 12_500) }

  def action(data) = described_class.new(data)

  describe "add_stock" do
    it "describes then adds the bags" do
      a = action("action" => "add_stock", "bag_format_id" => chops.id, "quantity" => 10)
      expect(a.summary).to eq("Ajouter 10 sacs de Côtes d'agneau 10 kg au stock (3 → 13)")
      expect(a.execute!).to eq("Stock mis à jour : Côtes d'agneau 10 kg = 13 sacs")
      expect(chops.stock_movements.arrival.sole.note).to eq("Arrivage (vocal)")
    end

    it "refuses an invented id or a silly quantity" do
      expect { action("action" => "add_stock", "bag_format_id" => 999, "quantity" => 1).summary }.to raise_error(described_class::Invalid, /format/)
      expect { action("action" => "add_stock", "bag_format_id" => chops.id, "quantity" => 0).summary }.to raise_error(described_class::Invalid)
      expect { action("action" => "add_stock", "bag_format_id" => chops.id, "quantity" => "10").summary }.to raise_error(described_class::Invalid)
    end
  end

  it "corrects the stock after a count" do
    a = action("action" => "set_stock", "bag_format_id" => chops.id, "quantity" => 1)
    expect(a.summary).to eq("Corriger le stock de Côtes d'agneau 10 kg à 1 sac (actuellement 3)")
    a.execute!
    expect(chops.reload.stock_quantity).to eq(1)
  end

  it "changes a bag price and a whole animal price" do
    a = action("action" => "update_price", "bag_format_id" => chops.id, "price_euros" => 130)
    expect(a.summary).to eq("Passer le prix de Côtes d'agneau 10 kg de 125,00 € à 130,00 €")
    a.execute!
    expect(chops.reload.price_cents).to eq(13_000)

    lamb = create(:product, :on_order, name: "Agneau entier", unit_price_cents: 22_000)
    action("action" => "update_price", "product_id" => lamb.id, "price_euros" => 235.5).execute!
    expect(lamb.reload.unit_price_cents).to eq(23_550)
  end

  it "moves an order only when the workflow allows it" do
    order = stock_order(user: create(:user, name: "Le Petit Zinc"), format: chops, quantity: 2)
    a = action("action" => "order_transition", "order_id" => order.id, "event" => "validate")
    expect(a.summary).to eq("Commande n° #{order.id} (Le Petit Zinc) : Valider")
    expect(a.execute!).to eq("Commande n° #{order.id} : validée")
    expect(chops.reload.stock_quantity).to eq(1)

    expect { action("action" => "order_transition", "order_id" => order.id, "event" => "deliver").summary }
      .to raise_error(described_class::Invalid, "Impossible : la commande n° #{order.id} est validée")
  end

  it "re-checks at confirmation time" do
    order = stock_order(format: chops, quantity: 2)
    a = action("action" => "order_transition", "order_id" => order.id, "event" => "validate")
    a.summary
    Orders::Transition.call(order: order, event: "refuse")
    expect { a.execute! }.to raise_error(described_class::Invalid, /refusée/)
  end

  it "cashes a restaurant's open balances" do
    zinc = create(:user, :restaurant, name: "Le Petit Zinc")
    create(:settlement, user: zinc, amount_cents: 29_500)
    a = action("action" => "pay_settlement", "customer_id" => zinc.id)
    expect(a.summary).to eq("Marquer Le Petit Zinc comme encaissé : 295,00 €")
    a.execute!
    expect(Settlement.sole).to be_paid
    expect { a.summary }.to raise_error(described_class::Invalid, "Le Petit Zinc ne doit rien")
  end

  it "passes on Claude's explanation when it did not understand" do
    expect { action("action" => "unknown", "explanation" => "Quel format : 5, 10 ou 20 kg ?").summary }
      .to raise_error(described_class::Invalid, "Quel format : 5, 10 ou 20 kg ?")
  end
end
