# Where request counters for `limit_rate` (ApplicationController) are kept.
# Rails.cache is a null store in tests, which would switch every limit off, so tests get their own memory store
# (cleared before each example in spec/rails_helper.rb).
RATE_LIMIT_STORE = Rails.env.test? ? ActiveSupport::Cache::MemoryStore.new : Rails.cache
