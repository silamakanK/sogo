class CreateConversations < ActiveRecord::Migration[8.0]
  def change
    create_table :conversations do |t|
      t.references :client, null: false, foreign_key: { to_table: :users }
      t.references :butcher, null: false, foreign_key: { to_table: :users }
      t.datetime :last_message_at
      t.timestamps
    end

    add_index :conversations, %i[client_id butcher_id], unique: true
    add_index :conversations, :last_message_at
  end
end
