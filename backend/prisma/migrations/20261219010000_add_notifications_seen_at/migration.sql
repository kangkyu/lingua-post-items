-- AlterTable
ALTER TABLE "users" ADD COLUMN     "notifications_seen_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

