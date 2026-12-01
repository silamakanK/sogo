require "rails_helper"

RSpec.describe Whatsapp::Phone do
  it "converts French local numbers both ways" do
    expect(described_class.to_whatsapp("0611111111")).to eq("33611111111")
    expect(described_class.to_whatsapp("+33611111111")).to eq("33611111111")
    expect(described_class.local_variants("33611111111")).to include("0611111111", "+33611111111")
  end
end

RSpec.describe Whatsapp::Notify, :whatsapp do
  include ActiveJob::TestHelper

  let(:format) { create(:bag_format, stock_quantity: 5) }

  it "messages a client who opted in when the butcher validates the order" do
    client = create(:user, name: "Awa", whatsapp_opt_in: true)
    order = stock_order(user: client, format: format)
    expect { Orders::Transition.call(order: order, event: "validate") }
      .to have_enqueued_job(WhatsappNotificationJob).with(client.id, "order_status", [ "Awa", order.id.to_s, "validée" ])
  end

  it "stays silent for clients who did not opt in, and for minor steps" do
    order = stock_order(user: create(:user, whatsapp_opt_in: false), format: format)
    expect { Orders::Transition.call(order: order, event: "validate") }.not_to have_enqueued_job(WhatsappNotificationJob)

    opted = stock_order(user: create(:user, whatsapp_opt_in: true), format: format, status: "ready", fulfillment: :delivery)
    expect { Orders::Transition.call(order: opted, event: "deliver") }.not_to have_enqueued_job(WhatsappNotificationJob)
  end

  it "alerts a butcher who opted in about new orders" do
    butcher = create(:user, :butcher, whatsapp_opt_in: true)
    expect { Orders::Create.call(user: create(:user), items: [ { bag_format_id: format.id, quantity: 1 } ], fulfillment: "pickup") }
      .to have_enqueued_job(WhatsappNotificationJob).with(butcher.id, "new_order", anything)
  end

  it "does nothing when WhatsApp is not configured" do
    order = stock_order(user: create(:user, whatsapp_opt_in: true), format: format)
    with_env("WHATSAPP_TOKEN" => nil) do
      expect { Orders::Transition.call(order: order, event: "validate") }.not_to have_enqueued_job(WhatsappNotificationJob)
    end
  end
end

RSpec.describe WhatsappNotificationJob, :whatsapp do
  it "sends the approved template through the Cloud API" do
    stub = stub_request(:post, "https://graph.facebook.com/v21.0/123456/messages")
           .with(headers: { "Authorization" => "Bearer wa-token" }) do |request|
             body = JSON.parse(request.body)
             body["to"] == "33644444444" && body.dig("template", "name") == "sogo_statut_commande" &&
               body.dig("template", "components", 0, "parameters").pluck("text") == [ "Awa", "12", "prête" ]
           end.to_return(status: 200, body: { messages: [ { id: "wamid.1" } ] }.to_json)
    user = create(:user, phone: "0644444444", whatsapp_opt_in: true)

    described_class.perform_now(user.id, "order_status", [ "Awa", "12", "prête" ])

    expect(stub).to have_been_requested
  end

  it "skips users who withdrew their consent" do
    user = create(:user, whatsapp_opt_in: false)
    described_class.perform_now(user.id, "order_status", [])
    expect(WebMock).not_to have_requested(:post, /graph.facebook.com/)
  end
end
