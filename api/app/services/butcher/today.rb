module Butcher
  # Numbers for the butcher's home screen.
  class Today
    TO_PREPARE = %w[pending validated requested ordered_from_supplier received].freeze
    NEW = %w[pending requested].freeze

    def self.call = new.call

    def call
      ready = Order.where(status: "ready")
      open_settlements = Settlement.open.where("amount_cents > 0")
      {
        to_prepare: { count: Order.where(status: TO_PREPARE).count, new_count: Order.where(status: NEW).count },
        to_deliver: { count: ready.delivery.count, pickup_count: ready.pickup.count },
        to_collect: { count: open_settlements.count, amount_cents: open_settlements.sum(:amount_cents) },
        unread_messages: Message.where(read_at: nil).joins(:sender).merge(User.client).count,
        alerts: StockAlertSerializer.new(BagFormat.below_threshold.includes(:product).order(:stock_quantity)).to_h
      }
    end
  end
end
