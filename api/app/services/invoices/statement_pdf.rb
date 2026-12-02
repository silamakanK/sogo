module Invoices
  # Weekly statement for a restaurant: the orders added to one settlement.
  class StatementPdf < Document
    def initialize(settlement)
      @settlement = settlement
      @customer = settlement.user
    end

    def title = "Relevé #{@customer.name} semaine du #{short_date(@settlement.week_start)}"

    def filename = "releve-#{@settlement.week_start.iso8601}-#{@customer.name.parameterize}.pdf"

    private

    def title_block
      heading "RELEVÉ"
      pdf.move_down 6
      label_value "Semaine", "du #{short_date(@settlement.week_start)} au #{short_date(@settlement.week_start + 6)}"
      label_value "Statut", @settlement.paid? ? "réglé le #{short_date(@settlement.paid_at)}" : "à régler"
    end

    def content
      party("Restaurant", [ @customer.name, @customer.address, "Tél. #{phone(@customer.phone)}" ])
      pdf.move_down 18

      orders = @settlement.orders.includes(:order_items).sort_by { |order| order.invoiced_at || order.updated_at }
      rows = [ [ "Date", "Commande", "Facture", "Sacs", "Montant TTC" ] ]
      orders.each do |order|
        rows << [ short_date(order.invoiced_at || order.updated_at), "n° #{order.id}", order.invoice_number || "—", order.bags_count, euros(order.total_cents) ]
      end
      rows << [ "Aucune commande", "", "", "", "" ] if orders.empty?
      table rows, widths: [ 0.16, 0.18, 0.24, 0.12, 0.3 ], align_right: [ 3, 4 ]
      totals vat_lines(@settlement.amount_cents)

      pdf.move_down 18
      note(@settlement.paid? ? "Réglé en espèces le #{date(@settlement.paid_at)}. Merci !" : "Montant à régler en espèces à la fin de la semaine.", color: INK)
      note "Le détail de chaque commande figure sur sa facture."
      [ vat_mention ].compact.each { |line| note line }
    end
  end
end
