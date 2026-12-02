module Voice
  # Every request of one sentence ("5 sacs de côtes de 10 kg et 3 sacs de haché de 5 kg").
  # All of them are checked before anything is shown; the butcher confirms once.
  # On confirmation, all arrivals go in as one stock movement (all or nothing), then
  # the other requests run in order. If one of those fails, the result says exactly
  # what was done and what was not.
  class Plan
    Invalid = Action::Invalid

    attr_reader :actions, :explanation

    def initialize(data)
      data = data.to_h.stringify_keys
      @explanation = data["explanation"].presence
      raw = data.key?("actions") ? Array(data["actions"]) : [ data ] # older commands stored one action
      @actions = merge_arrivals(raw.first(Interpreter::MAX_ACTIONS).map { |a| a.to_h.stringify_keys.except("explanation") })
                 .map { |a| Action.new(a.merge("explanation" => @explanation)) }
    end

    def data = { "actions" => actions.map { |a| a.data.except("explanation") }, "explanation" => explanation }

    # One French line per request, numbered by the screen. Raises Invalid.
    def summary_lines
      raise Invalid, explanation || "Je n'ai pas compris" if actions.empty? || actions.any?(&:unknown?)

      check_conflicts!
      actions.each_with_index.map do |action, index|
        action.summary
      rescue Invalid => e
        raise Invalid, numbered(index, e.message)
      end
    end

    def summary = summary_lines.join("\n")

    # Runs everything; returns a French result (one line per request). Raises Invalid.
    def execute!
      summary_lines # re-validate against the current state of the shop
      arrivals, others = actions.partition(&:arrival?)
      done = []
      if arrivals.any?
        error = Stock::AddArrival.call(items: arrivals.map(&:arrival_item), note: "Arrivage (vocal)").error
        raise Invalid, error if error

        done.concat(arrivals.map(&:arrival_result))
      end
      others.each do |action|
        done << action.execute!
      rescue Invalid => e
        raise Invalid, done.empty? ? e.message : "Fait : #{done.join(' · ')}\nPas fait : #{e.message}"
      end
      done.join("\n")
    end

    private

    # "2 sacs de côtes 10 kg… et encore 3 sacs de côtes 10 kg" → one arrival of 5 bags.
    def merge_arrivals(raw)
      raw.each_with_object([]) do |action, merged|
        twin = action["action"] == "add_stock" && merged.find { |m| m["action"] == "add_stock" && m["bag_format_id"] == action["bag_format_id"] }
        if twin && twin["quantity"].is_a?(Integer) && action["quantity"].is_a?(Integer)
          twin["quantity"] += action["quantity"]
        else
          merged << action.dup
        end
      end
    end

    def check_conflicts!
      seen = {}
      actions.each_with_index do |action, index|
        key, message = action.conflict
        raise Invalid, message if seen.key?(key)

        seen[key] = index
      end
    end

    def numbered(index, message) = actions.size > 1 ? "Demande #{index + 1} : #{message}" : message
  end
end
