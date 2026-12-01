module Voice
  # Typed text or a recording → Gemini → checked proposal, saved as a VoiceCommand.
  class Handle
    Result = Struct.new(:voice_command, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(user:, audio: nil, text: nil, interpreter: Interpreter)
      text = text.presence&.strip
      return Result.new(error: "Je n'ai rien entendu, réessayez") if text.blank? && audio.blank?

      data = interpreter.call(text: text, audio: text ? nil : audio)
      transcript = text || data["transcript"].to_s.strip
      data = data.except("transcript")
      return Result.new(error: "Je n'ai rien entendu, réessayez") if transcript.blank?

      action = Action.new(data)
      command = user.voice_commands.new(transcript: transcript, action: action.data)
      begin
        command.summary = action.summary
        command.status = :proposed
      rescue Action::Invalid => e
        command.status = :not_understood
        command.result = e.message
      end
      command.save!
      Result.new(voice_command: command)
    rescue Interpreter::Error => e
      Result.new(error: e.message)
    end
  end
end
