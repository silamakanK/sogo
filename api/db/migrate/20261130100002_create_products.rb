class CreateProducts < ActiveRecord::Migration[8.0]
  def change
    create_table :products do |t|
      t.string :name, null: false
      t.text :description
      t.string :category
      t.string :sale_type, null: false, default: "stock"
      t.integer :unit_price_cents
      t.boolean :active, null: false, default: true
      t.timestamps
    end

    add_index :products, :name, unique: true
    add_index :products, :active
    add_check_constraint :products, "sale_type IN ('stock', 'on_order')", name: "products_sale_type_check"
    add_check_constraint :products, "unit_price_cents IS NULL OR unit_price_cents >= 0", name: "products_unit_price_positive"
  end
end
