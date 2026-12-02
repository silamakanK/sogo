class VoiceCommandSerializer
  include Alba::Resource

  attributes :id, :transcript, :status, :summary, :result, :executed_at, :created_at

  # One line per request of the sentence, for the numbered list on the confirmation screen.
  attribute :steps do |command|
    command.summary.to_s.split("\n")
  end
end
