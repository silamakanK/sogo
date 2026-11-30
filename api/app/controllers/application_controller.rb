class ApplicationController < ActionController::API
  include Pundit::Authorization

  before_action :authenticate_user!
  after_action :verify_authorized

  rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
  rescue_from ActionController::ParameterMissing, with: :render_bad_request
  rescue_from Pundit::NotAuthorizedError, with: :render_forbidden

  attr_reader :current_user

  private

  def authenticate_user!
    @current_user = Auth::Token.user_from(bearer_token)
    render_error(:unauthorized, "Connexion requise") unless @current_user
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
