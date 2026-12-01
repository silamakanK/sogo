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
