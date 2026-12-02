require "rails_helper"

RSpec.describe Butcher::Stats do
  let(:now) { Time.zone.local(2026, 12, 10, 12) }
  let(:chops) { create(:bag_format, product: create(:product, name: "Côtes d'agneau"), weight_kg: 10, price_cents: 12_500) }
  let(:lamb) { create(:product, :on_order, name: "Agneau entier", unit_price_cents: 22_000) }
  let(:zinc) { create(:user, :restaurant, name: "Le Petit Zinc") }
  let(:awa) { create(:user, name: "Awa") }

  def completed(user:, at:, bags: 0, animals: 0)
    order = create(:order, user: user, status: "picked_up", sale_type: animals.positive? ? :on_order : :stock, invoiced_at: at)
    create(:order_item, order: order, bag_format: chops, quantity: bags) if bags.positive?
    create(:order_item, order: order, bag_format: nil, product: lamb, quantity: animals, unit_price_cents: 22_000) if animals.positive?
    order.update!(total_cents: order.compute_total)
    order
  end

  before do
    completed(user: zinc, at: now - 2.days, bags: 2)               # 250 €
    completed(user: zinc, at: now - 1.day, bags: 1)                # 125 €
    completed(user: awa, at: now - 1.day, animals: 1)              # 220 €
    completed(user: awa, at: now - 1.month, bags: 4)               # last month: 500 €
    create(:order, user: awa, status: "validated", total_cents: 99_900) # not completed
  end

  it "sums the completed orders of the month and compares with the month before" do # rubocop:disable RSpec/MultipleExpectations
    stats = described_class.call(period: "month", now: now)

    expect(stats).to include(revenue_cents: 59_500, previous_revenue_cents: 50_000, orders_count: 3,
                             average_basket_cents: 19_833, bags_sold: 3, whole_animals: 1)
    expect(stats[:from]).to eq(Date.new(2026, 12, 1))
    expect(stats[:by_client_type]).to eq("restaurant" => { revenue_cents: 37_500, orders_count: 2 },
                                         "individual" => { revenue_cents: 22_000, orders_count: 1 })
    expect(stats[:series].size).to eq(31)
    expect(stats[:series].find { |day| day[:date] == Date.new(2026, 12, 9) }[:revenue_cents]).to eq(34_500)
    expect(stats[:top_products].first).to eq(name: "Côtes d'agneau", quantity: 3, revenue_cents: 37_500)
    expect(stats[:top_customers].map { |c| c[:name] }).to eq([ "Le Petit Zinc", "Awa" ])
  end

  it "groups a year by month" do
    stats = described_class.call(period: "year", now: now)
    expect(stats[:series].size).to eq(12)
    expect(stats[:series].last[:revenue_cents]).to eq(59_500)
    expect(stats[:series][10][:revenue_cents]).to eq(50_000)
  end

  it "covers Monday to Sunday for a week" do
    stats = described_class.call(period: "week", now: now)
    expect([ stats[:from], stats[:to] ]).to eq([ Date.new(2026, 12, 7), Date.new(2026, 12, 13) ])
    expect(stats[:revenue_cents]).to eq(59_500)
  end

  it "falls back on the month for an unknown period" do
    expect(described_class.call(period: "decade", now: now)[:period]).to eq("month")
  end
end
