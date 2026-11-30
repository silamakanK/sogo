# Live feed for the butcher screen: new orders, status changes and stock alerts.
class ButcherChannel < ApplicationCable::Channel
  STREAM = "butcher".freeze

  # A notification must never break an order or a stock update.
  def self.notify(type, payload = {})
    ActionCable.server.broadcast(STREAM, { type: type, **payload })
  rescue StandardError => e
    Rails.logger.warn("[ButcherChannel] #{type} not broadcast: #{e.class}: #{e.message}")
  end

  def subscribed
    current_user.butcher? ? stream_from(STREAM) : reject
  end
end
