class AddPasswordChangedAtToUsers < ActiveRecord::Migration[8.1]
  def change
    # Tokens issued before this moment are refused: changing the password signs out other devices.
    add_column :users, :password_changed_at, :datetime
  end
end
