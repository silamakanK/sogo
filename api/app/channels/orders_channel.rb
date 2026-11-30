# Live updates for one client: order statuses and new messages from the butcher.
class OrdersChannel < ApplicationCable::Channel
  def self.notify(user, type, payload = {})
    broadcast_to(user, { type: type, **payload })
  rescue StandardError => e
    Rails.logger.warn("[OrdersChannel] #{type} not broadcast: #{e.class}: #{e.message}")
  end

  def subscribed
    current_user.client? ? stream_for(current_user) : reject
  end
end
