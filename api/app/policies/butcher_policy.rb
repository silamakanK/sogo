# Headless policy guarding the whole /butcher namespace.
class ButcherPolicy < ApplicationPolicy
  def access? = butcher?
end
