module Api
  module V1
    module Butcher
      class BaseController < ApplicationController
        before_action { authorize :butcher, :access? }
      end
    end
  end
end
