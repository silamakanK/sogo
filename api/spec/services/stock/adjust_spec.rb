require "rails_helper"

RSpec.describe Stock::Adjust do
  include ActiveJob::TestHelper

  let(:format) { create(:bag_format, stock_quantity: 5, alert_threshold: 3) }

  it "sets the counted quantity and records the difference" do
    result = described_class.call(bag_format_id: format.id, counted: 4)
    expect(result).to be_success
    expect(format.reload.stock_quantity).to eq(4)
    expect(format.stock_movements.adjustment.sole.quantity).to eq(-1)
  end

  it "can raise the stock too" do
    described_class.call(bag_format_id: format.id, counted: 9)
    expect(format.stock_movements.sole.quantity).to eq(4)
  end

  it "rejects a negative count or no change" do
    expect(described_class.call(bag_format_id: format.id, counted: -1).error).to eq("Nombre de sacs invalide")
    expect(described_class.call(bag_format_id: format.id, counted: 5).error).to include("déjà de 5")
  end

  it "alerts when the correction crosses the threshold" do
    expect { described_class.call(bag_format_id: format.id, counted: 2) }.to have_enqueued_job(StockAlertJob).with(format.id)
  end
end
