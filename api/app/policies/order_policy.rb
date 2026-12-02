class OrderPolicy < ApplicationPolicy
  def index? = user.present?
  def show? = butcher? || owner?
  def create? = client?
  def reorder? = client? && owner?
  def transition? = butcher?
  def invoice? = show? && record.invoiceable?

  private

  def owner? = record.user_id == user&.id

  class Scope < ApplicationPolicy::Scope
    def resolve
      user&.butcher? ? scope.all : scope.where(user_id: user&.id)
    end
  end
end
