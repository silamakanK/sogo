module Settlements
  # Adds a delivered restaurant order to that restaurant's open settlement.
  # Normally the current week; if the butcher already cashed this week (a Sunday
  # delivery after "Encaissé"), the order goes to next week's settlement.
  class AddOrder
    def self.call(order, at: Time.current)
      week_start = Settlement.week_start_for(at)
      settlement = locked_settlement(order.user_id, week_start)
      settlement = locked_settlement(order.user_id, week_start + 1.week) if settlement.paid?

      settlement.update!(amount_cents: settlement.amount_cents + order.total_cents)
      order.settlement = settlement
      settlement
    end

    def self.locked_settlement(user_id, week_start)
      attrs = { user_id: user_id, week_start: week_start }
      Settlement.lock.find_by(attrs) || Settlement.transaction(requires_new: true) { Settlement.create!(attrs) }
    rescue ActiveRecord::RecordNotUnique
      # Another delivery created it at the same time: use that one.
      Settlement.lock.find_by!(attrs)
    end
    private_class_method :locked_settlement
  end
end
