class CreateBagFormats < ActiveRecord::Migration[8.0]
  def change
    create_table :bag_formats do |t|
      t.references :product, null: false, foreign_key: true
      t.integer :weight_kg, null: false
      t.integer :price_cents, null: false
      t.integer :stock_quantity, null: false, default: 0
      t.integer :alert_threshold, null: false, default: 0
      t.timestamps
    end

    add_index :bag_formats, %i[product_id weight_kg], unique: true
    add_check_constraint :bag_formats, "weight_kg IN (5, 10, 20)", name: "bag_formats_weight_check"
    add_check_constraint :bag_formats, "stock_quantity >= 0", name: "bag_formats_stock_positive"
    add_check_constraint :bag_formats, "price_cents >= 0", name: "bag_formats_price_positive"
    add_check_constraint :bag_formats, "alert_threshold >= 0", name: "bag_formats_threshold_positive"
  end
end
