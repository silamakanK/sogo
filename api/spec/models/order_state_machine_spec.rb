require "rails_helper"

RSpec.describe Order do # state machine
  def events_for(order)
    order.aasm.events(permitted: true).map(&:name)
  end

  it "starts stock orders as pending" do
    expect(described_class.new.status).to eq("pending")
  end

  describe "stock orders" do
    it "can be validated, refused or cancelled while pending" do
      expect(events_for(stock_order)).to contain_exactly(:accept, :refuse, :cancel)
    end

    it "follows pending → validated → ready → delivered" do
      order = stock_order(fulfillment: :delivery)
      %i[accept mark_ready deliver].each { |event| order.aasm.fire!(event) }
      expect(order.reload.status).to eq("delivered")
    end

    it "cannot skip validation" do
      expect { stock_order.mark_ready! }.to raise_error(AASM::InvalidTransition)
    end

    it "cannot use on_order steps" do
      expect { stock_order.order_from_supplier! }.to raise_error(AASM::InvalidTransition)
    end

    it "is picked up only when the client comes to the shop" do
      order = stock_order(status: "ready", fulfillment: :delivery)
      expect(order.may_pick_up?).to be(false)
      expect(order.may_deliver?).to be(true)
    end

    it "cannot move once delivered, refused or cancelled" do
      %w[delivered refused cancelled].each do |status|
        expect(events_for(stock_order(status: status, fulfillment: :delivery))).to be_empty
      end
    end
  end

  describe "on_order orders" do
    it "follows requested → ordered_from_supplier → received → ready → picked_up" do
      order = animal_order
      %i[order_from_supplier receive mark_ready pick_up].each { |event| order.aasm.fire!(event) }
      expect(order.reload.status).to eq("picked_up")
    end

    it "cannot be validated or refused like a stock order" do
      order = animal_order
      expect(order.may_accept?).to be(false)
      expect(order.may_refuse?).to be(false)
    end

    it "cannot be ready before the animal is received" do
      expect(animal_order(status: "ordered_from_supplier").may_mark_ready?).to be(false)
    end
  end
end
