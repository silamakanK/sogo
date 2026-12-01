# Warns the butcher when a bag format drops below its alert threshold.
class StockAlertJob < ApplicationJob
  queue_as :default

  def perform(bag_format_id)
    format = BagFormat.includes(:product).find_by(id: bag_format_id)
    return unless format&.below_threshold?

    alert = StockAlertSerializer.new(format).to_h
    ButcherChannel.notify("stock_alert", alert: alert)
    Whatsapp::Notify.stock_alert(alert["message"] || alert[:message])
  end
end
