require "rails_helper"

RSpec.describe Product do
  it { is_expected.to have_many(:bag_formats).dependent(:destroy) }
  it { is_expected.to validate_presence_of(:name) }

  it "requires a unit price for on_order products" do
    expect(build(:product, sale_type: :on_order, unit_price_cents: nil)).not_to be_valid
    expect(build(:product, :on_order)).to be_valid
  end
end

RSpec.describe BagFormat do
  subject { build(:bag_format) }

  it { is_expected.to belong_to(:product) }
  it { is_expected.to validate_inclusion_of(:weight_kg).in_array([ 5, 10, 20 ]) }
  it { is_expected.to validate_uniqueness_of(:weight_kg).scoped_to(:product_id) }
  it { is_expected.to validate_numericality_of(:stock_quantity).only_integer.is_greater_than_or_equal_to(0) }

  it "cannot belong to an on_order product" do
    expect(build(:bag_format, product: build(:product, :on_order))).not_to be_valid
  end

  it "rejects a negative stock at the database level" do
    format = create(:bag_format)
    expect { format.update_column(:stock_quantity, -1) }.to raise_error(ActiveRecord::StatementInvalid)
  end

  it "knows when it is below its alert threshold" do
    expect(build(:bag_format, stock_quantity: 1, alert_threshold: 2)).to be_below_threshold
    expect(build(:bag_format, stock_quantity: 2, alert_threshold: 2)).not_to be_below_threshold
  end
end

RSpec.describe StockMovement do
  it { is_expected.to belong_to(:bag_format) }
  it { is_expected.to belong_to(:order).optional }
  it { is_expected.to validate_numericality_of(:quantity).only_integer.is_other_than(0) }
end
