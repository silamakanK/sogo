module ApplicationCable
  # WebSocket clients authenticate with the same JWT as the REST API: /cable?token=...
  class Connection < ActionCable::Connection::Base
    identified_by :current_user

    def connect
      self.current_user = Auth::Token.user_from(request.params[:token]) || reject_unauthorized_connection
    end
  end
end
