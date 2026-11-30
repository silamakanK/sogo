class Product < ApplicationRecord
  enum :sale_type, { stock: "stock", on_order: "on_order" }, default: :stock, validate: true

  has_many :bag_formats, -> { order(:weight_kg) }, dependent: :destroy, inverse_of: :product
  has_many :order_items, dependent: :restrict_with_error

  validates :name, presence: true, uniqueness: true
  validates :unit_price_cents, presence: true, numericality: { only_integer: true, greater_than_or_equal_to: 0 },
                               if: :on_order?

  scope :active, -> { where(active: true) }
end
