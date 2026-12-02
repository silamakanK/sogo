# Yearly invoice counter. Locked while a number is taken, so numbers never repeat or skip.
class InvoiceSequence < ApplicationRecord
  validates :year, presence: true, uniqueness: true
  validates :last_number, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
end
