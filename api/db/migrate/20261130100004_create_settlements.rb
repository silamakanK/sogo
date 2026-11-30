class CreateSettlements < ActiveRecord::Migration[8.0]
  def change
    create_table :settlements do |t|
      t.references :user, null: false, foreign_key: true
      t.date :week_start, null: false
      t.integer :amount_cents, null: false, default: 0
      t.string :status, null: false, default: "open"
      t.datetime :paid_at
      t.timestamps
    end

    add_index :settlements, %i[user_id week_start], unique: true
    add_index :settlements, :status
    add_check_constraint :settlements, "status IN ('open', 'paid')", name: "settlements_status_check"
  end
end
