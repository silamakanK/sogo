require "rails_helper"

RSpec.describe Stock::AddArrival do
  let(:chops) { create(:bag_format, stock_quantity: 2) }
  let(:leg) { create(:bag_format, stock_quantity: 0) }

  it "adds the bags and records one arrival movement per format" do
    result = described_class.call(items: [ { bag_format_id: chops.id, quantity: 3 }, { bag_format_id: leg.id, quantity: 5 },
                                           { bag_format_id: chops.id, quantity: 1 } ])

    expect(result).to be_success
    expect(chops.reload.stock_quantity).to eq(6)
    expect(leg.reload.stock_quantity).to eq(5)
    expect(StockMovement.arrival.pluck(:bag_format_id, :quantity)).to contain_exactly([ chops.id, 4 ], [ leg.id, 5 ])
  end

  it "rejects empty arrivals, bad quantities and unknown formats without changing anything" do
    expect(described_class.call(items: []).error).to eq("Indiquez au moins un sac reçu")
    expect(described_class.call(items: [ { bag_format_id: chops.id, quantity: 0 } ]).error).to eq("Nombre de sacs invalide")
    expect(described_class.call(items: [ { bag_format_id: chops.id, quantity: 1 }, { bag_format_id: 0, quantity: 1 } ]).error)
      .to eq("Format introuvable")
    expect(chops.reload.stock_quantity).to eq(2)
  end
end
