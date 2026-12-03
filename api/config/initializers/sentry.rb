# Error tracking. Off unless SENTRY_DSN is set (Render → Environment), so dev and tests send nothing.
if ENV["SENTRY_DSN"].present?
  Sentry.init do |config|
    config.dsn = ENV["SENTRY_DSN"]
    config.environment = ENV.fetch("SENTRY_ENVIRONMENT", Rails.env)
    config.release = ENV["RENDER_GIT_COMMIT"]
    config.breadcrumbs_logger = %i[active_support_logger http_logger]
    # Clients' phones, addresses and messages stay out of Sentry: no request bodies, cookies or IPs.
    config.send_default_pii = false
    # Errors only, no performance tracing, to stay well inside the free quota.
    config.traces_sample_rate = 0.0
    config.excluded_exceptions += %w[ActionController::RoutingError ActiveRecord::RecordNotFound]
  end
end
