require "rails_helper"

RSpec.describe "db/seeds.rb" do
  it "loads realistic, valid demo data" do # rubocop:disable RSpec/MultipleExpectations
    expect { load Rails.root.join("db/seeds.rb") }.to output(/Seeds OK/).to_stdout
    expect(User.butcher.count).to eq(1)
    expect(User.restaurant.count).to eq(3)
    expect(User.individual.count).to eq(2)
    expect(Product.on_order.pluck(:name)).to contain_exactly("Agneau entier", "Mouton entier")
    expect(Order.distinct.pluck(:status).size).to be >= 6
    expect(Settlement.sum(:amount_cents)).to be_positive
  end
end
