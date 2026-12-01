class UserPolicy < ApplicationPolicy
  def update_self? = user.present? && record == user
end
