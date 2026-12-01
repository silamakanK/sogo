class VoiceCommandSerializer
  include Alba::Resource

  attributes :id, :transcript, :status, :summary, :result, :executed_at, :created_at
end
