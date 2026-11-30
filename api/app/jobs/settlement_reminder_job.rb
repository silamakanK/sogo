# Saturday morning (sidekiq-cron): reminds the butcher what the restaurants owe this weekend.
class SettlementReminderJob < ApplicationJob
  queue_as :default

  def perform
    open = Settlement.open.where("amount_cents > 0")
    return if open.none?

    restaurants = open.distinct.count(:user_id)
    total = open.sum(:amount_cents)
    ButcherChannel.notify("settlement_reminder",
                          message: "À encaisser ce week-end : #{restaurants} restaurant#{'s' if restaurants > 1}, " \
                                   "#{ActiveSupport::NumberHelper.number_to_currency(total / 100.0, unit: '€', separator: ',', delimiter: ' ', format: '%n %u')}",
                          restaurants: restaurants, amount_cents: total)
  end
end
