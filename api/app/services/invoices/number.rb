module Invoices
  # Gives a completed order its invoice number ("2026-000042"), once.
  # Called when the order is delivered or picked up, inside the same transaction,
  # and lazily for orders completed before invoices existed.
  module Number
    module_function

    def assign!(order)
      return order.invoice_number if order.invoice_number.present?
      raise ArgumentError, "Commande non terminée" unless order.invoiceable?

      Order.transaction do
        order.lock!
        next order.invoice_number if order.invoice_number.present?

        now = Time.current
        InvoiceSequence.insert_all([ { year: now.year, last_number: 0, created_at: now, updated_at: now } ], unique_by: :year)
        sequence = InvoiceSequence.lock.find_by!(year: now.year)
        sequence.increment!(:last_number)
        order.update!(invoice_number: format("%<year>d-%<number>06d", year: now.year, number: sequence.last_number), invoiced_at: now)
        order.invoice_number
      end
    end
  end
end
