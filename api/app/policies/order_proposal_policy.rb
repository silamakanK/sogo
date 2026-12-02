class OrderProposalPolicy < ApplicationPolicy
  # record: the conversation (create) or the proposal (answer).
  def create? = butcher? && record.participant?(user)
  def answer? = record.conversation.participant?(user)
end
