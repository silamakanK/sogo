class Message < ApplicationRecord
  belongs_to :conversation
  belongs_to :sender, class_name: "User"

  validates :body, presence: true, length: { maximum: 2000 }
  validate :sender_in_conversation

  after_create_commit -> { conversation.update_column(:last_message_at, created_at) }

  private

  def sender_in_conversation
    errors.add(:sender, :invalid) unless conversation&.participant?(sender)
  end
end
