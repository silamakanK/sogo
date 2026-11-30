class ConversationPolicy < ApplicationPolicy
  def index? = user.present?
  def create? = butcher?
  def show? = record.participant?(user)

  class Scope < ApplicationPolicy::Scope
    def resolve
      user.butcher? ? scope.where(butcher_id: user.id) : scope.where(client_id: user.id)
    end
  end
end
