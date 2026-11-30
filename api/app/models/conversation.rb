class Conversation < ApplicationRecord
  belongs_to :client, class_name: "User"
  belongs_to :butcher, class_name: "User"
  has_many :messages, -> { order(:created_at) }, dependent: :destroy, inverse_of: :conversation

  validates :client_id, uniqueness: { scope: :butcher_id }

  def participant?(user)
    [ client_id, butcher_id ].include?(user&.id)
  end
end
