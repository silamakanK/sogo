# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_03_090001) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "bag_formats", force: :cascade do |t|
    t.bigint "product_id", null: false
    t.integer "weight_kg", null: false
    t.integer "price_cents", null: false
    t.integer "stock_quantity", default: 0, null: false
    t.integer "alert_threshold", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["product_id", "weight_kg"], name: "index_bag_formats_on_product_id_and_weight_kg", unique: true
    t.index ["product_id"], name: "index_bag_formats_on_product_id"
    t.check_constraint "alert_threshold >= 0", name: "bag_formats_threshold_positive"
    t.check_constraint "price_cents >= 0", name: "bag_formats_price_positive"
    t.check_constraint "stock_quantity >= 0", name: "bag_formats_stock_positive"
    t.check_constraint "weight_kg = ANY (ARRAY[5, 10, 20])", name: "bag_formats_weight_check"
  end

  create_table "conversations", force: :cascade do |t|
    t.bigint "client_id", null: false
    t.bigint "butcher_id", null: false
    t.datetime "last_message_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["butcher_id"], name: "index_conversations_on_butcher_id"
    t.index ["client_id", "butcher_id"], name: "index_conversations_on_client_id_and_butcher_id", unique: true
    t.index ["client_id"], name: "index_conversations_on_client_id"
    t.index ["last_message_at"], name: "index_conversations_on_last_message_at"
  end

  create_table "invoice_sequences", force: :cascade do |t|
    t.integer "year", null: false
    t.integer "last_number", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["year"], name: "index_invoice_sequences_on_year", unique: true
  end

  create_table "messages", force: :cascade do |t|
    t.bigint "conversation_id", null: false
    t.bigint "sender_id", null: false
    t.text "body"
    t.datetime "read_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.integer "audio_duration"
    t.index ["conversation_id", "created_at"], name: "index_messages_on_conversation_id_and_created_at"
    t.index ["conversation_id"], name: "index_messages_on_conversation_id"
    t.index ["sender_id"], name: "index_messages_on_sender_id"
  end

  create_table "order_items", force: :cascade do |t|
    t.bigint "order_id", null: false
    t.bigint "product_id", null: false
    t.bigint "bag_format_id"
    t.integer "quantity", null: false
    t.integer "unit_price_cents", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["bag_format_id"], name: "index_order_items_on_bag_format_id"
    t.index ["order_id"], name: "index_order_items_on_order_id"
    t.index ["product_id"], name: "index_order_items_on_product_id"
    t.check_constraint "quantity > 0", name: "order_items_quantity_positive"
    t.check_constraint "unit_price_cents >= 0", name: "order_items_price_positive"
  end

  create_table "order_proposals", force: :cascade do |t|
    t.bigint "message_id", null: false
    t.jsonb "items", default: [], null: false
    t.string "fulfillment", null: false
    t.string "delivery_address"
    t.datetime "requested_for"
    t.string "status", default: "pending", null: false
    t.bigint "order_ids", default: [], null: false, array: true
    t.datetime "answered_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["message_id"], name: "index_order_proposals_on_message_id", unique: true
  end

  create_table "orders", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.bigint "settlement_id"
    t.string "sale_type", default: "stock", null: false
    t.string "status", null: false
    t.string "fulfillment", default: "pickup", null: false
    t.text "delivery_address"
    t.datetime "requested_for"
    t.integer "total_cents", default: 0, null: false
    t.datetime "paid_at"
    t.text "note"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "invoice_number"
    t.datetime "invoiced_at"
    t.index ["invoice_number"], name: "index_orders_on_invoice_number", unique: true
    t.index ["requested_for"], name: "index_orders_on_requested_for"
    t.index ["settlement_id"], name: "index_orders_on_settlement_id"
    t.index ["status"], name: "index_orders_on_status"
    t.index ["user_id"], name: "index_orders_on_user_id"
    t.check_constraint "fulfillment::text <> 'delivery'::text OR delivery_address IS NOT NULL", name: "orders_delivery_needs_address"
    t.check_constraint "fulfillment::text = ANY (ARRAY['delivery'::character varying::text, 'pickup'::character varying::text])", name: "orders_fulfillment_check"
    t.check_constraint "sale_type::text = ANY (ARRAY['stock'::character varying::text, 'on_order'::character varying::text])", name: "orders_sale_type_check"
    t.check_constraint "total_cents >= 0", name: "orders_total_positive"
  end

  create_table "products", force: :cascade do |t|
    t.string "name", null: false
    t.text "description"
    t.string "category"
    t.string "sale_type", default: "stock", null: false
    t.integer "unit_price_cents"
    t.boolean "active", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["active"], name: "index_products_on_active"
    t.index ["name"], name: "index_products_on_name", unique: true
    t.check_constraint "sale_type::text = ANY (ARRAY['stock'::character varying::text, 'on_order'::character varying::text])", name: "products_sale_type_check"
    t.check_constraint "unit_price_cents IS NULL OR unit_price_cents >= 0", name: "products_unit_price_positive"
  end

  create_table "settlements", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.date "week_start", null: false
    t.integer "amount_cents", default: 0, null: false
    t.string "status", default: "open", null: false
    t.datetime "paid_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["status"], name: "index_settlements_on_status"
    t.index ["user_id", "week_start"], name: "index_settlements_on_user_id_and_week_start", unique: true
    t.index ["user_id"], name: "index_settlements_on_user_id"
    t.check_constraint "status::text = ANY (ARRAY['open'::character varying::text, 'paid'::character varying::text])", name: "settlements_status_check"
  end

  create_table "shop_settings", force: :cascade do |t|
    t.string "name"
    t.string "address"
    t.string "phone"
    t.string "siret"
    t.string "vat_number"
    t.decimal "vat_rate", precision: 4, scale: 2
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
  end

  create_table "stock_movements", force: :cascade do |t|
    t.bigint "bag_format_id", null: false
    t.bigint "order_id"
    t.string "kind", null: false
    t.integer "quantity", null: false
    t.string "note"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["bag_format_id"], name: "index_stock_movements_on_bag_format_id"
    t.index ["kind"], name: "index_stock_movements_on_kind"
    t.index ["order_id"], name: "index_stock_movements_on_order_id"
    t.check_constraint "kind::text = ANY (ARRAY['arrival'::character varying::text, 'sale'::character varying::text, 'cancel'::character varying::text, 'adjustment'::character varying::text])", name: "stock_movements_kind_check"
    t.check_constraint "quantity <> 0", name: "stock_movements_quantity_not_zero"
  end

  create_table "users", force: :cascade do |t|
    t.string "name", null: false
    t.string "email"
    t.string "phone", null: false
    t.string "password_digest", null: false
    t.string "role", default: "client", null: false
    t.string "client_type"
    t.text "address"
    t.boolean "active", default: true, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.boolean "whatsapp_opt_in", default: false, null: false
    t.datetime "password_changed_at"
    t.string "google_uid"
    t.index "lower((email)::text)", name: "index_users_on_lower_email", unique: true, where: "(email IS NOT NULL)"
    t.index ["google_uid"], name: "index_users_on_google_uid", unique: true
    t.index ["phone"], name: "index_users_on_phone", unique: true
    t.index ["role"], name: "index_users_on_role"
    t.check_constraint "client_type IS NULL OR (client_type::text = ANY (ARRAY['restaurant'::character varying::text, 'individual'::character varying::text]))", name: "users_client_type_check"
    t.check_constraint "role::text = ANY (ARRAY['client'::character varying::text, 'butcher'::character varying::text])", name: "users_role_check"
  end

  create_table "voice_clips", force: :cascade do |t|
    t.bigint "message_id", null: false
    t.binary "data", null: false
    t.string "content_type", null: false
    t.integer "byte_size", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["message_id"], name: "index_voice_clips_on_message_id", unique: true
  end

  create_table "voice_commands", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.text "transcript", null: false
    t.string "status", default: "proposed", null: false
    t.jsonb "action", default: {}, null: false
    t.string "summary"
    t.text "result"
    t.datetime "executed_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["user_id"], name: "index_voice_commands_on_user_id"
    t.check_constraint "status::text = ANY (ARRAY['proposed'::character varying::text, 'not_understood'::character varying::text, 'executed'::character varying::text, 'cancelled'::character varying::text, 'failed'::character varying::text])", name: "voice_commands_status_check"
  end

  add_foreign_key "bag_formats", "products"
  add_foreign_key "conversations", "users", column: "butcher_id"
  add_foreign_key "conversations", "users", column: "client_id"
  add_foreign_key "messages", "conversations", on_delete: :cascade
  add_foreign_key "messages", "users", column: "sender_id"
  add_foreign_key "order_items", "bag_formats"
  add_foreign_key "order_items", "orders", on_delete: :cascade
  add_foreign_key "order_items", "products"
  add_foreign_key "order_proposals", "messages", on_delete: :cascade
  add_foreign_key "orders", "settlements"
  add_foreign_key "orders", "users"
  add_foreign_key "settlements", "users"
  add_foreign_key "stock_movements", "bag_formats"
  add_foreign_key "stock_movements", "orders"
  add_foreign_key "voice_clips", "messages", on_delete: :cascade
  add_foreign_key "voice_commands", "users"
end
