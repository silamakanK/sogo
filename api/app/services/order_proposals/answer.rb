module OrderProposals
  # The client confirms (a real order is created) or declines; the butcher can
  # withdraw a proposal that was not answered yet. The card updates live.
  class Answer
    Result = Struct.new(:proposal, :orders, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(proposal:, user:, decision:)
      new(proposal, user, decision.to_s).call
    end

    def initialize(proposal, user, decision)
      @proposal = proposal
      @user = user
      @decision = decision
    end

    def call
      orders = []
      @proposal.with_lock do
        return failure("Cette commande a déjà été #{already}") unless @proposal.pending?

        case @decision
        when "confirm"
          return failure("Seul le client peut confirmer") unless @user.id == @proposal.conversation.client_id

          result = Orders::Create.call(user: @user, items: @proposal.items, fulfillment: @proposal.fulfillment,
                                       delivery_address: @proposal.delivery_address, requested_for: @proposal.requested_for&.iso8601,
                                       note: "Commande proposée par le boucher dans le chat")
          return failure(result.error) unless result.success?

          orders = result.orders
          @proposal.update!(status: :confirmed, order_ids: orders.map(&:id), answered_at: Time.current)
        when "decline"
          return failure("Seul le client peut refuser") unless @user.id == @proposal.conversation.client_id

          @proposal.update!(status: :declined, answered_at: Time.current)
        when "withdraw"
          return failure("Seul le boucher peut retirer sa proposition") unless @user.butcher?

          @proposal.update!(status: :withdrawn, answered_at: Time.current)
        else
          return failure("Action inconnue")
        end
      end
      Messages::Broadcast.updated(@proposal.message)
      Result.new(proposal: @proposal, orders: orders)
    end

    private

    def already = { "confirmed" => "confirmée", "declined" => "refusée", "withdrawn" => "retirée" }.fetch(@proposal.status)

    def failure(message) = Result.new(proposal: @proposal, error: message)
  end
end
