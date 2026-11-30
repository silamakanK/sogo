class Order < ApplicationRecord
  STOCK_STATUSES = %w[pending validated refused ready delivered picked_up cancelled].freeze
  ON_ORDER_STATUSES = %w[requested ordered_from_supplier received ready delivered picked_up cancelled].freeze
  STATUSES = (STOCK_STATUSES | ON_ORDER_STATUSES).freeze

  enum :sale_type, { stock: "stock", on_order: "on_order" }, default: :stock, validate: true
  enum :fulfillment, { delivery: "delivery", pickup: "pickup" }, default: :pickup, validate: true

  belongs_to :user
  belongs_to :settlement, optional: true
  has_many :order_items, dependent: :destroy
  has_many :products, through: :order_items
  has_many :stock_movements, dependent: :nullify

  validates :status, presence: true
  validate :status_matches_sale_type
  validates :delivery_address, presence: true, if: :delivery?
  validates :total_cents, numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  scope :recent, -> { order(created_at: :desc) }

  def paid?
    paid_at.present?
  end

  def compute_total
    order_items.sum { |item| item.quantity * item.unit_price_cents }
  end

  private

  def status_matches_sale_type
    allowed = on_order? ? ON_ORDER_STATUSES : STOCK_STATUSES
    errors.add(:status, :inclusion) unless allowed.include?(status)
  end
end
