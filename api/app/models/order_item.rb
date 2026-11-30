class OrderItem < ApplicationRecord
  belongs_to :order
  belongs_to :product
  belongs_to :bag_format, optional: true

  validates :quantity, numericality: { only_integer: true, greater_than: 0 }
  validates :unit_price_cents, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :bag_format, presence: true, if: -> { product&.stock? }
  validate :bag_format_belongs_to_product

  def subtotal_cents
    quantity * unit_price_cents
  end

  private

  def bag_format_belongs_to_product
    return if bag_format.nil? || bag_format.product_id == product_id

    errors.add(:bag_format, :invalid)
  end
end
