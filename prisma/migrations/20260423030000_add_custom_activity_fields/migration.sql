-- AlterTable Activity: add custom activity fields
ALTER TABLE "Activity" ADD COLUMN "aiInstructions" TEXT;
ALTER TABLE "Activity" ADD COLUMN "tone" TEXT;
ALTER TABLE "Activity" ADD COLUMN "librarianId" TEXT;

-- AddForeignKey Activity -> Librarian
ALTER TABLE "Activity" ADD CONSTRAINT "Activity_librarianId_fkey"
    FOREIGN KEY ("librarianId") REFERENCES "Librarian"("id") ON DELETE SET NULL ON UPDATE CASCADE;
