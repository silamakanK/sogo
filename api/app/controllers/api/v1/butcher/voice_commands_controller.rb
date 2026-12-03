module Api
  module V1
    module Butcher
      # "Parler à Sogo": audio or text → proposed action → the butcher confirms or cancels.
      class VoiceCommandsController < BaseController
        # Each request is a Gemini call: stay inside the free quota (about 15 a minute, 1 000 a day).
        limit_rate to: 10, within: 1.minute, only: :create, name: "minute",
                   message: "Sogo a beaucoup travaillé, attendez une minute avant de reparler"
        limit_rate to: 300, within: 1.day, only: :create, name: "day",
                   message: "Limite du jour atteinte pour l'assistant vocal, il revient demain"
        # POST /api/v1/butcher/voice_commands (multipart `audio`, or JSON `text`)
        def create
          unless Voice::Interpreter.configured?
            return render_error(:service_unavailable, "L'assistant vocal n'est pas encore configuré")
          end

          result = Voice::Handle.call(user: current_user, audio: params[:audio].presence, text: params[:text])
          return render_error(:unprocessable_content, result.error) unless result.success?

          render json: { voice_command: VoiceCommandSerializer.new(result.voice_command).to_h }, status: :created
        end

        # POST /api/v1/butcher/voice_commands/:id/confirm
        def confirm
          command = proposed_command
          begin
            command.update!(status: :executed, result: Voice::Plan.new(command.action).execute!, executed_at: Time.current)
          rescue Voice::Plan::Invalid => e
            command.update!(status: :failed, result: e.message)
            return render_error(:unprocessable_content, e.message)
          end
          render json: { voice_command: VoiceCommandSerializer.new(command).to_h }
        end

        # POST /api/v1/butcher/voice_commands/:id/cancel
        def cancel
          command = proposed_command
          command.update!(status: :cancelled)
          render json: { voice_command: VoiceCommandSerializer.new(command).to_h }
        end

        private

        def proposed_command
          current_user.voice_commands.proposed.find(params[:id])
        end
      end
    end
  end
end
