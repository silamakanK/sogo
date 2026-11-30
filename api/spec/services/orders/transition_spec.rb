require "rails_helper"

RSpec.describe Orders::Transition do
  let(:format) { create(:bag_format, stock_quantity: 5, price_cents: 10_000) }

  def transition(order, event)
    described_class.call(order: order, event: event)
  end

  describe "validate" do
    it "takes the bags out of stock and records a sale movement" do
      order = stock_order(format: format, quantity: 3)
      result = transition(order, "validate")

      expect(result).to be_success
      expect(order.reload.status).to eq("validated")
      expect(format.reload.stock_quantity).to eq(2)
      expect(format.stock_movements.sale.sole).to have_attributes(quantity: -3, order_id: order.id)
    end

    it "refuses when the stock is insufficient and changes nothing" do
      order = stock_order(format: format, quantity: 3)
      format.update!(stock_quantity: 2)

      result = transition(order, "validate")

      expect(result.error).to include("Stock insuffisant")
      expect(order.reload.status).to eq("pending")
      expect(format.reload.stock_quantity).to eq(2)
      expect(StockMovement.count).to eq(0)
    end

    it "is all-or-nothing across lines" do
      other = create(:bag_format, stock_quantity: 0)
      order = stock_order(format: format, quantity: 1)
      order.order_items.create!(product: other.product, bag_format: other, quantity: 1, unit_price_cents: 100)

      expect(transition(order, "validate")).not_to be_success
      expect(format.reload.stock_quantity).to eq(5)
    end
  end

  describe "cancel" do
    it "puts the bags of a validated order back in stock" do
      order = stock_order(format: format, quantity: 3)
      transition(order, "validate")
      transition(order, "cancel")

      expect(order.reload.status).to eq("cancelled")
      expect(format.reload.stock_quantity).to eq(5)
      expect(format.stock_movements.cancel.sole.quantity).to eq(3)
    end

    it "puts the bags of a ready order back in stock" do
      order = stock_order(format: format, quantity: 2)
      %w[validate mark_ready cancel].each { |event| transition(order, event) }
      expect(format.reload.stock_quantity).to eq(5)
    end

    it "does not touch the stock for a pending order" do
      order = stock_order(format: format, quantity: 2)
      transition(order, "cancel")
      expect(format.reload.stock_quantity).to eq(5)
      expect(StockMovement.count).to eq(0)
    end

    it "is impossible once delivered" do
      order = stock_order(format: format, status: "delivered", fulfillment: :delivery)
      expect(transition(order, "cancel").error).to include("Action impossible")
    end
  end

  describe "payment on handover" do
    it "marks an individual's order as paid in cash" do
      order = stock_order(user: create(:user, client_type: :individual), format: format, status: "ready")
      transition(order, "pick_up")
      expect(order.reload.paid_at).to be_present
      expect(order.settlement).to be_nil
    end

    it "adds a restaurant's delivery to its settlement of the week" do
      restaurant = create(:user, :restaurant)
      first = stock_order(user: restaurant, format: format, quantity: 1, status: "ready", fulfillment: :delivery)
      second = stock_order(user: restaurant, format: format, quantity: 2, status: "ready", fulfillment: :delivery)

      transition(first, "deliver")
      transition(second, "deliver")

      settlement = Settlement.sole
      expect(settlement).to have_attributes(user: restaurant, status: "open", amount_cents: 30_000,
                                            week_start: Date.current.beginning_of_week)
      expect(settlement.orders).to contain_exactly(first, second)
      expect(first.reload.paid_at).to be_nil
    end

    it "uses next week's settlement when this week is already cashed" do
      restaurant = create(:user, :restaurant)
      create(:settlement, user: restaurant, status: :paid, paid_at: Time.current, amount_cents: 5_000)
      order = stock_order(user: restaurant, format: format, quantity: 1, status: "ready", fulfillment: :delivery)

      transition(order, "deliver")

      expect(order.reload.settlement.week_start).to eq(Date.current.beginning_of_week + 1.week)
    end
  end

  describe "forbidden moves" do
    it "rejects an unknown event" do
      expect(transition(stock_order, "teleport").error).to eq("Action inconnue : teleport")
    end

    it "rejects delivering an order that was never validated" do
      order = stock_order(fulfillment: :delivery)
      expect(transition(order, "deliver").error).to include("Action impossible")
      expect(order.reload.status).to eq("pending")
    end

    it "rejects delivering a pickup order" do
      order = stock_order(format: format, status: "ready")
      expect(transition(order, "deliver")).not_to be_success
    end
  end

  it "runs the whole on_order workflow without touching stock" do
    order = animal_order(user: create(:user, client_type: :individual))
    %w[order_from_supplier receive mark_ready pick_up].each do |event|
      expect(transition(order, event)).to be_success
    end
    expect(order.reload).to have_attributes(status: "picked_up", paid_at: be_present)
    expect(StockMovement.count).to eq(0)
  end
end
