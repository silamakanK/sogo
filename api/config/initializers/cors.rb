# Allow the React front-end (Vite) to call the API.
Rails.application.config.middleware.insert_before 0, Rack::Cors do
  allow do
    origins(*Rails.application.config.x.cors_origins)

    resource "*",
      headers: :any,
      expose: %w[Authorization Content-Disposition],
      methods: %i[get post put patch delete options head]
  end
end
