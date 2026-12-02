module Invoices
  # Invoice for one delivered or picked-up order.
  class OrderPdf < Document
    def initialize(order)
      @order = order
      @customer = order.user
    end

    def title = "Facture #{@order.invoice_number}"

    def filename = "facture-#{@order.invoice_number}.pdf"

    private

    def title_block
      heading "FACTURE"
      pdf.move_down 6
      label_value "N°", @order.invoice_number
      label_value "Date", date(@order.invoiced_at)
      label_value "Commande", "n° #{@order.id} du #{short_date(@order.created_at)}"
    end

    def content
      party("Facturé à", [ @customer.name, (@customer.restaurant? ? "Restaurant" : nil), address, "Tél. #{phone(@customer.phone)}" ])
      pdf.move_down 18

      rows = [ [ "Désignation", "Qté", "Prix unitaire TTC", "Total TTC" ] ]
      @order.order_items.includes(:product, :bag_format).each do |item|
        name = item.bag_format ? "#{item.product.name} — sac de #{item.bag_format.weight_kg} kg" : item.product.name
        rows << [ name, item.quantity, euros(item.unit_price_cents), euros(item.quantity * item.unit_price_cents) ]
      end
      table rows, widths: [ 0.51, 0.09, 0.2, 0.2 ], align_right: [ 1, 2, 3 ]
      totals vat_lines(@order.total_cents)

      pdf.move_down 18
      note handover
      note payment, color: INK
      [ vat_mention, *business_mentions ].compact.each { |line| note line }
    end

    def address
      @order.delivery? ? @order.delivery_address : @customer.address
    end

    def handover
      when_done = date(@order.invoiced_at)
      @order.delivery? ? "Livrée le #{when_done} au #{@order.delivery_address}." : "Retirée en boutique le #{when_done}."
    end

    def payment
      if @order.paid_at
        "Payée en espèces le #{date(@order.paid_at)}."
      elsif @order.settlement&.paid?
        "Réglée le #{date(@order.settlement.paid_at)} avec le relevé de la semaine du #{date(@order.settlement.week_start)}."
      elsif @order.settlement
        "À régler avec le relevé de la semaine du #{date(@order.settlement.week_start)}."
      else
        "À régler."
      end
    end

    # Mentions required on invoices between professionals (restaurants).
    def business_mentions
      return [] unless @customer.restaurant?

      [ "Pas d'escompte pour paiement anticipé.",
        "En cas de retard de paiement : pénalités au taux de 3 fois l'intérêt légal et indemnité forfaitaire de 40 € pour frais de recouvrement." ]
    end
  end
end
