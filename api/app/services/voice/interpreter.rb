require "base64"
require "net/http"

module Voice
  # Turns the butcher's request (typed text or a recording) into a list of structured
  # actions (one per request in the sentence) with Google Gemini, in a single call: Gemini listens to the audio itself,
  # so no separate speech-to-text service is needed. The output is constrained by a
  # JSON schema; Voice::Action then checks it against the database before anything
  # is shown or executed.
  class Interpreter
    ACTIONS = %w[add_stock set_stock update_price order_transition pay_settlement unknown].freeze
    MAX_AUDIO_BYTES = 10.megabytes
    BUSY = "Sogo est occupé, réessayez dans un instant".freeze

    class Error < StandardError; end

    # Google retires models for new keys (gemini-2.5-flash in 2026): the "latest"
    # aliases are tried when the chosen model is gone (404), saturated (503) or rate-limited.
    DEFAULT_MODEL = "gemini-3.5-flash-lite".freeze
    FALLBACK_MODELS = %w[gemini-flash-lite-latest gemini-flash-latest].freeze
    RETRY_CODES = %w[404 429 500 503].freeze

    def self.configured? = ENV["GEMINI_API_KEY"].present?
    def self.model = ENV["GEMINI_MODEL"].presence || DEFAULT_MODEL
    def self.models = [ model, *FALLBACK_MODELS ].uniq

    # Returns the action hash, plus "transcript" (what Gemini heard, for audio).
    def self.call(text: nil, audio: nil) = new.call(text: text, audio: audio)

    def call(text: nil, audio: nil)
      raise Error, "L'assistant n'est pas configuré (GEMINI_API_KEY)" unless self.class.configured?
      raise Error, "Enregistrement trop long" if audio && audio.size > MAX_AUDIO_BYTES

      body = request_body(text, audio)
      response = nil
      self.class.models.each do |model|
        response = post(model, body)
        break unless RETRY_CODES.include?(response.code)

        Rails.logger.warn("[Voice::Interpreter] #{model} answered #{response.code}, trying the next model")
      end
      case response
      when Net::HTTPSuccess then parse(JSON.parse(response.body))
      when Net::HTTPTooManyRequests, Net::HTTPServiceUnavailable then raise Error, BUSY
      else
        Rails.logger.warn("[Voice::Interpreter] Gemini #{response.code}: #{response.body.to_s.truncate(300)}")
        raise Error, "Sogo ne répond pas, réessayez"
      end
    rescue JSON::ParserError
      raise Error, "Réponse illisible de l'assistant"
    rescue SocketError, Timeout::Error, Errno::ECONNREFUSED, OpenSSL::SSL::SSLError
      raise Error, BUSY
    end

    private

    def endpoint(model) = URI("https://generativelanguage.googleapis.com/v1beta/models/#{model}:generateContent")

    def post(model, body)
      uri = endpoint(model)
      request = Net::HTTP::Post.new(uri)
      request["x-goog-api-key"] = ENV.fetch("GEMINI_API_KEY")
      request["Content-Type"] = "application/json"
      request.body = body.to_json
      Net::HTTP.start(uri.host, uri.port, use_ssl: true, open_timeout: 5, read_timeout: 60) { |http| http.request(request) }
    end

    def request_body(text, audio)
      parts = [ { text: Context.build } ]
      if audio
        parts << { text: "Écoute l'enregistrement du boucher ci-joint." }
        parts << { inline_data: { mime_type: audio_mime_type(audio), data: Base64.strict_encode64(audio.read) } }
      else
        parts << { text: "Phrase du boucher : « #{text} »" }
      end
      {
        system_instruction: { parts: [ { text: SYSTEM_PROMPT } ] },
        contents: [ { role: "user", parts: parts } ],
        generationConfig: { responseMimeType: "application/json", responseSchema: SCHEMA, temperature: 0, maxOutputTokens: 4096 }
      }
    end

    # Browsers send e.g. "audio/webm;codecs=opus"; Gemini wants the bare type.
    def audio_mime_type(audio) = audio.content_type.to_s.split(";").first.presence || "audio/webm"

    def parse(payload)
      return not_understood if payload.dig("promptFeedback", "blockReason")

      candidate = payload.dig("candidates", 0) || {}
      return not_understood if %w[SAFETY PROHIBITED_CONTENT BLOCKLIST RECITATION].include?(candidate["finishReason"])
      raise Error, "Réponse incomplète de l'assistant" if candidate["finishReason"] == "MAX_TOKENS"

      text = Array(candidate.dig("content", "parts")).reject { |part| part["thought"] }.filter_map { |part| part["text"] }.join
      raise Error, "Réponse vide de l'assistant" if text.blank?

      JSON.parse(text)
    end

    def not_understood = { "actions" => [ { "action" => "unknown" } ], "explanation" => "Je ne peux pas traiter cette demande." }

    nullable = ->(type, **extra) { { type: type, nullable: true, **extra } }

    MAX_ACTIONS = 10

    ACTION_SCHEMA = {
      type: "OBJECT",
      required: %w[action bag_format_id product_id quantity price_euros order_id event customer_id],
      propertyOrdering: %w[action bag_format_id product_id quantity price_euros order_id event customer_id],
      properties: {
        action: { type: "STRING", enum: ACTIONS },
        bag_format_id: nullable.call("INTEGER"),
        product_id: nullable.call("INTEGER"),
        quantity: nullable.call("INTEGER"),
        price_euros: nullable.call("NUMBER"),
        order_id: nullable.call("INTEGER"),
        event: nullable.call("STRING", enum: Orders::Transition::EVENTS.keys),
        customer_id: nullable.call("INTEGER")
      }
    }.freeze

    SCHEMA = {
      type: "OBJECT",
      required: %w[transcript actions explanation],
      propertyOrdering: %w[transcript actions explanation],
      properties: {
        transcript: { type: "STRING", description: "Ce que le boucher a dit, mot pour mot." },
        actions: { type: "ARRAY", items: ACTION_SCHEMA, minItems: 1, maxItems: MAX_ACTIONS },
        explanation: { type: "STRING" }
      }
    }.freeze

    SYSTEM_PROMPT = <<~PROMPT.freeze
      Tu es Sogo, l'assistant d'un boucher qui vend de la viande en sacs de 5, 10 ou 20 kg à des restaurants et à des particuliers, ainsi que des agneaux et moutons entiers sur commande. Le boucher te parle à voix haute dans sa boutique (ou t'écrit) ; il peut faire des fautes ou dire les chiffres en lettres.

      Dans transcript, recopie ce que le boucher a dit, mot pour mot.

      Une phrase peut contenir PLUSIEURS demandes (« j'ai reçu 5 sacs de côtes de 10 kg et 3 sacs de haché de 5 kg », « valide les commandes 12 et 14 », « le gigot de 5 kilos passe à 72 euros et celui de 10 à 140 »). Mets alors une entrée par demande dans actions, dans l'ordre où il les dit (#{MAX_ACTIONS} au plus). Un même produit dans deux formats donne deux entrées.

      Chaque entrée de actions est UNE de ces actions :
      - add_stock : il a reçu des sacs. bag_format_id + quantity (nombre de sacs reçus).
      - set_stock : il a recompté et donne le vrai nombre de sacs. bag_format_id + quantity (nombre total compté).
      - update_price : nouveau prix en euros. bag_format_id pour un sac, ou product_id pour une bête entière, + price_euros.
      - order_transition : faire avancer une commande. order_id + event (validate = valider, refuse = refuser, order_from_supplier = commandée au fournisseur, receive = reçue du fournisseur, mark_ready = prête, deliver = livrée, pick_up = retirée en boutique, cancel = annuler).
      - pay_settlement : un restaurant a payé son solde. customer_id.
      - unknown : la demande ne correspond à aucune action ou est ambiguë (plusieurs produits ou commandes possibles, format non précisé), ou l'enregistrement est inaudible.

      Si UNE SEULE partie de la phrase est ambiguë, ne devine pas : renvoie une seule entrée unknown et explique dans explanation ce qu'il manque (par exemple « Quel format pour le haché : 5, 10 ou 20 kg ? »).

      Utilise uniquement les identifiants présents dans les données fournies. N'invente jamais un identifiant ni une quantité. Mets null dans les champs qui ne servent pas à l'action. Dans explanation, écris une phrase courte en français : ce que tu as compris, ou ce qu'il manque pour comprendre.
    PROMPT
  end
end
