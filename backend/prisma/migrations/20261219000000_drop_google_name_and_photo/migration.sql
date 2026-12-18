-- Google names and profile photos were never shown to anyone, and sign-in no
-- longer asks Google for them. This deletes the copies already stored, for
-- every user. It cannot be undone.

-- AlterTable
ALTER TABLE "users" DROP COLUMN "avatar",
DROP COLUMN "name";

