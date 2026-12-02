class AddGoogleUidToUsers < ActiveRecord::Migration[8.1]
  def change
    # "Se connecter avec Google": the Google account id ("sub") linked to this user.
    add_column :users, :google_uid, :string
    add_index :users, :google_uid, unique: true
  end
end
