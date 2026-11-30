module Stock
  # Stock correction after a physical count: sets the real number of bags and
  # records the difference as an "adjustment" movement.
  class Adjust
    Result = Struct.new(:movement, :bag_format, :error, keyword_init: true) do
      def success? = error.nil?
    end

    def self.call(...) = new(...).call

    def initialize(bag_format_id:, counted:, note: nil)
      @bag_format_id = bag_format_id
      @counted = Integer(counted, exception: false)
      @note = note.presence || "Correction après comptage"
    end

    def call
      return Result.new(error: "Nombre de sacs invalide") unless @counted&.between?(0, 10_000)

      BagFormat.transaction do
        format = BagFormat.lock.find(@bag_format_id)
        previous = format.stock_quantity
        delta = @counted - previous
        return Result.new(bag_format: format, error: "Le stock est déjà de #{previous} sac(s)") if delta.zero?

        format.update!(stock_quantity: @counted)
        movement = format.stock_movements.create!(kind: :adjustment, quantity: delta, note: @note)
        Stock::Alerts.crossed!(format, previous)
        Result.new(movement: movement, bag_format: format)
      end
    rescue ActiveRecord::RecordNotFound
      Result.new(error: "Format introuvable")
    end
  end
end
