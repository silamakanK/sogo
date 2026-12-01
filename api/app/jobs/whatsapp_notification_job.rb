# Sends one WhatsApp template message. Retried by Sidekiq on network/API errors.
class WhatsappNotificationJob < ApplicationJob
  queue_as :default
  retry_on Whatsapp::Client::Error, wait: :polynomially_longer, attempts: 5

  TEMPLATES = {
    "order_status" => -> { ENV.fetch("WHATSAPP_TEMPLATE_ORDER_STATUS", "sogo_statut_commande") },
    "new_order" => -> { ENV.fetch("WHATSAPP_TEMPLATE_NEW_ORDER", "sogo_nouvelle_commande") },
    "stock_alert" => -> { ENV.fetch("WHATSAPP_TEMPLATE_STOCK_ALERT", "sogo_alerte_stock") }
  }.freeze

  def perform(user_id, kind, params)
    user = User.active.find_by(id: user_id)
    return unless user&.whatsapp_opt_in? && Whatsapp::Client.configured?

    Whatsapp::Client.new.send_template(to: user.phone, template: TEMPLATES.fetch(kind).call, params: params)
  end
end
