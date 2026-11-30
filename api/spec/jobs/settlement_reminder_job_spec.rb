require "rails_helper"

RSpec.describe SettlementReminderJob do
  it "reminds the butcher how much the restaurants owe" do
    create(:settlement, amount_cents: 30_000)
    create(:settlement, amount_cents: 12_550)
    expect { described_class.perform_now }.to have_broadcasted_to("butcher")
      .with(hash_including(type: "settlement_reminder", restaurants: 2, amount_cents: 42_550,
                           message: "À encaisser ce week-end : 2 restaurants, 425,50 €"))
  end

  it "stays quiet when nothing is due" do
    expect { described_class.perform_now }.not_to have_broadcasted_to("butcher")
  end

  it "is scheduled every Saturday morning" do
    schedule = YAML.load_file(Rails.root.join("config/schedule.yml"))
    expect(schedule.dig("settlement_reminder", "cron")).to eq("0 8 * * 6 Europe/Paris")
    expect(schedule.dig("settlement_reminder", "class").constantize).to eq(described_class)
  end
end
