class BalancePolicy < ApplicationPolicy
  def show? = user&.restaurant?
end
