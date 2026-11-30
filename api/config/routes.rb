Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      scope :auth, controller: :auth, as: :auth do
        post :signup
        post :login
        get :me
      end
    end
  end
end
