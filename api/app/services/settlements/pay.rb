module Settlements
  # "Encaissé": the restaurant paid its weekly balance in cash.
  class Pay
    Result = Struct.new(:settlement, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(settlement)
      Settlement.transaction do
        settlement.lock!
        return Result.new(settlement: settlement, error: "Ce solde est déjà encaissé") if settlement.paid?

        now = Time.current
        settlement.update!(status: :paid, paid_at: now)
        settlement.orders.where(paid_at: nil).update_all(paid_at: now, updated_at: now)
      end
      Result.new(settlement: settlement)
    end
  end
end
