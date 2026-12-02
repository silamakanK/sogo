require "rails_helper"

RSpec.describe "Invoices API" do
  let(:client) { create(:user, :restaurant) }
  let(:chops) { create(:bag_format, weight_kg: 10, price_cents: 12_500, stock_quantity: 10) }
  let(:order) do
    create(:order, user: client, status: "ready").tap do |o|
      create(:order_item, order: o, bag_format: chops, quantity: 1)
      o.update!(total_cents: o.compute_total)
    end
  end

  def complete!(record) = Orders::Transition.call(order: record, event: "pick_up")

  describe "GET /api/v1/orders/:id/invoice" do
    it "sends the PDF to the customer" do
      complete!(order)
      get "/api/v1/orders/#{order.id}/invoice", headers: auth_headers(client)

      expect(response).to have_http_status(:ok)
      expect(response.media_type).to eq("application/pdf")
      expect(response.headers["Content-Disposition"]).to include("facture-#{order.reload.invoice_number}.pdf")
      expect(response.body).to start_with("%PDF")
    end

    it "sends it to the butcher too" do
      complete!(order)
      get "/api/v1/orders/#{order.id}/invoice", headers: auth_headers(create(:user, :butcher))
      expect(response).to have_http_status(:ok)
    end

    it "numbers an order completed before invoices existed" do
      order.update_columns(status: "picked_up")
      get "/api/v1/orders/#{order.id}/invoice", headers: auth_headers(client)
      expect(order.reload.invoice_number).to be_present
    end

    it "refuses an order that is not completed yet" do
      get "/api/v1/orders/#{order.id}/invoice", headers: auth_headers(client)
      expect(response).to have_http_status(:forbidden)
    end

    it "hides another customer's order" do
      complete!(order)
      get "/api/v1/orders/#{order.id}/invoice", headers: auth_headers(create(:user))
      expect(response).to have_http_status(:not_found)
    end
  end

  describe "GET /api/v1/settlements/:id/statement" do
    before { complete!(order) }

    let(:settlement) { client.settlements.sole }

    it "sends the weekly statement to the restaurant and the butcher" do
      [ client, create(:user, :butcher) ].each do |user|
        get "/api/v1/settlements/#{settlement.id}/statement", headers: auth_headers(user)
        expect(response).to have_http_status(:ok)
        expect(response.body).to start_with("%PDF")
      end
    end

    it "refuses another restaurant" do
      get "/api/v1/settlements/#{settlement.id}/statement", headers: auth_headers(create(:user, :restaurant))
      expect(response).to have_http_status(:forbidden)
    end
  end
end
