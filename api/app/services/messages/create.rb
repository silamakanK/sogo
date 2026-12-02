module Messages
  # Posts a chat message (text, or a voice recording) and pushes it live to both sides.
  class Create
    Result = Struct.new(:message, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(conversation:, sender:, body: nil, audio: nil, duration: nil)
      message = conversation.messages.new(sender: sender, body: body.to_s.strip.presence)
      if audio
        message.audio_duration = duration.to_i.clamp(1, Message::MAX_AUDIO_SECONDS + 1)
        message.build_voice_clip(data: audio.read, content_type: audio.content_type.to_s.split(";").first.to_s, byte_size: audio.size)
      end
      return failure(message) unless message.valid? && (message.voice_clip.nil? || message.voice_clip.valid?)

      message.save!
      broadcast(conversation, message, sender)
      Result.new(message: message)
    end

    def self.failure(message)
      clip = message.voice_clip
      return Result.new(message: message, error: "Message vocal trop long (3 minutes maximum)") if message.errors.include?(:audio_duration) || clip&.errors&.include?(:byte_size)
      return Result.new(message: message, error: "Format audio non pris en charge") if clip&.errors&.include?(:content_type)
      return Result.new(message: message, error: "Écrivez un message") if message.errors.include?(:body) && message.body.blank?

      Result.new(message: message, error: message.errors.full_messages.to_sentence)
    end

    def self.broadcast(_conversation, message, sender) = Broadcast.call(message, sender: sender)

    private_class_method :broadcast, :failure
  end
end
