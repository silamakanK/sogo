Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  get "webhooks/whatsapp", to: "webhooks/whatsapp#verify"
  post "webhooks/whatsapp", to: "webhooks/whatsapp#receive"

  namespace :api do
    namespace :v1 do
      scope :auth, controller: :auth, as: :auth do
        post :signup
        post :login
        post :google
        post "google/signup", action: :google_signup, as: :google_signup
        get :me
      end

      resources :products, only: :index
      resources :orders, only: %i[index show create] do
        post :reorder, on: :member
        get :invoice, on: :member
      end

      resources :conversations, only: %i[index create] do
        resources :messages, only: %i[index create] do
          get :audio, on: :member
        end
        resources :order_proposals, only: :create
      end

      namespace :me do
        resource :balance, only: :show
      end
      patch "me", to: "me/profiles#update"
      patch "me/password", to: "me/passwords#update"
      get "features", to: "features#show"
      get "shop", to: "shops#show"
      post "order_proposals/:id/answer", to: "order_proposals#answer", as: :order_proposal_answer
      get "settlements/:id/statement", to: "settlements#statement", as: :settlement_statement

      namespace :butcher do
        resource :today, only: :show, controller: :today
        resource :stats, only: :show
        resource :shop, only: %i[show update]
        resources :orders, only: %i[index show] do
          patch :transition, on: :member
        end
        resources :products, only: %i[index create update]
        resources :bag_formats, only: :update
        resources :customers, only: %i[index create update] do
          post :reset_password, on: :member
        end
        resources :stock_movements, only: :create
        resources :settlements, only: :index do
          patch :pay, on: :member
        end
        resource :delivery_route, only: :show
        resources :voice_commands, only: :create do
          member do
            post :confirm
            post :cancel
          end
        end
      end
    end
  end
end
