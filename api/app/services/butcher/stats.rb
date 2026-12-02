module Butcher
  # Sales figures for the butcher's statistics screen: completed orders
  # (delivered or picked up) over the current week, month or year, compared
  # with the same span just before.
  class Stats
    PERIODS = %w[week month year].freeze
    COMPLETED = %w[delivered picked_up].freeze

    def self.call(period: "month", now: Time.current) = new(period, now).call

    def initialize(period, now)
      @period = PERIODS.include?(period.to_s) ? period.to_s : "month"
      @now = now
    end

    def call
      orders = completed_in(range).includes(:user, order_items: :product).to_a
      revenue = orders.sum(&:total_cents)
      items = orders.flat_map(&:order_items)
      {
        period: @period,
        from: range.begin.to_date,
        to: range.end.to_date,
        revenue_cents: revenue,
        previous_revenue_cents: completed_in(previous_range).sum(:total_cents),
        orders_count: orders.size,
        average_basket_cents: orders.empty? ? 0 : (revenue / orders.size.to_f).round,
        bags_sold: items.select(&:bag_format_id).sum(&:quantity),
        whole_animals: items.reject(&:bag_format_id).sum(&:quantity),
        cancelled_count: Order.where(status: %w[cancelled refused]).where(updated_at: range).count,
        unpaid_cents: Settlement.open.sum(:amount_cents),
        by_client_type: by_client_type(orders),
        series: series(orders),
        top_products: top(items) { |item| item.product.name },
        top_customers: top_customers(orders)
      }
    end

    private

    def range
      @range ||= case @period
      when "week" then @now.beginning_of_week(:monday)..@now.end_of_week(:monday)
      when "year" then @now.beginning_of_year..@now.end_of_year
      else @now.beginning_of_month..@now.end_of_month
      end
    end

    def previous_range
      case @period
      when "week" then (range.begin - 1.week)..(range.end - 1.week)
      when "year" then (range.begin - 1.year)..(range.begin - 1.year).end_of_year
      else (range.begin - 1.month)..(range.begin - 1.month).end_of_month
      end
    end

    # Orders completed before invoices existed have no invoiced_at: fall back on their last update.
    def completed_in(span)
      Order.where(status: COMPLETED).where("COALESCE(orders.invoiced_at, orders.updated_at) BETWEEN ? AND ?", span.begin, span.end)
    end

    def completed_at(order) = (order.invoiced_at || order.updated_at).in_time_zone

    def by_client_type(orders)
      %w[restaurant individual].index_with do |type|
        group = orders.select { |order| order.user.client_type == type }
        { revenue_cents: group.sum(&:total_cents), orders_count: group.size }
      end
    end

    # One bar per day (week, month) or per month (year).
    def series(orders)
      if @period == "year"
        totals = orders.group_by { |order| completed_at(order).month }.transform_values { |group| group.sum(&:total_cents) }
        (1..12).map { |month| { label: month.to_s, date: Date.new(range.begin.year, month, 1), revenue_cents: totals.fetch(month, 0) } }
      else
        totals = orders.group_by { |order| completed_at(order).to_date }.transform_values { |group| group.sum(&:total_cents) }
        (range.begin.to_date..range.end.to_date).map { |day| { label: day.day.to_s, date: day, revenue_cents: totals.fetch(day, 0) } }
      end
    end

    def top(items, limit: 5)
      items.group_by { |item| yield(item) }.map do |name, group|
        { name: name, quantity: group.sum(&:quantity), revenue_cents: group.sum { |item| item.quantity * item.unit_price_cents } }
      end.sort_by { |row| -row[:revenue_cents] }.first(limit)
    end

    def top_customers(orders, limit: 5)
      orders.group_by(&:user).map do |user, group|
        { id: user.id, name: user.name, client_type: user.client_type, orders_count: group.size, revenue_cents: group.sum(&:total_cents) }
      end.sort_by { |row| -row[:revenue_cents] }.first(limit)
    end
  end
end
