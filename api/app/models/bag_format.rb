class BagFormat < ApplicationRecord
  WEIGHTS = [ 5, 10, 20 ].freeze

  belongs_to :product
  has_many :stock_movements, dependent: :restrict_with_error
  has_many :order_items, dependent: :restrict_with_error

  validates :weight_kg, inclusion: { in: WEIGHTS }, uniqueness: { scope: :product_id }
  validates :price_cents, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :stock_quantity, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validates :alert_threshold, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validate :product_sold_from_stock

  scope :below_threshold, -> { where("stock_quantity < alert_threshold") }

  def available?
    stock_quantity.positive?
  end

  def below_threshold?
    stock_quantity < alert_threshold
  end

  private

  def product_sold_from_stock
    errors.add(:product, :must_be_stock) if product&.on_order?
  end
end
