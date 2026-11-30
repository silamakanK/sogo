class StockMovement < ApplicationRecord
  enum :kind, { arrival: "arrival", sale: "sale", cancel: "cancel", adjustment: "adjustment" }, validate: true

  belongs_to :bag_format
  belongs_to :order, optional: true

  validates :quantity, numericality: { only_integer: true, other_than: 0 }
end
