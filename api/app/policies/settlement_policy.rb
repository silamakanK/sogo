class SettlementPolicy < ApplicationPolicy
  # The weekly statement: the butcher, or the restaurant it belongs to.
  def statement? = butcher? || record.user_id == user&.id
end
