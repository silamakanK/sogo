class CreateVoiceCommands < ActiveRecord::Migration[8.1]
  def change
    create_table :voice_commands do |t|
      t.references :user, null: false, foreign_key: true
      t.text :transcript, null: false
      t.string :status, null: false, default: "proposed"
      t.jsonb :action, null: false, default: {}
      t.string :summary
      t.text :result
      t.datetime :executed_at
      t.timestamps
    end

    add_check_constraint :voice_commands,
                         "status IN ('proposed', 'not_understood', 'executed', 'cancelled', 'failed')",
                         name: "voice_commands_status_check"
  end
end
