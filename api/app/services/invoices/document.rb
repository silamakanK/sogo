require "prawn"
require "prawn/table"

# Helvetica covers French; clean() replaces what it cannot print.
Prawn::Fonts::AFM.hide_m17n_warning = true

module Invoices
  # Shared layout for Sogo PDFs: shop header, French dates and amounts, VAT.
  # Uses Prawn's built-in Helvetica (Windows-1252): text is sanitised so a name
  # with characters outside that set prints "?" instead of crashing.
  class Document
    BRAND = "8E2A1C".freeze
    INK = "1E1916".freeze
    MUTED = "5E5249".freeze
    SAND = "F6EFE4".freeze
    MONTHS = %w[janvier février mars avril mai juin juillet août septembre octobre novembre décembre].freeze

    # Edited by the butcher in "Mon compte" (ShopSetting), else the SHOP_* variables.
    def self.shop
      settings = ShopSetting.current
      { name: settings.name_or_default, address: settings.address_or_default, phone: settings.phone_or_default,
        siret: settings.siret_or_default, vat_number: settings.vat_number_or_default }
    end

    # Meat is sold at the reduced French VAT rate (5.5 %); 0 for a business exempt from VAT.
    def self.vat_rate = ShopSetting.current.vat_rate_or_default

    def render = build.render

    private

    def pdf
      @pdf ||= Prawn::Document.new(page_size: "A4", margin: [ 48, 48, 60, 48 ], info: { Title: title, Creator: "Sogo" })
    end

    def build
      pdf.font "Helvetica", size: 10
      pdf.fill_color INK
      header
      content
      footer
      pdf
    end

    def header
      shop = self.class.shop
      top = pdf.cursor
      pdf.fill_color BRAND
      pdf.fill_rounded_rectangle [ 0, top ], 36, 36, 9
      pdf.fill_color "FFFFFF"
      pdf.text_box "S", at: [ 0, top - 8 ], width: 36, align: :center, size: 20, style: :bold
      pdf.fill_color BRAND
      pdf.text_box clean(shop[:name]), at: [ 46, top - 6 ], size: 20, style: :bold, width: 220
      pdf.fill_color MUTED
      lines = [ shop[:address], (shop[:phone] && "Tél. #{shop[:phone]}"), (shop[:siret] && "SIRET #{shop[:siret]}"),
                (shop[:vat_number] && "TVA intracommunautaire #{shop[:vat_number]}") ].compact
      pdf.text_box clean(lines.join("\n")), at: [ 0, top - 44 ], width: 260, size: 9, leading: 2
      pdf.fill_color INK
      pdf.bounding_box([ 300, top ], width: pdf.bounds.width - 300) { title_block }
      pdf.move_cursor_to top - 120
    end

    def footer
      pdf.repeat(:all) do
        pdf.fill_color MUTED
        pdf.text_box clean("#{self.class.shop[:name]} — document généré par Sogo"), at: [ 0, -20 ], width: pdf.bounds.width, size: 8, align: :center
        pdf.fill_color INK
      end
    end

    def heading(text)
      pdf.fill_color BRAND
      pdf.text clean(text), size: 22, style: :bold, align: :right
      pdf.fill_color INK
    end

    def label_value(label, value)
      pdf.text clean("<color rgb='#{MUTED}'>#{label}</color>  #{value}"), inline_format: true, align: :right, size: 10, leading: 2
    end

    def party(title, lines)
      pdf.fill_color MUTED
      pdf.text clean(title.upcase), size: 8, style: :bold, character_spacing: 0.5
      pdf.fill_color INK
      pdf.move_down 4
      pdf.text clean(lines.compact_blank.join("\n")), size: 11, leading: 2
    end

    # widths: share of the page width for each column (they add up to 1).
    def table(rows, widths:, align_right: [])
      column_widths = widths.map { |share| share * pdf.bounds.width }
      pdf.table(rows.map { |row| row.map { |cell| clean(cell.to_s) } }, header: true, column_widths: column_widths) do |t|
        t.cells.borders = [ :bottom ]
        t.cells.border_color = "E2D6C6"
        t.cells.padding = [ 7, 6 ]
        t.row(0).font_style = :bold
        t.row(0).background_color = SAND
        t.row(0).size = 9
        align_right.each { |column| t.column(column).align = :right }
      end
    end

    # rows: [label, value] or [label, value, true] for the bold grand total.
    def totals(rows)
      pdf.move_down 10
      data = rows.map { |label, value, _strong| [ clean(label), clean(value) ] }
      pdf.table(data, position: :right, column_widths: [ 150, 100 ]) do |t|
        t.cells.borders = []
        t.cells.padding = [ 3, 6 ]
        t.column(1).align = :right
        rows.each_with_index do |(_label, _value, strong), index|
          next unless strong

          t.row(index).font_style = :bold
          t.row(index).size = 12
          t.row(index).borders = [ :top ]
          t.row(index).border_color = INK
        end
      end
    end

    def note(text, color: MUTED)
      pdf.fill_color color
      pdf.text clean(text), size: 9, leading: 2
      pdf.fill_color INK
    end

    def vat_lines(total_cents)
      rate = self.class.vat_rate
      return [ [ "Total", euros(total_cents), true ] ] if rate.zero?

      excluded = (total_cents / (1 + (rate / 100))).round
      [ [ "Total HT", euros(excluded) ], [ "TVA #{rate_label(rate)} %", euros(total_cents - excluded) ], [ "Total TTC", euros(total_cents), true ] ]
    end

    def vat_mention
      self.class.vat_rate.zero? ? "TVA non applicable, article 293 B du CGI." : nil
    end

    def rate_label(rate) = rate.to_s("F").sub(/\.0\z/, "").tr(".", ",")

    def euros(cents)
      negative = cents.to_i.negative?
      whole, fraction = cents.to_i.abs.divmod(100)
      "#{'-' if negative}#{whole.to_s.reverse.scan(/\d{1,3}/).join(' ').reverse},#{format('%02d', fraction)} €"
    end

    def date(value) = value && "#{value.day} #{MONTHS[value.month - 1]} #{value.year}"

    def short_date(value) = value&.strftime("%d/%m/%Y")

    def phone(number) = number.to_s.match?(/\A0\d{9}\z/) ? number.scan(/\d{2}/).join(" ") : number.to_s

    def clean(text)
      text.to_s.tr("   ", "   ").tr("’", "'")
          .encode("Windows-1252", invalid: :replace, undef: :replace, replace: "?").encode("UTF-8")
    end
  end
end
