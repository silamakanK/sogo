require "rails_helper"

RSpec.describe "CORS origins" do
  it "answers the preflight for the configured front-end" do
    process :options, "/api/v1/auth/login", headers: { "Origin" => "http://localhost:5173", "Access-Control-Request-Method" => "POST" }
    expect(response.headers["Access-Control-Allow-Origin"]).to eq("http://localhost:5173")
  end
end
