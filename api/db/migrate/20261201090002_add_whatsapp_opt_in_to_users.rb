class AddWhatsappOptInToUsers < ActiveRecord::Migration[8.1]
  def change
    add_column :users, :whatsapp_opt_in, :boolean, null: false, default: false
  end
end
