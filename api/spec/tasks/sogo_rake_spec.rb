require "rails_helper"
require "rake"

RSpec.describe "sogo:bootstrap" do # rubocop:disable RSpec/DescribeClass
  before(:all) { Rails.application.load_tasks if Rake::Task.tasks.none? { |task| task.name == "sogo:bootstrap" } } # rubocop:disable RSpec/BeforeAfterAll

  def run_task(env)
    Rake::Task["sogo:bootstrap"].reenable
    with_env(env) { expect { Rake::Task["sogo:bootstrap"].invoke }.to output.to_stdout }
  end

  it "creates the butcher account from the environment" do
    run_task("BUTCHER_NAME" => "Moussa", "BUTCHER_PHONE" => "0699999999", "BUTCHER_PASSWORD" => "un-vrai-mot-de-passe")
    butcher = User.butcher.sole
    expect(butcher).to have_attributes(name: "Moussa", phone: "0699999999")
    expect(butcher.authenticate("un-vrai-mot-de-passe")).to be_truthy
  end

  it "does nothing when a butcher already exists" do
    create(:user, :butcher)
    expect { run_task("BUTCHER_PHONE" => "0699999999", "BUTCHER_PASSWORD" => "x" * 10) }.not_to change(User, :count)
  end

  it "does nothing without credentials" do
    expect { run_task("BUTCHER_PHONE" => nil, "BUTCHER_PASSWORD" => nil) }.not_to change(User, :count)
  end
end

RSpec.describe "sogo:catalogue" do # rubocop:disable RSpec/DescribeClass
  before(:all) { Rails.application.load_tasks if Rake::Task.tasks.none? { |task| task.name == "sogo:catalogue" } } # rubocop:disable RSpec/BeforeAfterAll

  def run_task
    Rake::Task["sogo:catalogue"].reenable
    expect { Rake::Task["sogo:catalogue"].invoke }.to output(/sogo:catalogue/).to_stdout
  end

  it "imports products and prices with an empty stock, without touching existing products" do # rubocop:disable RSpec/MultipleExpectations
    create(:product, name: "Gigot d'agneau", category: "Maison")

    run_task

    expect(Product.count).to eq(7)
    expect(Product.find_by!(name: "Gigot d'agneau").category).to eq("Maison")
    chops = Product.find_by!(name: "Côtes d'agneau")
    expect(chops.bag_formats.pluck(:weight_kg, :price_cents, :stock_quantity)).to contain_exactly([ 5, 6500, 0 ], [ 10, 12_500, 0 ], [ 20, 24_000, 0 ])
    expect(Product.find_by!(name: "Mouton entier")).to have_attributes(sale_type: "on_order", unit_price_cents: 30_000)
    expect(User.count).to eq(0)

    expect { run_task }.not_to change(Product, :count)
  end
end

RSpec.describe "sogo:e2e_reset" do # rubocop:disable RSpec/DescribeClass
  before(:all) { Rails.application.load_tasks if Rake::Task.tasks.none? { |task| task.name == "sogo:e2e_reset" } } # rubocop:disable RSpec/BeforeAfterAll

  it "refuses to empty a database that is not the end-to-end one" do
    product = create(:product)
    Rake::Task["sogo:e2e_reset"].reenable
    expect { Rake::Task["sogo:e2e_reset"].invoke }.to raise_error(SystemExit).and output(/Refused: sogo_test/).to_stderr
    expect(Product.exists?(product.id)).to be(true)
  end
end
