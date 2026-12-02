class CreateOrderProposals < ActiveRecord::Migration[8.1]
  def change
    # "Commande créée par le boucher": a card in the chat that the client confirms.
    create_table :order_proposals do |t|
      t.references :message, null: false, foreign_key: { on_delete: :cascade }, index: { unique: true }
      t.jsonb :items, null: false, default: []
      t.string :fulfillment, null: false
      t.string :delivery_address
      t.datetime :requested_for
      t.string :status, null: false, default: "pending"
      t.bigint :order_ids, array: true, null: false, default: []
      t.datetime :answered_at
      t.timestamps
    end
  end
end
