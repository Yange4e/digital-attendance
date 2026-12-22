-- CreateEnum
CREATE TYPE "SessionType" AS ENUM ('LECTURE', 'PRACTICE', 'LABORATORY');

-- AlterTable
ALTER TABLE "attendance_sessions" ADD COLUMN     "sessionType" "SessionType" NOT NULL DEFAULT 'LECTURE';
