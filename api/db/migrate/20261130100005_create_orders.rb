class CreateOrders < ActiveRecord::Migration[8.0]
  def change
    create_table :orders do |t|
      t.references :user, null: false, foreign_key: true
      t.references :settlement, foreign_key: true
      t.string :sale_type, null: false, default: "stock"
      t.string :status, null: false
      t.string :fulfillment, null: false, default: "pickup"
      t.text :delivery_address
      t.datetime :requested_for
      t.integer :total_cents, null: false, default: 0
      t.datetime :paid_at
      t.text :note
      t.timestamps
    end

    add_index :orders, :status
    add_index :orders, :requested_for
    add_check_constraint :orders, "sale_type IN ('stock', 'on_order')", name: "orders_sale_type_check"
    add_check_constraint :orders, "fulfillment IN ('delivery', 'pickup')", name: "orders_fulfillment_check"
    add_check_constraint :orders, "fulfillment <> 'delivery' OR delivery_address IS NOT NULL", name: "orders_delivery_needs_address"
    add_check_constraint :orders, "total_cents >= 0", name: "orders_total_positive"
  end
end
