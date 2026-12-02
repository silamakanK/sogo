module Api
  module V1
    # "Commande créée par le boucher" in the chat.
    class OrderProposalsController < ApplicationController
      # POST /api/v1/conversations/:conversation_id/order_proposals
      #   { items: [{ bag_format_id | product_id, quantity }], fulfillment, delivery_address, requested_for }
      def create
        conversation = policy_scope(Conversation).find(params[:conversation_id])
        authorize conversation, :create?, policy_class: OrderProposalPolicy
        permitted = params.permit(:fulfillment, :delivery_address, :requested_for, items: %i[bag_format_id product_id quantity])
        result = OrderProposals::Create.call(conversation: conversation, butcher: current_user,
                                             items: (permitted[:items] || []).map(&:to_h), fulfillment: permitted[:fulfillment],
                                             delivery_address: permitted[:delivery_address], requested_for: permitted[:requested_for])
        return render_error(:unprocessable_content, result.error) unless result.success?

        render json: { message: MessageSerializer.new(result.proposal.message).to_h }, status: :created
      end

      # POST /api/v1/order_proposals/:id/answer { decision: confirm | decline | withdraw }
      def answer
        proposal = OrderProposal.includes(message: :conversation).find(params[:id])
        authorize proposal, :answer?
        result = OrderProposals::Answer.call(proposal: proposal, user: current_user, decision: params.require(:decision))
        return render_error(:unprocessable_content, result.error) unless result.success?

        render json: { message: MessageSerializer.new(result.proposal.message.reload).to_h, order_ids: result.orders.map(&:id) }
      end
    end
  end
end
