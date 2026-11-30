require "rails_helper"

RSpec.describe JsonWebToken do
  it "round-trips a payload" do
    token = described_class.encode({ sub: 42 })
    expect(described_class.decode(token)[:sub]).to eq(42)
  end

  it "rejects an expired token" do
    token = described_class.encode({ sub: 42 }, expires_in: -1)
    expect { described_class.decode(token) }.to raise_error(JsonWebToken::InvalidToken)
  end

  it "rejects a tampered token" do
    expect { described_class.decode("#{described_class.encode({ sub: 1 })}x") }.to raise_error(JsonWebToken::InvalidToken)
  end
end
