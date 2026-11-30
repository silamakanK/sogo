require "rails_helper"

RSpec.describe User do
  subject(:user) { build(:user) }

  it { is_expected.to have_secure_password }
  it { is_expected.to have_many(:orders).dependent(:restrict_with_error) }
  it { is_expected.to have_many(:messages).with_foreign_key(:sender_id) }
  it { is_expected.to validate_presence_of(:name) }
  it { is_expected.to validate_presence_of(:phone) }
  it { is_expected.to validate_uniqueness_of(:phone).ignoring_case_sensitivity }
  it { is_expected.to validate_length_of(:password).is_at_least(8) }

  it "normalizes phone and email" do
    user = create(:user, phone: "06 12 34 56 78", email: "  Awa@Sogo.TEST ")
    expect(user.phone).to eq("0612345678")
    expect(user.email).to eq("awa@sogo.test")
  end

  it "requires a client type for clients" do
    user.client_type = nil
    expect(user).not_to be_valid
  end

  it "forbids a client type for the butcher" do
    butcher = build(:user, :butcher, client_type: :restaurant)
    expect(butcher).not_to be_valid
  end

  describe ".find_by_login" do
    let!(:user) { create(:user, phone: "0612345678", email: "awa@sogo.test") }

    it { expect(described_class.find_by_login("06 12 34 56 78")).to eq(user) }
    it { expect(described_class.find_by_login("AWA@sogo.test")).to eq(user) }
    it { expect(described_class.find_by_login("")).to be_nil }
  end
end
