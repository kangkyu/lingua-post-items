-- The name people are shown by, in place of their real one from Google.
ALTER TABLE "users" ADD COLUMN "nickname" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "users_nickname_key" ON "users"("nickname");

-- Backfill: deal each existing user a different random pair of words. New
-- users get theirs on first sign-in (lib/random-nickname.js), as would anyone
-- left over if there were more users than the 400 pairs here.
UPDATE "users" SET "nickname" = dealt."nickname"
FROM (
    SELECT u."id", pairs."nickname"
    FROM (SELECT "id", row_number() OVER (ORDER BY "id") AS n FROM "users") u
    JOIN (
        SELECT adjective || ' ' || noun AS "nickname", row_number() OVER (ORDER BY random()) AS n
        FROM unnest(ARRAY[
            'Amber', 'Brave', 'Bright', 'Calm', 'Clever', 'Copper', 'Curious', 'Gentle', 'Golden', 'Hidden',
            'Honest', 'Indigo', 'Lucky', 'Mellow', 'Misty', 'Nimble', 'Patient', 'Quiet', 'Silver', 'Velvet'
        ]) AS adjective
        CROSS JOIN unnest(ARRAY[
            'Acorn', 'Badger', 'Cedar', 'Comet', 'Crane', 'Ember', 'Falcon', 'Fern', 'Finch', 'Fox',
            'Heron', 'Juniper', 'Lantern', 'Lark', 'Maple', 'Otter', 'Owl', 'Raven', 'Sparrow', 'Willow'
        ]) AS noun
    ) pairs ON pairs.n = u.n
) dealt
WHERE "users"."id" = dealt."id";
