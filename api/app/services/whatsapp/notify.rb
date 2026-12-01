module Whatsapp
  # Decides who gets a WhatsApp message and enqueues it (only users who opted in).
  module Notify
    # Status changes worth a message to the client.
    CLIENT_STATUSES = %w[validated refused ordered_from_supplier ready cancelled].freeze

    module_function

    def order_status(order)
      return unless CLIENT_STATUSES.include?(order.status) && order.user.whatsapp_opt_in?

      enqueue(order.user, "order_status", [ order.user.name, order.id, order.status_label ])
    end

    def new_order(order)
      butchers.each { |b| enqueue(b, "new_order", [ order.id, order.user.name, Voice::Context.euros(order.total_cents) ]) }
    end

    def stock_alert(message)
      butchers.each { |b| enqueue(b, "stock_alert", [ message ]) }
    end

    def butchers = User.butcher.active.where(whatsapp_opt_in: true)

    def enqueue(user, kind, params)
      return unless Client.configured?

      ActiveRecord.after_all_transactions_commit { WhatsappNotificationJob.perform_later(user.id, kind, params.map(&:to_s)) }
    end
  end
end
