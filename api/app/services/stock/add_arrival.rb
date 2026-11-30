module Stock
  # Records bags received from the supplier: stock goes up, one "arrival" movement per format.
  class AddArrival
    Result = Struct.new(:movements, :error, keyword_init: true) do
      def success? = error.nil?
    end

    MAX_BAGS = 500

    def self.call(...) = new(...).call

    # items: [{ bag_format_id:, quantity: }]
    def initialize(items:, note: nil)
      @items = Array(items).map { |item| item.to_h.symbolize_keys }
      @note = note.presence || "Arrivage"
    end

    def call
      quantities = merge_items
      movements = BagFormat.transaction do
        formats = BagFormat.lock.where(id: quantities.keys).order(:id).to_a
        raise ArgumentError, "Format introuvable" if formats.size != quantities.size

        formats.map do |format|
          format.update!(stock_quantity: format.stock_quantity + quantities[format.id])
          format.stock_movements.create!(kind: :arrival, quantity: quantities[format.id], note: @note)
        end
      end

      Result.new(movements: movements)
    rescue ArgumentError => e
      Result.new(movements: [], error: e.message)
    end

    private

    def merge_items
      raise ArgumentError, "Indiquez au moins un sac reçu" if @items.empty?

      @items.each_with_object(Hash.new(0)) do |item, acc|
        quantity = Integer(item[:quantity], exception: false)
        raise ArgumentError, "Nombre de sacs invalide" unless quantity&.between?(1, MAX_BAGS)

        acc[item[:bag_format_id].to_i] += quantity
      end
    end
  end
end
