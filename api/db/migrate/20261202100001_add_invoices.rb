class AddInvoices < ActiveRecord::Migration[8.1]
  def change
    # French invoices need a continuous number per year, without gaps: one counter row per year.
    create_table :invoice_sequences do |t|
      t.integer :year, null: false
      t.integer :last_number, null: false, default: 0
      t.timestamps
    end
    add_index :invoice_sequences, :year, unique: true

    add_column :orders, :invoice_number, :string
    add_column :orders, :invoiced_at, :datetime
    add_index :orders, :invoice_number, unique: true
  end
end
