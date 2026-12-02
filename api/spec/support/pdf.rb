require "pdf/reader"

module PdfHelpers
  # Text of a rendered PDF, with whitespace squeezed (Prawn spreads table cells).
  def pdf_text(data)
    PDF::Reader.new(StringIO.new(data)).pages.map(&:text).join("\n").gsub(/[ \t]+/, " ")
  end
end

RSpec.configure { |config| config.include PdfHelpers }
