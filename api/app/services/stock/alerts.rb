module Stock
  # Call after changing stock quantities: schedules an alert for every format that
  # just crossed its threshold (it was above, it is now below), once the transaction commits.
  module Alerts
    module_function

    def crossed!(format, previous_quantity)
      was_ok = previous_quantity >= format.alert_threshold
      return unless was_ok && format.below_threshold?

      ActiveRecord.after_all_transactions_commit { StockAlertJob.perform_later(format.id) }
    end
  end
end
