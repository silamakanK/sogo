# The shop's details (one row), edited by the butcher in "Mon compte" and printed on
# invoices. Each blank field falls back on the matching SHOP_* environment variable.
class ShopSetting < ApplicationRecord
  VAT_RATES = [ BigDecimal("5.5"), BigDecimal("0") ].freeze

  validates :siret, format: { with: /\A[\d ]{14,17}\z/, message: "doit contenir 14 chiffres" }, allow_blank: true
  validates :vat_rate, inclusion: { in: VAT_RATES, message: "doit être 5,5 % ou 0 %" }, allow_nil: true

  def self.current = first || new

  def name_or_default = name.presence || ENV["SHOP_NAME"].presence || "Sogo"
  def address_or_default = address.presence || ENV["SHOP_ADDRESS"].presence
  def phone_or_default = phone.presence || ENV["SHOP_PHONE"].presence
  def siret_or_default = siret.presence || ENV["SHOP_SIRET"].presence
  def vat_number_or_default = vat_number.presence || ENV["SHOP_VAT_NUMBER"].presence
  def vat_rate_or_default = vat_rate || BigDecimal(ENV["VAT_RATE"].presence || "5.5")
end
