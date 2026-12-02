# The recording of a voice message (a few dozen KB of Opus/AAC audio).
class VoiceClip < ApplicationRecord
  MAX_BYTES = 3.megabytes

  belongs_to :message

  validates :content_type, format: { with: %r{\Aaudio/[\w.+-]+\z} }
  validates :byte_size, numericality: { greater_than: 0, less_than_or_equal_to: MAX_BYTES }
end
