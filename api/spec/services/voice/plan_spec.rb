require "rails_helper"

RSpec.describe Voice::Plan do
  let(:chops) { create(:bag_format, product: create(:product, name: "Côtes d'agneau"), weight_kg: 10, stock_quantity: 3, price_cents: 12_500) }
  let(:mince) { create(:bag_format, product: create(:product, name: "Viande hachée"), weight_kg: 5, stock_quantity: 1, price_cents: 4_500) }

  def plan(*actions, explanation: "Compris") = described_class.new("actions" => actions, "explanation" => explanation)
  def arrival(format, quantity) = { "action" => "add_stock", "bag_format_id" => format.id, "quantity" => quantity }

  it "takes several bag formats in one sentence, then records them as one arrival" do # rubocop:disable RSpec/MultipleExpectations
    p = plan(arrival(chops, 5), arrival(mince, 3))

    expect(p.summary_lines).to eq([ "Ajouter 5 sacs de Côtes d'agneau 10 kg au stock (3 → 8)",
                                    "Ajouter 3 sacs de Viande hachée 5 kg au stock (1 → 4)" ])
    expect(p.execute!.lines(chomp: true)).to eq([ "Stock mis à jour : Côtes d'agneau 10 kg = 8 sacs", "Stock mis à jour : Viande hachée 5 kg = 4 sacs" ])
    expect([ chops.reload.stock_quantity, mince.reload.stock_quantity ]).to eq([ 8, 4 ])
    expect(StockMovement.arrival.count).to eq(2)
    expect(StockMovement.arrival.pluck(:note).uniq).to eq([ "Arrivage (vocal)" ])
  end

  it "adds up two arrivals of the same format" do
    expect(plan(arrival(chops, 2), arrival(chops, 3)).summary_lines).to eq([ "Ajouter 5 sacs de Côtes d'agneau 10 kg au stock (3 → 8)" ])
  end

  it "mixes kinds of requests: arrival, price, order" do
    order = create(:order, status: "pending")
    create(:order_item, order: order, bag_format: chops, quantity: 1)
    p = plan(arrival(mince, 2), { "action" => "update_price", "bag_format_id" => chops.id, "price_euros" => 130 },
             { "action" => "order_transition", "order_id" => order.id, "event" => "validate" })

    expect(p.summary_lines.size).to eq(3)
    p.execute!
    expect([ mince.reload.stock_quantity, chops.reload.price_cents, order.reload.status ]).to eq([ 3, 13_000, "validated" ])
  end

  it "names the request that is wrong and runs nothing" do
    p = plan(arrival(chops, 5), { "action" => "order_transition", "order_id" => 9999, "event" => "validate" })
    expect { p.summary_lines }.to raise_error(Voice::Action::Invalid, "Demande 2 : Je n'ai pas trouvé la commande n° 9999")
    expect(chops.reload.stock_quantity).to eq(3)
  end

  it "refuses two different requests on the same thing" do
    p = plan({ "action" => "update_price", "bag_format_id" => chops.id, "price_euros" => 130 },
             { "action" => "update_price", "bag_format_id" => chops.id, "price_euros" => 140 })
    expect { p.summary }.to raise_error(Voice::Action::Invalid, "Deux prix pour le même produit")
  end

  it "asks the question when one part is ambiguous" do
    p = plan(arrival(chops, 5), { "action" => "unknown" }, explanation: "Quel format pour le haché : 5, 10 ou 20 kg ?")
    expect { p.summary }.to raise_error(Voice::Action::Invalid, "Quel format pour le haché : 5, 10 ou 20 kg ?")
  end

  it "says what was done when a later request fails at confirmation" do
    order = create(:order, status: "pending")
    p = plan(arrival(chops, 1), { "action" => "order_transition", "order_id" => order.id, "event" => "validate" })
    p.summary_lines
    allow(Orders::Transition).to receive(:call).and_return(Orders::Transition::Result.new(order: order, error: "Stock insuffisant"))

    expect { p.execute! }.to raise_error(Voice::Action::Invalid, "Fait : Stock mis à jour : Côtes d'agneau 10 kg = 4 sacs\nPas fait : Stock insuffisant")
  end

  it "still reads a command saved with a single action" do
    expect(described_class.new(arrival(chops, 1)).summary).to eq("Ajouter 1 sac de Côtes d'agneau 10 kg au stock (3 → 4)")
  end
end
