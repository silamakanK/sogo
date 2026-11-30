class CreateUsers < ActiveRecord::Migration[8.0]
  def change
    create_table :users do |t|
      t.string :name, null: false
      t.string :email
      t.string :phone, null: false
      t.string :password_digest, null: false
      t.string :role, null: false, default: "client"
      t.string :client_type
      t.text :address
      t.boolean :active, null: false, default: true
      t.timestamps
    end

    add_index :users, :phone, unique: true
    add_index :users, "lower(email)", unique: true, name: "index_users_on_lower_email", where: "email IS NOT NULL"
    add_index :users, :role
    add_check_constraint :users, "role IN ('client', 'butcher')", name: "users_role_check"
    add_check_constraint :users, "client_type IS NULL OR client_type IN ('restaurant', 'individual')", name: "users_client_type_check"
  end
end
