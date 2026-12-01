require_relative "boot"

require "rails"
# Pick the frameworks you want:
require "active_model/railtie"
require "active_job/railtie"
require "active_record/railtie"
# require "active_storage/engine"
require "action_controller/railtie"
require "action_mailer/railtie"
# require "action_mailbox/engine"
# require "action_text/engine"
require "action_view/railtie"
require "action_cable/engine"
# require "rails/test_unit/railtie"

# Require the gems listed in Gemfile, including any gems
# you've limited to :test, :development, or :production.
Bundler.require(*Rails.groups)

module Sogo
  class Application < Rails::Application
    # Initialize configuration defaults for originally generated Rails version.
    config.load_defaults 8.1

    # Please, add to the `ignore` list any other `lib` subdirectories that do
    # not contain `.rb` files, or that should not be reloaded or eager loaded.
    # Common ones are `templates`, `generators`, or `middleware`, for example.
    config.autoload_lib(ignore: %w[assets tasks])

    # Configuration for the application, engines, and railties goes here.
    #
    # These settings can be overridden in specific environments using the files
    # in config/environments, which are processed later.
    #
    # config.time_zone = "Central Time (US & Canada)"
    # config.eager_load_paths << Rails.root.join("extras")

    # Only loads a smaller set of middleware suitable for API only apps.
    # Middleware like session, flash, cookies can be added back manually.
    # Skip views, helpers and assets when generating a new resource.
    config.api_only = true

    config.time_zone = "Europe/Paris"
    config.i18n.default_locale = :fr
    config.i18n.available_locales = %i[fr en]
    config.active_job.queue_adapter = :sidekiq

    config.action_cable.mount_path = "/cable"
    # Browsers send the origin without a trailing slash: tolerate "https://x.app/ , https://y.app".
    config.x.cors_origins = ENV.fetch("CORS_ORIGINS", "http://localhost:5173").split(",").map { |o| o.strip.chomp("/") }.compact_blank
    config.action_cable.allowed_request_origins = config.x.cors_origins

    config.generators do |g|
      g.test_framework :rspec
      g.factory_bot dir: "spec/factories"
      g.orm :active_record, primary_key_type: :bigint
    end
  end
end
