# A spoken (or typed) instruction from the butcher, interpreted by Gemini into one or
# several actions (action = { "actions" => [...] }) that only run after the butcher confirms.
class VoiceCommand < ApplicationRecord
  enum :status, { proposed: "proposed", not_understood: "not_understood", executed: "executed",
                  cancelled: "cancelled", failed: "failed" }, validate: true

  belongs_to :user

  validates :transcript, presence: true
end
