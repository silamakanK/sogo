namespace :sogo do
  desc "Create the butcher account from BUTCHER_NAME, BUTCHER_PHONE and BUTCHER_PASSWORD if there is none yet"
  task bootstrap: :environment do
    if User.butcher.exists?
      puts "[sogo:bootstrap] Butcher account already exists"
      next
    end

    phone, password = ENV["BUTCHER_PHONE"].presence, ENV["BUTCHER_PASSWORD"].presence
    unless phone && password
      puts "[sogo:bootstrap] No butcher account yet: set BUTCHER_PHONE and BUTCHER_PASSWORD to create it"
      next
    end

    User.create!(role: :butcher, name: ENV.fetch("BUTCHER_NAME", "Boucher"), phone: phone, password: password)
    puts "[sogo:bootstrap] Butcher account created for #{phone}"
  end
end
