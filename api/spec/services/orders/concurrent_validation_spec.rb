require "rails_helper"

# Real threads and connections: transactional tests would hide the row locks.
RSpec.describe Orders::Transition do # concurrent validations
  self.use_transactional_tests = false

  after do
    connection = ActiveRecord::Base.connection
    connection.truncate_tables(*(connection.tables - %w[schema_migrations ar_internal_metadata]))
  end

  it "never sells more bags than in stock" do
    format = create(:bag_format, stock_quantity: 5)
    orders = Array.new(4) { stock_order(format: format, quantity: 2) }

    results = orders.map do |order|
      Thread.new do
        ActiveRecord::Base.connection_pool.with_connection do
          described_class.call(order: Order.find(order.id), event: "validate")
        end
      end
    end.map(&:value)

    expect(results.count(&:success?)).to eq(2)
    expect(format.reload.stock_quantity).to eq(1)
    expect(format.stock_movements.sum(:quantity)).to eq(-4)
  end
end
