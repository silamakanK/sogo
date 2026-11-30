require "rails_helper"

RSpec.describe OrdersChannel do
  it "streams the client's own updates and rejects the butcher" do
    client = create(:user)
    stub_connection current_user: client
    subscribe
    expect(subscription).to have_stream_for(client)

    stub_connection current_user: create(:user, :butcher)
    subscribe
    expect(subscription).to be_rejected
  end

  it "receives live status changes" do
    order = stock_order(format: create(:bag_format, stock_quantity: 5))
    expect { Orders::Transition.call(order: order, event: "validate") }
      .to have_broadcasted_to(order.user).from_channel(described_class)
      .with(hash_including(type: "order_updated", status: "validated", message: "Commande n° #{order.id} : validée"))
  end
end

RSpec.describe ConversationChannel do
  let(:conversation) { create(:conversation) }

  it "lets both participants in" do
    [ conversation.client, conversation.butcher ].each do |user|
      stub_connection current_user: user
      subscribe conversation_id: conversation.id
      expect(subscription).to have_stream_for(conversation)
    end
  end

  it "keeps other clients out" do
    stub_connection current_user: create(:user)
    subscribe conversation_id: conversation.id
    expect(subscription).to be_rejected
  end
end
