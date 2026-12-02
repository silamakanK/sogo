class Message < ApplicationRecord
  MAX_AUDIO_SECONDS = 180

  belongs_to :conversation
  belongs_to :sender, class_name: "User"
  has_one :voice_clip, dependent: :delete
  has_one :order_proposal, dependent: :delete

  validates :body, length: { maximum: 2000 }
  validates :body, presence: true, unless: -> { voice? || order_proposal.present? }
  validates :audio_duration, numericality: { only_integer: true, greater_than: 0, less_than_or_equal_to: MAX_AUDIO_SECONDS },
                             if: :voice?
  validate :sender_in_conversation

  after_create_commit -> { conversation.update_column(:last_message_at, created_at) }

  def voice? = voice_clip.present? || audio_duration.present?

  private

  def sender_in_conversation
    errors.add(:sender, :invalid) unless conversation&.participant?(sender)
  end
end
