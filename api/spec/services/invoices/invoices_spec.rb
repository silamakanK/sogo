require "rails_helper"

RSpec.describe "Invoices" do # rubocop:disable RSpec/DescribeClass
  let(:chops) { create(:bag_format, product: create(:product, name: "Côtes d'agneau"), weight_kg: 10, price_cents: 12_500, stock_quantity: 10) }

  def ready_order(user: create(:user), fulfillment: :pickup, quantity: 2)
    attrs = fulfillment == :delivery ? { fulfillment: :delivery, delivery_address: "8 rue Oberkampf, 75011 Paris" } : { fulfillment: :pickup }
    order = create(:order, user: user, status: "ready", **attrs)
    create(:order_item, order: order, bag_format: chops, quantity: quantity)
    order.update!(total_cents: order.compute_total)
    order
  end

  describe Invoices::Number do
    it "numbers completed orders continuously, per year" do
      travel_to Time.zone.local(2026, 12, 30, 10) do
        a, b = ready_order, ready_order
        Orders::Transition.call(order: a, event: "pick_up")
        Orders::Transition.call(order: b, event: "pick_up")
        expect([ a.reload.invoice_number, b.reload.invoice_number ]).to eq(%w[2026-000001 2026-000002])
      end
      travel_to Time.zone.local(2027, 1, 2, 10) do
        c = ready_order
        Orders::Transition.call(order: c, event: "pick_up")
        expect(c.reload.invoice_number).to eq("2027-000001")
      end
    end

    it "gives a number only once, and only to completed orders" do
      order = ready_order
      expect { described_class.assign!(order) }.to raise_error(ArgumentError)

      Orders::Transition.call(order: order, event: "pick_up")
      number = order.reload.invoice_number
      expect(described_class.assign!(order)).to eq(number)
      expect(InvoiceSequence.sole.last_number).to eq(1)
    end
  end

  describe Invoices::OrderPdf do
    it "prints the shop, the customer, the lines and the VAT for an individual paid in cash" do
      order = ready_order(user: create(:user, name: "Awa Traoré"), fulfillment: :delivery)
      Orders::Transition.call(order: order, event: "deliver")

      text = with_env("SHOP_NAME" => "Boucherie Diallo", "SHOP_SIRET" => "123 456 789 00012") { pdf_text(described_class.new(order.reload).render) }

      expect(text).to include("FACTURE", order.invoice_number, "Boucherie Diallo", "SIRET 123 456 789 00012", "Awa Traoré")
      expect(text).to include("Côtes d'agneau — sac de 10 kg", "125,00 €", "250,00 €")
      expect(text).to include("Total HT", "236,97 €", "TVA 5,5 %", "13,03 €", "Total TTC")
      expect(text).to include("Livrée le", "Payée en espèces le")
      expect(text).not_to include("indemnité forfaitaire")
    end

    it "adds the business mentions and the weekly settlement for a restaurant" do
      order = ready_order(user: create(:user, :restaurant, name: "Le Petit Zinc"))
      Orders::Transition.call(order: order, event: "pick_up")

      text = pdf_text(described_class.new(order.reload).render)

      expect(text).to include("Le Petit Zinc", "Restaurant", "À régler avec le relevé de la semaine du")
      expect(text).to include("indemnité forfaitaire de 40 €")
    end

    it "says VAT does not apply when VAT_RATE is 0" do
      order = ready_order
      Orders::Transition.call(order: order, event: "pick_up")
      text = with_env("VAT_RATE" => "0") { pdf_text(described_class.new(order.reload).render) }
      expect(text).to include("TVA non applicable, article 293 B du CGI")
      expect(text).not_to include("Total HT")
    end

    it "does not crash on characters Helvetica cannot print" do
      order = ready_order(user: create(:user, name: "Ахмед 李"))
      Orders::Transition.call(order: order, event: "pick_up")
      expect(pdf_text(described_class.new(order.reload).render)).to include("FACTURE")
    end
  end

  describe Invoices::StatementPdf do
    it "lists the week's orders with their invoice numbers and the total" do
      restaurant = create(:user, :restaurant, name: "Le Petit Zinc")
      orders = Array.new(2) { ready_order(user: restaurant) }
      orders.each { |order| Orders::Transition.call(order: order, event: "pick_up") }
      settlement = restaurant.settlements.sole

      text = pdf_text(described_class.new(settlement).render)

      expect(text).to include("RELEVÉ", "Le Petit Zinc", orders.first.reload.invoice_number, orders.last.reload.invoice_number)
      expect(text).to include("500,00 €", "à régler")
    end
  end
end
