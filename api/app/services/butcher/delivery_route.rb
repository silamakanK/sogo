module Butcher
  # Today's deliveries in visiting order, with a Google Maps link through every address.
  class DeliveryRoute
    STATUSES = %w[validated received ready].freeze
    MAPS_MAX_WAYPOINTS = 9 # Google Maps URL limit

    def self.call(day: Date.current) = new(day).call

    def initialize(day)
      @day = day
    end

    def orders
      @orders ||= Order.delivery.where(status: STATUSES)
                       .where("requested_for IS NULL OR requested_for < ?", (@day + 1).in_time_zone.beginning_of_day)
                       .includes(:user, order_items: %i[product bag_format])
                       .order(Arel.sql("requested_for ASC NULLS LAST"), :id)
    end

    def call
      { orders: orders, maps_url: maps_url(orders.select(&:ready?).map(&:delivery_address)) }
    end

    private

    def maps_url(addresses)
      return if addresses.empty?

      origin = User.butcher.first&.address
      stops = addresses.first(MAPS_MAX_WAYPOINTS + 1)
      params = { api: 1, destination: stops.last, travelmode: "driving" }
      params[:origin] = origin if origin.present?
      params[:waypoints] = stops[0...-1].join("|") if stops.size > 1
      "https://www.google.com/maps/dir/?#{params.to_query}"
    end
  end
end
