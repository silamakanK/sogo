module Api
  module V1
    class MessagesController < ApplicationController
      before_action :load_conversation
      limit_rate to: 30, within: 1.minute, only: :create, message: "Vous envoyez beaucoup de messages, patientez une minute"

      # GET /api/v1/conversations/:conversation_id/messages — also marks the other side's messages as read.
      def index
        @conversation.messages.where(read_at: nil).where.not(sender_id: current_user.id).update_all(read_at: Time.current)
        messages = @conversation.messages.includes(:order_proposal).order(:created_at).last(200)
        render json: {
          conversation: ConversationSerializer.new(@conversation, params: { viewer: current_user }).to_h,
          messages: MessageSerializer.new(messages).to_h
        }
      end

      # POST /api/v1/conversations/:conversation_id/messages { body } — or multipart { audio, duration } for a voice message.
      def create
        result = Messages::Create.call(conversation: @conversation, sender: current_user, body: params[:body],
                                       audio: params[:audio].presence, duration: params[:duration])
        return render_error(:unprocessable_content, result.error) unless result.success?

        render json: { message: MessageSerializer.new(result.message).to_h }, status: :created
      end

      # GET /api/v1/conversations/:conversation_id/messages/:id/audio — the recording of a voice message.
      def audio
        clip = VoiceClip.joins(:message).find_by!(messages: { id: params[:id], conversation_id: @conversation.id })
        send_data clip.data, type: clip.content_type, disposition: "inline", filename: "message-#{params[:id]}.audio"
      end

      private

      def load_conversation
        @conversation = policy_scope(Conversation).find(params[:conversation_id])
        authorize @conversation, :show?
      end
    end
  end
end
