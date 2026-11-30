require "rails_helper"

RSpec.describe ButcherChannel do
  it "streams to the butcher" do
    stub_connection current_user: create(:user, :butcher)
    subscribe
    expect(subscription).to be_confirmed
    expect(subscription).to have_stream_from("butcher")
  end

  it "rejects clients" do
    stub_connection current_user: create(:user)
    subscribe
    expect(subscription).to be_rejected
  end
end

RSpec.describe ApplicationCable::Connection, type: :channel do
  it "authenticates with the JWT" do
    user = create(:user, :butcher)
    connect "/cable?token=#{Auth::Token.for(user)}"
    expect(connection.current_user).to eq(user)
  end

  it "rejects a missing or bad token" do
    expect { connect "/cable?token=nope" }.to have_rejected_connection
  end
end
