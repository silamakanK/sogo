class CreateShopSettings < ActiveRecord::Migration[8.1]
  def change
    # The butcher's shop details, edited in the app (printed on invoices). One row.
    create_table :shop_settings do |t|
      t.string :name
      t.string :address
      t.string :phone
      t.string :siret
      t.string :vat_number
      t.decimal :vat_rate, precision: 4, scale: 2
      t.timestamps
    end
  end
end
