class CreateStockMovements < ActiveRecord::Migration[8.0]
  def change
    create_table :stock_movements do |t|
      t.references :bag_format, null: false, foreign_key: true
      t.references :order, foreign_key: true
      t.string :kind, null: false
      t.integer :quantity, null: false
      t.string :note
      t.timestamps
    end

    add_index :stock_movements, :kind
    add_check_constraint :stock_movements, "kind IN ('arrival', 'sale', 'cancel', 'adjustment')", name: "stock_movements_kind_check"
    add_check_constraint :stock_movements, "quantity <> 0", name: "stock_movements_quantity_not_zero"
  end
end
