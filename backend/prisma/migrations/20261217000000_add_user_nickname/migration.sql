-- The name people are shown by. New users get a random one at first sign-in.
ALTER TABLE "users" ADD COLUMN "nickname" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "users_nickname_key" ON "users"("nickname");

-- Backfill: existing users keep the name they already go by. Anyone without
-- one, or sharing it with an earlier user, gets a random nickname the next
-- time they sign in (lib/accounts.js).
UPDATE "users" SET "nickname" = btrim("name")
WHERE "id" IN (
    SELECT min("id") FROM "users"
    WHERE btrim("name") <> '' AND "name" NOT LIKE '%@%'
    GROUP BY lower(btrim("name"))
);
