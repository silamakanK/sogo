class Settlement < ApplicationRecord
  enum :status, { open: "open", paid: "paid" }, default: :open, validate: true

  belongs_to :user
  has_many :orders, dependent: :nullify

  validates :week_start, presence: true, uniqueness: { scope: :user_id }
  validates :amount_cents, numericality: { only_integer: true, greater_than_or_equal_to: 0 }
  validate :user_is_restaurant

  def self.week_start_for(time)
    time.to_date.beginning_of_week(:monday)
  end

  private

  def user_is_restaurant
    errors.add(:user, :must_be_restaurant) unless user&.restaurant?
  end
end
