class User < ApplicationRecord
  has_secure_password

  enum :role, { client: "client", butcher: "butcher" }, default: :client, validate: true
  enum :client_type, { restaurant: "restaurant", individual: "individual" }, validate: { allow_nil: true }

  has_many :orders, dependent: :restrict_with_error
  has_many :settlements, dependent: :restrict_with_error
  has_many :voice_commands, dependent: :destroy
  has_many :messages, foreign_key: :sender_id, inverse_of: :sender, dependent: :restrict_with_error
  has_many :client_conversations, class_name: "Conversation", foreign_key: :client_id,
                                  inverse_of: :client, dependent: :destroy
  has_many :butcher_conversations, class_name: "Conversation", foreign_key: :butcher_id,
                                   inverse_of: :butcher, dependent: :restrict_with_error

  normalizes :email, with: ->(email) { email.strip.downcase.presence }
  normalizes :phone, with: ->(phone) { phone.gsub(/[^\d+]/, "") }

  validates :name, presence: true
  validates :phone, presence: true, uniqueness: true, format: { with: /\A\+?\d{8,15}\z/ }
  validates :email, uniqueness: { case_sensitive: false }, allow_nil: true,
                    format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :password, length: { minimum: 8 }, allow_nil: true
  validates :client_type, presence: true, if: :client?
  validates :client_type, absence: true, if: :butcher?

  scope :active, -> { where(active: true) }

  def self.find_by_login(login)
    value = login.to_s.strip
    return if value.blank?

    value.include?("@") ? find_by(email: value.downcase) : find_by(phone: value.gsub(/[^\d+]/, ""))
  end
end
