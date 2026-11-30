class ProductPolicy < ApplicationPolicy
  def index? = user.present?
  def show? = user.present?

  class Scope < ApplicationPolicy::Scope
    def resolve
      user&.butcher? ? scope.all : scope.active
    end
  end
end
