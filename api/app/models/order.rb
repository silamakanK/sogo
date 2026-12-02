class Order < ApplicationRecord
  include AASM

  STOCK_STATUSES = %w[pending validated refused ready delivered picked_up cancelled].freeze
  ON_ORDER_STATUSES = %w[requested ordered_from_supplier received ready delivered picked_up cancelled].freeze
  STATUSES = (STOCK_STATUSES | ON_ORDER_STATUSES).freeze
  STATUS_LABELS = {
    "pending" => "en attente", "validated" => "validée", "refused" => "refusée",
    "requested" => "demandée", "ordered_from_supplier" => "commandée au fournisseur",
    "received" => "reçue du fournisseur", "ready" => "prête", "delivered" => "livrée",
    "picked_up" => "retirée", "cancelled" => "annulée"
  }.freeze
  FINAL_STATUSES = %w[delivered picked_up refused cancelled].freeze
  # Stock orders in these statuses hold bags that left the shelf.
  STOCK_RESERVED_STATUSES = %w[validated ready].freeze

  enum :sale_type, { stock: "stock", on_order: "on_order" }, default: :stock, validate: true
  enum :fulfillment, { delivery: "delivery", pickup: "pickup" }, default: :pickup, validate: true

  belongs_to :user
  belongs_to :settlement, optional: true
  has_many :order_items, dependent: :destroy
  has_many :products, through: :order_items
  has_many :stock_movements, dependent: :nullify

  # Side effects (stock, settlements) live in Orders::Transition; the machine only
  # describes which moves are legal.
  aasm column: :status, whiny_persistence: true, no_direct_assignment: false do
    state :pending, initial: true
    state :requested, :validated, :refused, :ordered_from_supplier, :received,
          :ready, :delivered, :picked_up, :cancelled

    # "validate" is reserved by ActiveRecord, so the event is called accept.
    event :accept do
      transitions from: :pending, to: :validated, guard: :stock?
    end

    event :refuse do
      transitions from: :pending, to: :refused, guard: :stock?
    end

    event :order_from_supplier do
      transitions from: :requested, to: :ordered_from_supplier, guard: :on_order?
    end

    event :receive do
      transitions from: :ordered_from_supplier, to: :received, guard: :on_order?
    end

    event :mark_ready do
      transitions from: :validated, to: :ready, guard: :stock?
      transitions from: :received, to: :ready, guard: :on_order?
    end

    event :deliver do
      transitions from: :ready, to: :delivered, guard: :delivery?
    end

    event :pick_up do
      transitions from: :ready, to: :picked_up, guard: :pickup?
    end

    event :cancel do
      transitions from: %i[pending validated ready requested ordered_from_supplier received], to: :cancelled
    end
  end

  validates :status, presence: true
  validate :status_matches_sale_type
  validates :delivery_address, presence: true, if: :delivery?
  validates :total_cents, numericality: { only_integer: true, greater_than_or_equal_to: 0 }

  scope :recent, -> { order(created_at: :desc) }
  scope :open_orders, -> { where.not(status: FINAL_STATUSES) }

  def status_label
    STATUS_LABELS.fetch(status, status)
  end

  def final?
    FINAL_STATUSES.include?(status)
  end

  # Delivered or picked up: the sale is done and an invoice can be issued.
  def invoiceable?
    delivered? || picked_up?
  end

  def stock_reserved?
    stock? && STOCK_RESERVED_STATUSES.include?(status)
  end

  def bags_count
    order_items.sum(&:quantity)
  end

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
