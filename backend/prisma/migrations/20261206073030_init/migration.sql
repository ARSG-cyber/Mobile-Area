-- CreateEnum
CREATE TYPE "PriceCategory" AS ENUM ('OFFICIAL_RETAIL', 'REGIONAL_RETAIL', 'ESTIMATED_MARKET', 'VERIFIED_MARKET');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('VERIFIED', 'ESTIMATED', 'DEMONSTRATION', 'UNVERIFIED');

-- CreateEnum
CREATE TYPE "ProviderType" AS ENUM ('DEMONSTRATION', 'OFFICIAL_MANUFACTURER', 'PUBLIC_API', 'MARKET_SURVEY', 'EXCHANGE_RATE');

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_preferences" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "preferred_currency" TEXT NOT NULL DEFAULT 'USD',
    "preferred_country_id" TEXT,
    "preferred_state_id" TEXT,
    "preferred_city_id" TEXT,
    "preferred_market_id" TEXT,
    "theme" TEXT NOT NULL DEFAULT 'light',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brands" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "logo_url" TEXT,
    "country_of_origin" TEXT NOT NULL,
    "founded_year" INTEGER,
    "description" TEXT NOT NULL,
    "history" TEXT NOT NULL,
    "popular_series" TEXT[],
    "website_url" TEXT,
    "is_popular" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "smartphones" (
    "id" TEXT NOT NULL,
    "brand_id" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "release_date" TIMESTAMP(3),
    "release_year" INTEGER,
    "availability" TEXT NOT NULL DEFAULT 'Available',
    "is_trending" BOOLEAN NOT NULL DEFAULT false,
    "is_latest_launch" BOOLEAN NOT NULL DEFAULT false,
    "primary_image_url" TEXT,
    "summary" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "smartphones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "smartphone_specifications" (
    "id" TEXT NOT NULL,
    "smartphone_id" TEXT NOT NULL,
    "operating_system" TEXT,
    "network_technology" TEXT,
    "sim_info" TEXT,
    "screen_size" TEXT,
    "display_technology" TEXT,
    "resolution" TEXT,
    "refresh_rate" TEXT,
    "screen_protection" TEXT,
    "processor" TEXT,
    "chipset" TEXT,
    "cpu" TEXT,
    "gpu" TEXT,
    "ram" TEXT,
    "storage" TEXT,
    "expandable_storage" TEXT,
    "main_camera" TEXT,
    "ultra_wide_camera" TEXT,
    "telephoto_camera" TEXT,
    "front_camera" TEXT,
    "video_recording" TEXT,
    "battery_capacity" TEXT,
    "charging_speed" TEXT,
    "wireless_charging" TEXT,
    "fingerprint" TEXT,
    "face_unlock" TEXT,
    "water_resistance" TEXT,
    "connectivity" TEXT,
    "dimensions" TEXT,
    "weight" TEXT,
    "colours" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "smartphone_specifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_images" (
    "id" TEXT NOT NULL,
    "smartphone_id" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "alt_text" TEXT,
    "color_name" TEXT,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "countries" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "currency_code" TEXT NOT NULL,
    "flag_emoji" TEXT,
    "region" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "states" (
    "id" TEXT NOT NULL,
    "country_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cities" (
    "id" TEXT NOT NULL,
    "state_id" TEXT NOT NULL,
    "country_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "is_popular" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_markets" (
    "id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "address" TEXT,
    "description" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "established_info" TEXT,
    "is_popular" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mobile_markets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mobile_shops" (
    "id" TEXT NOT NULL,
    "market_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "floor_or_unit" TEXT,
    "public_address" TEXT,
    "category" TEXT NOT NULL DEFAULT 'Multi-Brand Retail',
    "data_source_name" TEXT NOT NULL DEFAULT 'Public Directory Reference',
    "is_verified_public_listing" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mobile_shops_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_sources" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "provider_type" "ProviderType" NOT NULL,
    "description" TEXT,
    "base_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_demonstration" BOOLEAN NOT NULL DEFAULT true,
    "last_synced_at" TIMESTAMP(3),
    "last_status" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "data_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_prices" (
    "id" TEXT NOT NULL,
    "smartphone_id" TEXT NOT NULL,
    "market_id" TEXT NOT NULL,
    "data_source_id" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "variant_label" TEXT NOT NULL DEFAULT 'Standard',
    "price_amount" DECIMAL(14,2) NOT NULL,
    "previous_price_amount" DECIMAL(14,2),
    "price_difference" DECIMAL(14,2),
    "percentage_change" DOUBLE PRECISION,
    "price_category" "PriceCategory" NOT NULL DEFAULT 'ESTIMATED_MARKET',
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'DEMONSTRATION',
    "collected_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "market_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_history" (
    "id" TEXT NOT NULL,
    "market_price_id" TEXT,
    "smartphone_id" TEXT NOT NULL,
    "market_id" TEXT NOT NULL,
    "data_source_id" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "variant_label" TEXT NOT NULL DEFAULT 'Standard',
    "price_amount" DECIMAL(14,2) NOT NULL,
    "price_category" "PriceCategory" NOT NULL DEFAULT 'ESTIMATED_MARKET',
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'DEMONSTRATION',
    "recorded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "price_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exchange_rates" (
    "id" TEXT NOT NULL,
    "base_currency" TEXT NOT NULL DEFAULT 'USD',
    "target_currency" TEXT NOT NULL,
    "rate" DECIMAL(16,6) NOT NULL,
    "source_name" TEXT NOT NULL DEFAULT 'Demonstration Reference Rate',
    "is_live_api" BOOLEAN NOT NULL DEFAULT false,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "exchange_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorites" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "smartphone_id" TEXT,
    "market_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "details" JSONB,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_id_idx" ON "users"("role_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_user_id_key" ON "user_preferences"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "brands_name_key" ON "brands"("name");

-- CreateIndex
CREATE UNIQUE INDEX "brands_slug_key" ON "brands"("slug");

-- CreateIndex
CREATE INDEX "brands_is_popular_idx" ON "brands"("is_popular");

-- CreateIndex
CREATE UNIQUE INDEX "smartphones_slug_key" ON "smartphones"("slug");

-- CreateIndex
CREATE INDEX "smartphones_brand_id_idx" ON "smartphones"("brand_id");

-- CreateIndex
CREATE INDEX "smartphones_is_trending_idx" ON "smartphones"("is_trending");

-- CreateIndex
CREATE INDEX "smartphones_is_latest_launch_idx" ON "smartphones"("is_latest_launch");

-- CreateIndex
CREATE INDEX "smartphones_release_date_idx" ON "smartphones"("release_date");

-- CreateIndex
CREATE UNIQUE INDEX "smartphones_brand_id_model_key" ON "smartphones"("brand_id", "model");

-- CreateIndex
CREATE UNIQUE INDEX "smartphone_specifications_smartphone_id_key" ON "smartphone_specifications"("smartphone_id");

-- CreateIndex
CREATE INDEX "product_images_smartphone_id_idx" ON "product_images"("smartphone_id");

-- CreateIndex
CREATE UNIQUE INDEX "countries_name_key" ON "countries"("name");

-- CreateIndex
CREATE UNIQUE INDEX "countries_code_key" ON "countries"("code");

-- CreateIndex
CREATE INDEX "states_country_id_idx" ON "states"("country_id");

-- CreateIndex
CREATE UNIQUE INDEX "states_country_id_name_key" ON "states"("country_id", "name");

-- CreateIndex
CREATE INDEX "cities_state_id_idx" ON "cities"("state_id");

-- CreateIndex
CREATE INDEX "cities_country_id_idx" ON "cities"("country_id");

-- CreateIndex
CREATE UNIQUE INDEX "cities_state_id_name_key" ON "cities"("state_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "mobile_markets_slug_key" ON "mobile_markets"("slug");

-- CreateIndex
CREATE INDEX "mobile_markets_city_id_idx" ON "mobile_markets"("city_id");

-- CreateIndex
CREATE INDEX "mobile_markets_is_popular_idx" ON "mobile_markets"("is_popular");

-- CreateIndex
CREATE UNIQUE INDEX "mobile_markets_city_id_name_key" ON "mobile_markets"("city_id", "name");

-- CreateIndex
CREATE INDEX "mobile_shops_market_id_idx" ON "mobile_shops"("market_id");

-- CreateIndex
CREATE UNIQUE INDEX "data_sources_name_key" ON "data_sources"("name");

-- CreateIndex
CREATE UNIQUE INDEX "data_sources_slug_key" ON "data_sources"("slug");

-- CreateIndex
CREATE INDEX "market_prices_smartphone_id_idx" ON "market_prices"("smartphone_id");

-- CreateIndex
CREATE INDEX "market_prices_market_id_idx" ON "market_prices"("market_id");

-- CreateIndex
CREATE INDEX "market_prices_data_source_id_idx" ON "market_prices"("data_source_id");

-- CreateIndex
CREATE INDEX "market_prices_percentage_change_idx" ON "market_prices"("percentage_change");

-- CreateIndex
CREATE INDEX "market_prices_collected_at_idx" ON "market_prices"("collected_at");

-- CreateIndex
CREATE UNIQUE INDEX "market_prices_smartphone_id_market_id_variant_label_price_c_key" ON "market_prices"("smartphone_id", "market_id", "variant_label", "price_category");

-- CreateIndex
CREATE INDEX "price_history_smartphone_id_market_id_recorded_at_idx" ON "price_history"("smartphone_id", "market_id", "recorded_at");

-- CreateIndex
CREATE INDEX "price_history_recorded_at_idx" ON "price_history"("recorded_at");

-- CreateIndex
CREATE INDEX "price_history_market_id_idx" ON "price_history"("market_id");

-- CreateIndex
CREATE UNIQUE INDEX "exchange_rates_base_currency_target_currency_key" ON "exchange_rates"("base_currency", "target_currency");

-- CreateIndex
CREATE INDEX "favorites_user_id_idx" ON "favorites"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "favorites_user_id_smartphone_id_key" ON "favorites"("user_id", "smartphone_id");

-- CreateIndex
CREATE UNIQUE INDEX "favorites_user_id_market_id_key" ON "favorites"("user_id", "market_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_preferred_country_id_fkey" FOREIGN KEY ("preferred_country_id") REFERENCES "countries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_preferred_state_id_fkey" FOREIGN KEY ("preferred_state_id") REFERENCES "states"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_preferred_city_id_fkey" FOREIGN KEY ("preferred_city_id") REFERENCES "cities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_preferred_market_id_fkey" FOREIGN KEY ("preferred_market_id") REFERENCES "mobile_markets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "smartphones" ADD CONSTRAINT "smartphones_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "smartphone_specifications" ADD CONSTRAINT "smartphone_specifications_smartphone_id_fkey" FOREIGN KEY ("smartphone_id") REFERENCES "smartphones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_smartphone_id_fkey" FOREIGN KEY ("smartphone_id") REFERENCES "smartphones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "states" ADD CONSTRAINT "states_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cities" ADD CONSTRAINT "cities_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cities" ADD CONSTRAINT "cities_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mobile_markets" ADD CONSTRAINT "mobile_markets_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mobile_shops" ADD CONSTRAINT "mobile_shops_market_id_fkey" FOREIGN KEY ("market_id") REFERENCES "mobile_markets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_prices" ADD CONSTRAINT "market_prices_smartphone_id_fkey" FOREIGN KEY ("smartphone_id") REFERENCES "smartphones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_prices" ADD CONSTRAINT "market_prices_market_id_fkey" FOREIGN KEY ("market_id") REFERENCES "mobile_markets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_prices" ADD CONSTRAINT "market_prices_data_source_id_fkey" FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_market_price_id_fkey" FOREIGN KEY ("market_price_id") REFERENCES "market_prices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_smartphone_id_fkey" FOREIGN KEY ("smartphone_id") REFERENCES "smartphones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_market_id_fkey" FOREIGN KEY ("market_id") REFERENCES "mobile_markets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_data_source_id_fkey" FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_smartphone_id_fkey" FOREIGN KEY ("smartphone_id") REFERENCES "smartphones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_market_id_fkey" FOREIGN KEY ("market_id") REFERENCES "mobile_markets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
