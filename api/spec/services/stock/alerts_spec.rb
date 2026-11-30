require "rails_helper"

RSpec.describe Stock::Alerts do
  include ActiveJob::TestHelper

  let(:format) { create(:bag_format, stock_quantity: 5, alert_threshold: 3) }

  it "is scheduled when a validation takes the stock below the threshold" do
    order = stock_order(format: format, quantity: 3)
    expect { Orders::Transition.call(order: order, event: "validate") }
      .to have_enqueued_job(StockAlertJob).with(format.id)
  end

  it "is not scheduled while the stock stays above the threshold" do
    order = stock_order(format: format, quantity: 2)
    expect { Orders::Transition.call(order: order, event: "validate") }.not_to have_enqueued_job(StockAlertJob)
  end

  it "is not repeated once the format is already below the threshold" do
    format.update!(stock_quantity: 2)
    order = stock_order(format: format, quantity: 1)
    expect { Orders::Transition.call(order: order, event: "validate") }.not_to have_enqueued_job(StockAlertJob)
  end

  it "is not scheduled when the validation fails" do
    order = stock_order(format: format, quantity: 3)
    format.update!(stock_quantity: 1)
    expect { Orders::Transition.call(order: order, event: "validate") }.not_to have_enqueued_job(StockAlertJob)
  end
end

RSpec.describe StockAlertJob do
  let(:format) { create(:bag_format, stock_quantity: 1, alert_threshold: 3, product: create(:product, name: "Viande hachée")) }

  it "broadcasts the alert to the butcher" do
    expect { described_class.perform_now(format.id) }
      .to have_broadcasted_to(ButcherChannel::STREAM)
      .with(hash_including(type: "stock_alert", alert: hash_including(message: "Viande hachée 10 kg : plus que 1 sac")))
  end

  it "stays quiet if an arrival refilled the stock meanwhile" do
    format.update!(stock_quantity: 10)
    expect { described_class.perform_now(format.id) }.not_to have_broadcasted_to(ButcherChannel::STREAM)
  end
end
