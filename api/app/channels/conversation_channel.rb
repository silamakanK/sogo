# Live chat between one client and the butcher.
class ConversationChannel < ApplicationCable::Channel
  def subscribed
    conversation = Conversation.find_by(id: params[:conversation_id])
    conversation&.participant?(current_user) ? stream_for(conversation) : reject
  end
end
