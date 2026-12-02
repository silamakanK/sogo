class AddVoiceMessages < ActiveRecord::Migration[8.1]
  def change
    # Voice messages: the recording lives in its own table (Render's disk is wiped on
    # each deploy, and listing a thread must not load every recording).
    create_table :voice_clips do |t|
      t.references :message, null: false, foreign_key: { on_delete: :cascade }, index: { unique: true }
      t.binary :data, null: false
      t.string :content_type, null: false
      t.integer :byte_size, null: false
      t.timestamps
    end
    add_column :messages, :audio_duration, :integer
    change_column_null :messages, :body, true
  end
end
