module Api
  module V1
    class MessagesController < ApplicationController
      before_action :load_conversation

      # GET /api/v1/conversations/:conversation_id/messages — also marks the other side's messages as read.
      def index
        @conversation.messages.where(read_at: nil).where.not(sender_id: current_user.id).update_all(read_at: Time.current)
        messages = @conversation.messages.last(200)
        render json: {
          conversation: ConversationSerializer.new(@conversation, params: { viewer: current_user }).to_h,
          messages: MessageSerializer.new(messages).to_h
        }
      end

      # POST /api/v1/conversations/:conversation_id/messages { body }
      def create
        result = Messages::Create.call(conversation: @conversation, sender: current_user, body: params[:body])
        return render_error(:unprocessable_content, result.error) unless result.success?

        render json: { message: MessageSerializer.new(result.message).to_h }, status: :created
      end

      private

      def load_conversation
        @conversation = policy_scope(Conversation).find(params[:conversation_id])
        authorize @conversation, :show?
      end
    end
  end
end
