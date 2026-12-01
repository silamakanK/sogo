module Whatsapp
  # WhatsApp Cloud API uses international numbers without "+" (33611111111);
  # the app stores French local numbers (0611111111).
  module Phone
    module_function

    def country_code = ENV.fetch("DEFAULT_COUNTRY_CODE", "33")

    def to_whatsapp(phone)
      digits = phone.to_s.gsub(/\D/, "")
      return digits if phone.to_s.start_with?("+") || digits.start_with?("00")
      return "#{country_code}#{digits.delete_prefix('0')}" if digits.start_with?("0")

      digits
    end

    # Every way the same number may be stored in users.phone.
    def local_variants(whatsapp_number)
      digits = whatsapp_number.to_s.gsub(/\D/, "").delete_prefix("00")
      variants = [ digits, "+#{digits}" ]
      variants << "0#{digits.delete_prefix(country_code)}" if digits.start_with?(country_code)
      variants
    end
  end
end
