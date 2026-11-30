require "rails_helper"

RSpec.describe Butcher::DeliveryRoute do
  before { create(:user, :butcher, address: "12 rue des Halles, Paris") }

  def delivery(status:, at: Time.current.change(hour: 10), address: "1 rue A")
    order = stock_order(status: status, fulfillment: :delivery)
    order.update!(requested_for: at, delivery_address: address)
    order
  end

  it "lists today's deliveries in time order and links every ready address" do
    late = delivery(status: "ready", at: Time.current.change(hour: 14), address: "2 rue B")
    early = delivery(status: "ready", at: Time.current.change(hour: 9), address: "1 rue A")
    preparing = delivery(status: "validated", at: Time.current.change(hour: 11), address: "3 rue C")
    delivery(status: "ready", at: 2.days.from_now)
    stock_order(status: "ready", fulfillment: :pickup)

    route = described_class.call

    expect(route[:orders]).to eq([ early, preparing, late ])
    uri = URI(route[:maps_url])
    query = Rack::Utils.parse_query(uri.query)
    expect(query).to include("origin" => "12 rue des Halles, Paris", "destination" => "2 rue B", "waypoints" => "1 rue A")
  end

  it "has no link when nothing is ready" do
    delivery(status: "validated")
    expect(described_class.call[:maps_url]).to be_nil
  end
end
