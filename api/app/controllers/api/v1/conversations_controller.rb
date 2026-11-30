module Api
  module V1
    class ConversationsController < ApplicationController
      # GET /api/v1/conversations — the client's single thread (created on first visit),
      # or every thread for the butcher, most recent first.
      def index
        authorize Conversation
        ensure_client_conversation if current_user.client?
        conversations = policy_scope(Conversation).includes(:client, :messages)
                                                  .order(Arel.sql("last_message_at DESC NULLS LAST"), :id)
        render json: { conversations: ConversationSerializer.new(conversations, params: { viewer: current_user }).to_h }
      end

      # POST /api/v1/conversations { client_id } — the butcher opens a thread with a client.
      def create
        authorize Conversation
        client = User.client.find(params.require(:client_id))
        conversation = Conversation.find_or_create_by!(client: client, butcher: current_user)
        render json: { conversation: ConversationSerializer.new(conversation, params: { viewer: current_user }).to_h }
      end

      private

      def ensure_client_conversation
        butcher = User.butcher.active.first
        Conversation.find_or_create_by!(client: current_user, butcher: butcher) if butcher
      end
    end
  end
end
