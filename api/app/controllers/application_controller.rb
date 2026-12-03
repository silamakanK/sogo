class ApplicationController < ActionController::API
  include Pundit::Authorization

  before_action :authenticate_user!
  after_action :verify_authorized

  rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
  rescue_from ActionController::ParameterMissing, with: :render_bad_request
  rescue_from Pundit::NotAuthorizedError, with: :render_forbidden

  attr_reader :current_user

  TOO_MANY = "Trop d'essais, réessayez dans quelques minutes".freeze

  # Rails' rate_limit with our store and French error. Counts per signed-in user, or per IP before sign-in.
  def self.limit_rate(to:, within:, only:, name: nil, message: TOO_MANY, by: nil)
    rate_limit to: to, within: within, only: only, name: name, store: RATE_LIMIT_STORE,
               by: by || -> { current_user ? "user-#{current_user.id}" : request.remote_ip },
               with: -> { render_error(:too_many_requests, message) }
  end

  private

  def authenticate_user!
    @current_user = Auth::Token.user_from(bearer_token)
    return render_error(:unauthorized, "Connexion requise") unless @current_user

    Sentry.set_user(id: @current_user.id, role: @current_user.role)
  end

  def require_butcher!
    render_forbidden unless current_user&.butcher?
  end

  def bearer_token
    request.authorization.to_s[/\ABearer (.+)\z/, 1]
  end

  def render_error(status, message, details = nil)
    body = { error: message }
    body[:details] = details if details.present?
    render json: body, status: status
  end

  def render_validation_errors(record_or_errors)
    errors = record_or_errors.respond_to?(:errors) ? record_or_errors.errors : record_or_errors
    render_error(:unprocessable_content, errors.full_messages.to_sentence, errors.to_hash)
  end

  def render_not_found(_exception = nil)
    render_error(:not_found, "Introuvable")
  end

  def render_bad_request(exception)
    render_error(:bad_request, exception.message)
  end

  def render_forbidden(_exception = nil)
    render_error(:forbidden, "Accès refusé")
  end
end
